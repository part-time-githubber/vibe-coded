import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { WebClient } from '@slack/web-api';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Port configuration
const PORT = process.env.PORT || 3001;

// Helper to determine if AI mode is active
const isAiEnabled = () => {
  return !!process.env.GEMINI_API_KEY;
};

// Helper to strip markdown code blocks from a string before JSON parsing
const cleanJsonString = (str) => {
  if (!str) return '';
  return str.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
};

// Helper to make direct REST calls to the custom Gemini base URL
const callGemini = async (prompt, imagePart = null) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const baseUrl = process.env.GOOGLE_GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';

  // LiteLLM Gateway endpoints use OpenAI-compatible format
  const isGateway = baseUrl.includes('modelshop') || baseUrl.includes('litellm') || baseUrl.includes('gateway') || !baseUrl.includes('googleapis.com');

  if (isGateway) {
    // Mode: LiteLLM Gateway OpenAI-compatible Chat Completions
    const url = `${baseUrl}/v1/chat/completions`;

    const messages = [];
    if (imagePart) {
      const mimeType = imagePart.inlineData.mimeType;
      const base64Data = imagePart.inlineData.data;
      messages.push({
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          {
            type: 'image_url',
            image_url: {
              url: `data:${mimeType};base64,${base64Data}`
            }
          }
        ]
      });
    } else {
      messages.push({
        role: 'user',
        content: prompt
      });
    }

    const response = await axios.post(
      url,
      {
        model: 'gemini-2.5-flash',
        messages: messages
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        }
      }
    );

    if (response.data?.choices?.[0]?.message?.content) {
      return response.data.choices[0].message.content;
    }
    console.error('Unexpected LiteLLM Gateway API response:', JSON.stringify(response.data, null, 2));
    throw new Error('Invalid response format from LiteLLM Gateway OpenAI endpoint');
  } else {
    // Mode: Standard Google Gemini REST Endpoint
    const parts = [{ text: prompt }];
    if (imagePart) {
      parts.push(imagePart);
    }

    const url = `${baseUrl}/v1beta/models/gemini-2.5-flash:generateContent`;

    const response = await axios.post(
      url,
      {
        contents: [
          {
            parts: parts
          }
        ]
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        }
      }
    );

    if (response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
      return response.data.candidates[0].content.parts[0].text;
    }
    throw new Error('Invalid response format from Google Gemini API');
  }
};

// 1. Fetch available Slack channels
app.get('/api/channels', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Slack Token' });
  }
  const token = authHeader.split(' ')[1];
  const client = new WebClient(token);

  try {
    const result = await client.conversations.list({
      types: 'public_channel,private_channel',
      exclude_archived: true,
      limit: 1000
    });

    // Sort channels alphabetically by name
    const channels = (result.channels || [])
      .map(c => ({ id: c.id, name: c.name, is_private: c.is_private }))
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json(channels);
  } catch (error) {
    console.error('Error fetching channels:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch channels' });
  }
});

// 2. Fetch server configuration mode
app.get('/api/config', (req, res) => {
  res.json({
    aiEnabled: isAiEnabled(),
    baseUrl: process.env.GOOGLE_GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com'
  });
});

// 3. Proxy Slack images to attach Authorization header
app.get('/api/slack-image', async (req, res) => {
  const { url, token } = req.query;
  if (!url || !token) {
    return res.status(400).send('Missing url or token');
  }

  try {
    const response = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'stream'
    });

    res.setHeader('Content-Type', response.headers['content-type'] || 'image/png');
    response.data.pipe(res);
  } catch (error) {
    console.error('Error proxying Slack image:', error.message);
    res.status(500).send('Error proxying image');
  }
});

