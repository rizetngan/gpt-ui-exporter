# GPT UI Exporter

[English](README.md) · [简体中文](README.zh-CN.md)

Turn long ChatGPT conversations into documents you can review, edit and share.

[![Latest Release](https://img.shields.io/github/v/release/rizetngan/gpt-ui-exporter?display_name=tag)](https://github.com/rizetngan/gpt-ui-exporter/releases)
[![CI](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[Download latest release](https://github.com/rizetngan/gpt-ui-exporter/releases/latest) · [Installation guide](docs/INSTALL.md)

<p align="center">
  <img src="docs/images/popup-overview.png" alt="GPT UI Exporter Chrome extension popup" width="374">
</p>

<p align="center">
  <img src="docs/images/preview-demo.png" alt="GPT UI Exporter conversation preview" width="100%">
</p>

<p align="center">
  <img src="docs/images/selection-preview.png" alt="Select individual messages and GPT replies before export" width="100%">
</p>

## What it does

- **Rebuilds the conversation** — keeps user and assistant turns distinct and preserves headings, paragraphs, emphasis, lists, quotes, tables, code and links.
- **Handles long conversations** — scans ChatGPT's virtualized scroll area, deduplicates messages and restores the original page position.
- **Choose what to export** — select individual turns, all messages, only GPT replies, or invert the selection; export only the messages you need.
- **Local-first** — captures stay in the browser extension's local database. No separate account or API key is required.

## Workflow

```mermaid
flowchart LR
  A[Open a ChatGPT conversation] --> B[Click GPT UI Exporter]
  B --> C[Scan and normalize messages]
  C --> D[Review the preview]
  D --> S[Select messages]
  S --> E{Choose an export format}
  E --> H[HTML]
  E --> W[DOCX]
  E --> P[PDF]
  E --> R[RTF]
```

## Export formats

| Format | Best for | Output |
| --- | --- | --- |
| HTML | Reading, archiving and sharing | Standalone page with embedded styles and MathML; fidelity-first |
| DOCX | Further editing and reporting | Editable Word document with semantic structure |
| PDF | Fixed-layout sharing and printing | Chrome's native print workflow; choose **Save as PDF** |
| RTF | Compatibility with common word processors | Unicode text, common emphasis, code and basic tables |

## HTML export sample

HTML is the fidelity-first format and can be opened or archived as a standalone document.

![Standalone HTML export example](docs/images/export-preview.png)

## Install

### Windows quick install

Run this in PowerShell:

```powershell
irm https://raw.githubusercontent.com/rizetngan/gpt-ui-exporter/main/scripts/install-windows.ps1 | iex
```

The script downloads the latest Release, extracts it locally and opens Chrome's extension manager. On first install, finish these steps in Chrome:

1. Turn on **Developer mode**.
2. Click **Load unpacked**.
3. Select `%LOCALAPPDATA%\GPT UI Exporter`.
4. Pin GPT UI Exporter to the toolbar.
5. Refresh any ChatGPT tabs that were already open.

### Manual install

1. Download the latest Chrome ZIP from [GitHub Releases](https://github.com/rizetngan/gpt-ui-exporter/releases).
2. Extract it to a folder you plan to keep.
3. Open `chrome://extensions` in Chrome.
4. Enable **Developer mode**, then click **Load unpacked**.
5. Select the extracted folder containing `manifest.json`.
6. Open or refresh a ChatGPT conversation.

![Load unpacked in Chrome](docs/images/install-load-unpacked.png)

![GPT UI Exporter loaded in Chrome](docs/images/install-extension-card.png)

See the [installation guide](docs/INSTALL.md) for the full steps and update instructions.

## Use

1. Open the conversation you want to archive on `chatgpt.com`.
2. Click the GPT UI Exporter icon in the Chrome toolbar.
3. Choose **预览并导出**.
4. Select individual messages, all messages, only GPT replies, or invert the selection.
5. Choose HTML, DOCX, PDF or RTF to export only the selected messages.

After installing or updating the extension, refresh any ChatGPT tab that was already open before capturing.

## How it differs from common save methods

| Method | Main purpose | What GPT UI Exporter adds |
| --- | --- | --- |
| Copy and paste | Quick excerpts | Captures the open conversation in one pass, reducing repeated copying and reformatting |
| Browser print | Print the current page | Rebuilds the user/assistant message structure before generating a PDF |
| Save page | Save the webpage itself | Produces standalone HTML plus editable DOCX and RTF exports |

## Privacy and data

- The extension reads the active ChatGPT tab only after the user starts a capture.
- No separate backend, external AI API or conversation upload is used.
- Captures are stored in extension-local IndexedDB.
- Uses Chrome's downloads manager only after an explicit export action; it does not read existing download history.
- Images are linked to their source URLs in this release; temporary or authenticated image URLs may expire.

## Current scope

- Supported ChatGPT pages: `chatgpt.com` and `chat.openai.com`.
- Captures the selected conversation branch and content exposed in the page.
- Interactive cards are represented by the static content available in the DOM; hidden runtime state is not serialized.
- Very long conversations have a scan-step limit. The preview reports when that limit is reached.
- HTML is the fidelity-first format. DOCX and RTF prioritize editable semantic structure.

## Documentation

- [Installation guide](docs/INSTALL.md)
- [Development and build](docs/DEVELOPMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Validation](docs/VALIDATION.md)
- [FAQ](docs/FAQ.md)
- [Changelog](CHANGELOG.md)

## License

MIT. See [LICENSE](LICENSE).
