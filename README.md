# ChatCompass – AI Chat Navigator & Exporter

A zero-dependency Chrome Extension (Manifest V3) to navigate long AI conversations, organize chats into local folders, and export clean Markdown, JSON, and PDF.

## Supported Platforms

- **ChatGPT** (`chatgpt.com`, `chat.openai.com`)
- **Google Gemini** (`gemini.google.com`)
- **Claude** (`claude.ai`)

## Key Features

- **Prompt Outline (`Alt + Shift + C`)**: Live-filtered minimap of every user prompt in the current conversation. Click any item to smoothly scroll to that turn with a brief highlight.
- **Folder Organization**: Save chats into custom local folders, filter saved chats by platform or folder, and jump back to any conversation in one click.
- **Clean Export**:
  - **Copy Markdown**: Copies formatted Markdown with YAML frontmatter to your clipboard.
  - **Download `.md`**: Exports clean Markdown (properly fenced code blocks, GFM tables, lists, and blockquotes).
  - **Export PDF**: Opens a print-ready document with User/Assistant badges and clean typography.
  - **Download `.json`**: Exports structured conversation data.
- **Adaptive Theme**: Automatically matches the host page's light or dark mode.

## Installation (Developer Mode)

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `chatcompass` folder.
4. Open ChatGPT, Gemini, or Claude and press `Alt + Shift + C` (or click the floating **ChatCompass** pill on the right edge).

## Project Structure

```text
chatcompass/
├── manifest.json          # MV3 manifest (storage permission only)
├── background.js          # Initializes default local storage on install
├── popup/                 # Toolbar popup for quick search & panel toggle
├── icons/                 # Extension icons (16, 48, 128)
└── src/
    ├── storage.js         # chrome.storage.local wrapper
    ├── exporter.js        # HTML-to-Markdown, JSON, and PDF print exporter
    ├── content.js         # SPA navigation & MutationObserver lifecycle
    ├── adapters/          # Platform DOM adapters (ChatGPT, Gemini, Claude)
    └── ui/                # Shadow DOM floating drawer & styles
```

## Privacy

All folders, saved chats, and settings are stored locally in `chrome.storage.local`. ChatCompass makes zero network requests, collects no analytics, and only runs on the three supported AI chat domains.
