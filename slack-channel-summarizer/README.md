# Slack Channel Summarizer

**Slack Channel Summarizer** is a high-performance, dark-themed React + Express web application that compiles Slack channel history, comment threads, and shared images into a structured Markdown document. It is designed to help teams quickly digest long conversations, extract action items, and compile shared images/diagrams for documentation. The resulting document is optimized to be copied directly into Google Docs or other team workspaces.

The application uses a **hybrid execution design** that is completely offline/local by default and utilizes the Gemini API (via LiteLLM Gateway) for advanced AI-powered summaries when configured.

---

## Features

*   **Hybrid Summarization Mode:**
    *   **Local Mode (Default):** Generates structured markdown notes including participant activity counts, chronological chat logs, nested replies, and links to shared images—completely offline and free of external AI API dependencies.
    *   **AI Mode (LiteLLM Gateway):** Utilizes `gemini-2.5-flash` via the LiteLLM Gateway to automatically transcribe text from shared images (OCR), summarize diagram concepts, write a high-level executive summary, and generate concrete engineering action item checklists.
*   **Optimized Performance (Parallel Batching):** Slack API requests for message histories, threaded replies, and user profile information are executed in parallel batches to run up to 10x faster and avoid hitting Slack API rate limits.
*   **Image Proxying:** Proxies private Slack attachments locally to attach authentication headers, allowing secure image displays in the web browser.
*   **Interactive Cyberpunk Dark UI:** Premium dark cybersecurity-inspired interface (neon teals, slate panels, glassmorphism) with underline animations and step-by-step compiler progress logging.
*   **Easy Exporting:** One-click copy to clipboard or download as a standalone HTML file—ready to be imported directly into Google Docs or shared with the team.

---

## Directory Structure

Inside the `slack-channel-summarizer` folder:
*   `server.js` — Lightweight Express backend (Slack API proxy, image streaming, Gemini API handler).
*   `src/` — React frontend codebase (Vite, Tailwind-free vanilla CSS, custom tabs, loading progress logging).
*   `public/` — Static assets (favicons, SVGs, and square PNG logos for Slack app registration).

---

## Setup Instructions

### 1. Register a Slack Bot Token
Since this app reads Slack history securely, you need to create a Slack App:
1.  Go to [api.slack.com/apps](https://api.slack.com/apps) and click **Create New App** &rarr; **From Scratch**.
2.  Navigate to **OAuth & Permissions** in the sidebar.
3.  Scroll down to **Scopes** &rarr; **Bot Token Scopes** and add:
    `channels:history`, `groups:history`, `files:read`, `users:read`, `channels:read`, `groups:read`
4.  Scroll to the top and click **Install to Workspace**.
5.  Copy the **Bot User OAuth Token** (starts with `xoxb-`).
6.  **Crucial Security Step:** Open the Slack channel you want to summarize, and invite your bot by typing:
    ```text
    /invite @YourAppName
    ```

### 2. Configure Environment Variables
Create a `.env` file in the root of the `slack-channel-summarizer` project folder:
```env
# Optional: Set these to enable AI summaries. If omitted, the app runs in Local Mode.
GOOGLE_GEMINI_BASE_URL="https://litellm-gateway.example.com"
GEMINI_API_KEY="sk-Your-LiteLLM-Gateway-Key"
```

---

## How to Run

### Install Dependencies
Navigate to the `slack-channel-summarizer` directory and install packages:
```bash
cd slack-channel-summarizer
npm install
```

### Start Development Server
Run the concurrent runner which launches both the React frontend and Express backend:
```bash
npm run dev
```
*   **Frontend UI:** [http://localhost:5173/](http://localhost:5173/)
*   **Express API:** `http://localhost:3001`