// 4. Process channel: Fetch history, threads, and generate notes
app.post('/api/process-channel', async (req, res) => {
  const { channelId, timeRange, customRange } = req.body;
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Slack Token' });
  }
  if (!channelId) {
    return res.status(400).json({ error: 'Missing channelId' });
  }

  const token = authHeader.split(' ')[1];
  const slackClient = new WebClient(token, {
    timeout: 10000,
    maxRequestRetries: 2
  });

  try {
    // 4.1 Calculate time range timestamps
    let oldest = '0';
    let latest = undefined; // Default to undefined (fetch all the way to now)
    const now = new Date();

    if (timeRange === 'yesterday') {
      const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
      oldest = String(Math.floor(startOfYesterday.getTime() / 1000));
      latest = String(Math.floor(endOfYesterday.getTime() / 1000));
    } else if (timeRange === 'past_24h') {
      oldest = String(Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000));
    } else if (timeRange === 'past_7d') {
      oldest = String(Math.floor((Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000));
    } else if (timeRange === 'custom' && customRange) {
      if (customRange.start) oldest = String(Math.floor(new Date(customRange.start).getTime() / 1000));
      if (customRange.end) latest = String(Math.floor(new Date(customRange.end).getTime() / 1000));
    }

    // Log detailed diagnostics for time window calculations
    console.log('--- Channel Summarizer Diagnostics ---');
    console.log('Current Server Time (UTC):', new Date().toISOString());
    console.log('Current Server Time (Local):', new Date().toString());
    console.log('Selected Time Range:', timeRange);
    console.log('Computed oldest:', oldest, oldest !== '0' ? `(${new Date(parseFloat(oldest) * 1000).toISOString()})` : '(epoch)');
    console.log('Computed latest:', latest || 'now', latest ? `(${new Date(parseFloat(latest) * 1000).toISOString()})` : '(now)');
    console.log('AI Summarizer Active:', isAiEnabled());
    console.log('------------------------------');

    // 4.2 Fetch message history
    let messages = [];
    let hasMore = true;
    let cursor = undefined;

    while (hasMore && messages.length < 1000) {
      const historyParams = {
        channel: channelId,
        oldest,
        cursor,
        limit: 200
      };
      if (latest) {
        historyParams.latest = latest;
      }

      const response = await slackClient.conversations.history(historyParams);

      if (response.messages) {
        messages.push(...response.messages);
      }

      hasMore = !!response.response_metadata?.next_cursor;
      cursor = response.response_metadata?.next_cursor;
    }

    // Sort messages chronologically
    messages.reverse();

    if (messages.length === 0) {
      return res.json({
        summary: '# Notes\n\nNo messages found in the selected timeframe.',
        images: [],
        transcript: []
      });
    }

    // Helper to execute promises in batches to avoid rate limits
    const batchPromises = async (items, batchSize, fn) => {
      const results = [];
      for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        const batchResults = await Promise.all(batch.map(fn));
        results.push(...batchResults);
      }
      return results;
    };

    // 4.3 Fetch all thread replies in parallel batches
    const threadParentMessages = messages.filter(msg => msg.thread_ts === msg.ts && msg.reply_count > 0);
    console.log(`Fetching replies for ${threadParentMessages.length} threads in parallel batches...`);

    const repliesResults = await batchPromises(threadParentMessages, 5, async (msg) => {
      try {
        const repliesResult = await slackClient.conversations.replies({
          channel: channelId,
          ts: msg.ts,
          oldest,
          latest
        });
        return { ts: msg.ts, replies: repliesResult.messages || [] };
      } catch (threadError) {
        console.error(`Error fetching replies for thread ${msg.ts}:`, threadError.message);
        return { ts: msg.ts, replies: [] };
      }
    });

    // Create a map of thread_ts -> reply messages (excluding parent message at index 0)
    const repliesMap = new Map();
    for (const item of repliesResults) {
      if (item.replies.length > 1) {
        repliesMap.set(item.ts, item.replies.slice(1));
      } else {
        repliesMap.set(item.ts, []);
      }
    }

    // 4.4 Resolve all unique user identities in parallel batches
    const uniqueUserIds = new Set();
    messages.forEach(msg => {
      if (msg.user) uniqueUserIds.add(msg.user);
    });
    repliesMap.forEach(replies => {
      replies.forEach(reply => {
        if (reply.user) uniqueUserIds.add(reply.user);
      });
    });

    console.log(`Resolving identities for ${uniqueUserIds.size} unique users in parallel batches...`);
    const userCache = {};
    const uniqueUsersList = Array.from(uniqueUserIds);

    await batchPromises(uniqueUsersList, 5, async (userId) => {
      try {
        const result = await slackClient.users.info({ user: userId });
        userCache[userId] = {
          name: result.user?.real_name || result.user?.name || userId,
          avatar: result.user?.profile?.image_48 || ''
        };
      } catch (e) {
        console.error(`Failed to fetch user info for ${userId}:`, e.message);
        userCache[userId] = { name: userId, avatar: '' };
      }
    });

    // 4.5 Build the final formatted messages transcript and extract slide images
    const processedMessages = [];
    const slideImages = [];

    for (const msg of messages) {
      const userInfo = userCache[msg.user] || { name: msg.user || 'System', avatar: '' };
      const formattedMsg = {
        ts: msg.ts,
        userId: msg.user,
        username: userInfo.name,
        avatar: userInfo.avatar,
        text: msg.text || '',
        timestamp: new Date(parseFloat(msg.ts) * 1000).toLocaleString(),
        files: [],
        replies: []
      };

      // Collect attachments
      if (msg.files) {
        for (const file of msg.files) {
          const fileInfo = {
            id: file.id,
            name: file.name,
            mimetype: file.mimetype,
            url_private: file.url_private,
            url_proxy: `/api/slack-image?url=${encodeURIComponent(file.url_private)}&token=${token}`
          };
          formattedMsg.files.push(fileInfo);

          if (file.mimetype && file.mimetype.startsWith('image/')) {
            slideImages.push({
              messageTs: msg.ts,
              fileId: file.id,
              fileName: file.name,
              mimetype: file.mimetype,
              url_private: file.url_private,
              url_proxy: fileInfo.url_proxy
            });
          }
        }
      }

      // Add replies if they exist in the map
      const replies = repliesMap.get(msg.ts) || [];
      for (const reply of replies) {
        const replyUser = userCache[reply.user] || { name: reply.user || 'System', avatar: '' };
        const formattedReply = {
          ts: reply.ts,
          userId: reply.user,
          username: replyUser.name,
          avatar: replyUser.avatar,
          text: reply.text || '',
          timestamp: new Date(parseFloat(reply.ts) * 1000).toLocaleString(),
          files: []
        };

        if (reply.files) {
          for (const file of reply.files) {
            const replyFileInfo = {
              id: file.id,
              name: file.name,
              mimetype: file.mimetype,
              url_private: file.url_private,
              url_proxy: `/api/slack-image?url=${encodeURIComponent(file.url_private)}&token=${token}`
            };
            formattedReply.files.push(replyFileInfo);

            if (file.mimetype && file.mimetype.startsWith('image/')) {
              slideImages.push({
                messageTs: reply.ts,
                fileId: file.id,
                fileName: file.name,
                mimetype: file.mimetype,
                url_private: file.url_private,
                url_proxy: replyFileInfo.url_proxy
              });
            }
          }
        }
        formattedMsg.replies.push(formattedReply);
      }

      processedMessages.push(formattedMsg);
    }

    // Get Channel Name for report titles
    let channelName = channelId;
    try {
      const info = await slackClient.conversations.info({ channel: channelId });
      channelName = info.channel?.name || channelId;
    } catch (e) {
      console.warn('Could not fetch channel metadata:', e.message);
    }

    // 4.4 Process slides and transcript summaries based on active mode
    let summaryMarkdown = '';
    const analyzedSlides = [];

    if (isAiEnabled()) {
      // MODE A: AI Summarization using LiteLLM Gateway
      console.log('AI Mode Active. Analysing slide images...');

      // Limit slide analysis to protect rate limits (e.g. max 10 slides)
      const slidesToProcess = slideImages.slice(0, 10);

      for (let i = 0; i < slidesToProcess.length; i++) {
        const slide = slidesToProcess[i];
        try {
          console.log(`Analyzing slide ${i + 1}/${slidesToProcess.length} with Gemini...`);

          const imageRes = await axios.get(slide.url_private, {
            headers: { Authorization: `Bearer ${token}` },
            responseType: 'arraybuffer'
          });

          const base64Data = Buffer.from(imageRes.data).toString('base64');
          const imagePart = {
            inlineData: {
              data: base64Data,
              mimeType: slide.mimetype
            }
          };

          const prompt = `This is a slide or image shared in a team conversation. Analyze the image and return a JSON object with the following keys. Do not include markdown code block syntax (such as \`\`\`json). Return strictly valid JSON:
{
  "ocrText": "Exact, verbatim text extracted from the image. If there are headers, bullets, code snippets, or diagrams, extract their text exactly.",
  "summary": "A 2-3 sentence overview explaining what this image is about and the main concepts depicted.",
  "takeaways": "Key takeaways, insights, or recommendations introduced by this image for the team."
}`;

          const ocrResponseText = await callGemini(prompt, imagePart);
          const cleanedText = cleanJsonString(ocrResponseText);
          const parsedContent = JSON.parse(cleanedText);

          analyzedSlides.push({
            fileId: slide.fileId,
            fileName: slide.fileName,
            url_proxy: slide.url_proxy,
            messageTs: slide.messageTs,
            ocrText: parsedContent.ocrText,
            summary: parsedContent.summary,
            takeaways: parsedContent.takeaways
          });
        } catch (slideErr) {
          console.error(`Failed to analyze slide ${slide.fileName} via Gemini:`, slideErr.message);
          analyzedSlides.push({
            fileId: slide.fileId,
            fileName: slide.fileName,
            url_proxy: slide.url_proxy,
            messageTs: slide.messageTs,
            ocrText: 'Failed to transcribe image.',
            summary: 'Error processing slide image via LiteLLM Gateway API.',
            takeaways: 'N/A'
          });
        }
      }

      // Generate conversation summary using Gemini
      console.log('Generating AI chat summary...');
      let transcriptText = '';
      for (const msg of processedMessages) {
        transcriptText += `[${msg.timestamp}] ${msg.username}: ${msg.text}\n`;
        if (msg.files.length > 0) {
          transcriptText += `  [Attachments: ${msg.files.map(f => f.name).join(', ')}]\n`;
        }
        for (const rep of msg.replies) {
          transcriptText += `  └─ [${rep.timestamp}] ${rep.username}: ${rep.text}\n`;
        }
      }

      let imageSummariesText = '';
      if (analyzedSlides.length > 0) {
        imageSummariesText = '\n--- Shared Images Notes ---\n';
        analyzedSlides.forEach((slide, idx) => {
          imageSummariesText += `Image #${idx + 1} (${slide.fileName}):\n`;
          imageSummariesText += `- Text: ${slide.ocrText}\n`;
          imageSummariesText += `- Summary: ${slide.summary}\n`;
          imageSummariesText += `- Takeaways: ${slide.takeaways}\n\n`;
        });
      }

      const summaryPrompt = `You are a professional Technical Writer and Channel Summarizer. You are analyzing a Slack channel transcript from a team's discussion.

Here is the chat transcript:
"""
${transcriptText}
"""
${imageSummariesText}

Please generate a comprehensive, highly-structured conversation summary in Markdown. It should look like a professional document. Structure the summary with the following exact sections:
# Channel Discussion Summary - #${channelName}

## 1. Executive Summary
Provide a 2-paragraph overview summarizing the key themes, major topics discussed, and the team's general focus areas during this conversation.

## 2. Key Topics & Discussion Points
Detail the specific topics, decisions, or projects discussed. For each, explain the context and resolution.

## 3. Reference Materials & Shared Files
Summarize any documents, repositories, links, or images shared in the conversation and their purpose.

## 4. Key Takeaways & Action Items
Extract concrete action items and next steps identified in the conversation for the team. Make this a checklist.`;

      try {
        summaryMarkdown = await callGemini(summaryPrompt);
      } catch (sumErr) {
        console.error('Failed to generate AI summary:', sumErr.message);
        summaryMarkdown = `# Workspace Notes - #${channelName}\n\nError generating AI summary. Please check your LiteLLM Gateway virtual key configuration.`;
      }

    } else {
      // MODE B: Local Programmatic Note Compiler (No AI Endpoints)
      console.log('Local Mode Active. Packaging files programmatically...');

      slideImages.forEach((slide, idx) => {
        analyzedSlides.push({
          fileId: slide.fileId,
          fileName: slide.fileName,
          url_proxy: slide.url_proxy,
          messageTs: slide.messageTs,
          ocrText: 'OCR disabled (AI Studio Gemini Key omitted).',
          summary: `Image #${idx + 1} shared in the channel.`,
          takeaways: 'Review the conversation timeline or shared image for takeaways.'
        });
      });

      let compiledMarkdown = `# Notes - #${channelName}\n\n`;
      compiledMarkdown += `*Report Generated on: ${new Date().toLocaleString()}*\n`;
      const displayTimeRange = (timeRange || 'past_24h').replace(/_/g, ' ').toUpperCase();
      compiledMarkdown += `*Scan Timeframe: ${displayTimeRange}*\n\n`;

      compiledMarkdown += `## 1. Executive Summary\n`;
      compiledMarkdown += `*Use this section to document a high-level summary of the conversations and shared images.*\n`;
      compiledMarkdown += `- **Key Topic:** Shared images and chat log review\n`;
      compiledMarkdown += `- **Deliverables:** Formatted transcripts and shared images list\n\n`;

      const participants = {};
      for (const msg of processedMessages) {
        participants[msg.username] = (participants[msg.username] || 0) + 1;
        for (const rep of msg.replies) {
          participants[rep.username] = (participants[rep.username] || 0) + 1;
        }
      }

      compiledMarkdown += `## 2. Attendees & Activity\n`;
      Object.entries(participants).forEach(([name, count]) => {
        compiledMarkdown += `- **${name}** (${count} contribution${count > 1 ? 's' : ''})\n`;
      });
      if (Object.keys(participants).length === 0) {
        compiledMarkdown += `No active conversation participants found in this range.\n`;
      }
      compiledMarkdown += `\n`;

      compiledMarkdown += `## 3. Shared Images & Attachments\n`;
      if (slideImages.length > 0) {
        slideImages.forEach((slide, idx) => {
          compiledMarkdown += `- **Image #${idx + 1}:** [${slide.fileName}](${slide.url_private}) (Shared by ${processedMessages.find(m => m.ts === slide.messageTs)?.username || 'User'})\n`;
        });
      } else {
        compiledMarkdown += `No image attachments detected.\n`;
      }
      compiledMarkdown += `\n`;

      compiledMarkdown += `## 4. Key Takeaways & Action Items\n`;
      compiledMarkdown += `- [ ] Review the shared images in detail\n`;
      compiledMarkdown += `- [ ] Follow up on identified tooling and configurations\n`;
      compiledMarkdown += `- [ ] Schedule internal team share-out session\n\n`;

      compiledMarkdown += `## 5. Chat Log & Discussion Threads\n\n`;
      for (const msg of processedMessages) {
        compiledMarkdown += `### **${msg.username}**  *${msg.timestamp}*\n`;
        compiledMarkdown += `${msg.text || '*(Attachment shared)*'}\n\n`;

        if (msg.files.length > 0) {
          compiledMarkdown += `*Attachments:*\n`;
          msg.files.forEach(f => {
            compiledMarkdown += `- [${f.name}](${f.url_private})\n`;
          });
          compiledMarkdown += `\n`;
        }

        if (msg.replies.length > 0) {
          compiledMarkdown += `#### **Replies:**\n`;
          msg.replies.forEach(rep => {
            compiledMarkdown += `> **${rep.username}**  *${rep.timestamp}*\n`;
            compiledMarkdown += `> ${rep.text || '*(Attachment shared)*'}\n`;
            if (rep.files.length > 0) {
              compiledMarkdown += `> *Attachments: ${rep.files.map(f => f.name).join(', ')}*\n`;
            }
            compiledMarkdown += `>\n`;
          });
          compiledMarkdown += `\n`;
        }
        compiledMarkdown += `---\n\n`;
      }

      summaryMarkdown = compiledMarkdown;
    }

    res.json({
      summary: summaryMarkdown,
      images: analyzedSlides,
      transcript: processedMessages
    });

  } catch (error) {
    console.error('Error processing channel:', error);
    res.status(500).json({ error: error.message || 'Failed to process channel' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
