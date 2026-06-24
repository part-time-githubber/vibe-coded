import React, { useState } from 'react';
import { Copy, Check, Download, FileText, Code, CheckSquare } from 'lucide-react';

export default function ExportTab({ summary, slides, transcript }) {
  const [copied, setCopied] = useState(false);

  // Compile the full Markdown document combining the summary and slide analyses
  const compileMarkdown = () => {
    let md = '';

    // 1. Add the main summary
    md += summary;
    md += '\n\n---\n\n';

    // 2. Add image transcriptions and analysis
    md += '# Shared Images Transcripts & Analysis\n\n';

    if (slides && slides.length > 0) {
      slides.forEach((slide, idx) => {
        md += `## Image #${idx + 1}: ${slide.fileName}\n\n`;
        md += `### AI Summary\n${slide.summary}\n\n`;
        md += `### Verbatim Image Text (OCR)\n\`\`\`text\n${slide.ocrText || 'No text extracted.'}\n\`\`\`\n\n`;
        md += `### Discussion Takeaways & Insights\n`;
        if (Array.isArray(slide.takeaways)) {
          slide.takeaways.forEach(t => {
            md += `- ${t}\n`;
          });
        } else {
          // If it's already a bullet list or string, clean it up
          const bullets = slide.takeaways.split('\n')
            .map(b => b.replace(/^[-*]\s+/, '').trim())
            .filter(b => b.length > 0);
          bullets.forEach(b => {
            md += `- ${b}\n`;
          });
        }
        md += '\n';
      });
    } else {
      md += 'No images processed.\n';
    }

    return md;
  };

  const handleCopy = () => {
    const markdownText = compileMarkdown();
    navigator.clipboard.writeText(markdownText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = (content, filename, contentType) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    const content = compileMarkdown();
    downloadFile(content, 'Notes.md', 'text/markdown;charset=utf-8;');
  };

  const handleDownloadJSON = () => {
    const rawData = { summary, slides, transcript };
    const content = JSON.stringify(rawData, null, 2);
    downloadFile(content, 'raw-data.json', 'application/json;charset=utf-8;');
  };

  // Compile standard HTML template that contains styling and structures everything nicely
  const handleDownloadHTML = () => {
    const markdownContent = compileMarkdown();

    // Very basic HTML template with CSS styling to make it look like a nice report
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Notes & Summary</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 900px;
      margin: 40px auto;
      padding: 0 20px;
      background-color: #f8fafc;
    }
    .container {
      background: #ffffff;
      padding: 40px 60px;
      border-radius: 8px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      border: 1px solid #e2e8f0;
    }
    h1 {
      font-size: 2.2rem;
      border-bottom: 2px solid #3b82f6;
      padding-bottom: 12px;
      color: #1e293b;
      margin-top: 0;
    }
    h2 {
      font-size: 1.5rem;
      color: #2563eb;
      margin-top: 36px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 8px;
    }
    h3 {
      font-size: 1.15rem;
      color: #0f172a;
      margin-top: 24px;
    }
    p, li {
      color: #475569;
      font-size: 1rem;
    }
    ul, ol {
      padding-left: 24px;
    }
    li {
      margin-bottom: 8px;
    }
    code {
      background: #f1f5f9;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 0.9em;
      color: #db2777;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 16px;
      border-radius: 6px;
      overflow-x: auto;
      border: 1px solid #1e293b;
    }
    pre code {
      background: none;
      color: inherit;
      padding: 0;
    }
    blockquote {
      border-left: 4px solid #3b82f6;
      background: #eff6ff;
      padding: 12px 16px;
      margin: 20px 0;
      border-radius: 0 4px 4px 0;
      font-style: italic;
    }
    hr {
      border: 0;
      border-top: 1px solid #cbd5e1;
      margin: 40px 0;
    }
    .header-info {
      font-size: 0.85rem;
      color: #64748b;
      margin-bottom: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header-info">
      Report Generated: ${new Date().toLocaleString()}<br>
      Compiled via Channel Summarizer (Gemini 2.5 Flash)
    </div>
    
    <!-- Render main summary (simple conversion for display) -->
    ${markdownContent
        .replace(/# (.*)/g, '<h1>$1</h1>')
        .replace(/## (.*)/g, '<h2>$1</h2>')
        .replace(/### (.*)/g, '<h3>$1</h3>')
        .replace(/- \[ \]\s+(.*)/g, '<li><input type="checkbox" disabled> $1</li>')
        .replace(/- \[x\]\s+(.*)/g, '<li><input type="checkbox" checked disabled> <strike>$1</strike></li>')
        .replace(/-\s+(.*)/g, '<li>$1</li>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .split('\n\n')
        .map(p => {
          if (p.trim().startsWith('<h1>') || p.trim().startsWith('<h2>') || p.trim().startsWith('<h3>') || p.trim().startsWith('<li>') || p.trim().startsWith('<ul>') || p.trim().startsWith('<ol>') || p.trim().startsWith('<pre>')) {
            return p;
          }
          return p.trim() ? `<p>${p}</p>` : '';
        })
        .join('\n')}
  </div>
</body>
</html>
    `;

    downloadFile(htmlContent, 'Notes.html', 'text/html;charset=utf-8;');
  };

  return (
    <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '28px' }}>

      {/* Export Options Sidebar */}
      <div className="glass-panel" style={{ padding: '28px', height: 'fit-content', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>Export Document</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.5' }}>
          Select your preferred format to export or copy the summary notes.
          Pasting the Markdown directly into Google Docs will automatically preserve the headings, formatting, and checklist states.
        </p>

        {/* Copy Markdown */}
        <button
          onClick={handleCopy}
          className="btn-primary"
          style={{ width: '100%', padding: '12px' }}
        >
          {copied ? <Check size={18} /> : <Copy size={18} />}
          {copied ? 'Copied to Clipboard!' : 'Copy Markdown Notes'}
        </button>

        <div style={{ borderBottom: '1px solid var(--border)', margin: '10px 0' }} />

        {/* Download Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            onClick={handleDownloadMarkdown}
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <FileText size={18} style={{ color: 'var(--primary)' }} />
            Download Markdown (.md)
          </button>

          <button
            onClick={handleDownloadHTML}
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Download size={18} style={{ color: 'var(--accent-green)' }} />
            Download Styled HTML (.html)
          </button>

          <button
            onClick={handleDownloadJSON}
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'flex-start' }}
          >
            <Code size={18} style={{ color: 'var(--secondary)' }} />
            Download Raw JSON (.json)
          </button>
        </div>
      </div>

      {/* Compiled Document Previewer */}
      <div className="glass-panel" style={{
        padding: '32px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        maxHeight: 'calc(100vh - 200px)',
        overflow: 'hidden'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid var(--border)',
          paddingBottom: '12px'
        }}>
          <h4 style={{ fontSize: '1.1rem' }}>Compiled Document Preview</h4>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Markdown Format</span>
        </div>

        <pre style={{
          flex: 1,
          background: 'rgba(0,0,0,0.5)',
          padding: '20px',
          borderRadius: '8px',
          overflowY: 'auto',
          fontSize: '0.85rem',
          fontFamily: 'monospace',
          lineHeight: '1.6',
          color: 'var(--text-muted)',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          border: '1px solid rgba(255,255,255,0.03)'
        }}>
          {compileMarkdown()}
        </pre>
      </div>

    </div>
  );
}
