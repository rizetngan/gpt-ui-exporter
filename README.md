# GPT UI Exporter

[English](README.md) · [简体中文](README.zh-CN.md)

**Export the GPT conversation experience—not just its text.**

Turn long ChatGPT conversations into documents you can preview, edit, archive and share. Preserve the message hierarchy, GPT-style reading layout and rich content exposed by the page. HTML is the fidelity-first format; DOCX, PDF and RTF provide format-appropriate outputs.

[![Latest Release](https://img.shields.io/github/v/release/rizetngan/gpt-ui-exporter?display_name=tag)](https://github.com/rizetngan/gpt-ui-exporter/releases)
[![CI](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/rizetngan/gpt-ui-exporter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[Download latest release](https://github.com/rizetngan/gpt-ui-exporter/releases/latest) · [Installation guide](docs/INSTALL.md)

<p align="center">
  <img src="docs/images/gpt-ui-exporter-overview.webp" alt="GPT UI Exporter: capture a GPT conversation, select messages and export the styled conversation with rich content" width="100%">
</p>

## Not a plain-text conversation dump

GPT UI Exporter rebuilds a conversation as a readable document instead of flattening every turn into a block of copied text.

- **GPT-style conversation layout** — keeps user and assistant turns distinct, with clear message hierarchy and a dedicated reading preview.
- **Rich content** — preserves headings, paragraphs, emphasis, lists, quotes, tables, code, links, MathML and sanitized inline SVG when these are exposed in the page.
- **Graphics inside the conversation** — keeps eligible diagrams and inline SVG in HTML, and embeds available GPT-generated and other conversation images for offline HTML, DOCX, PDF and RTF exports.
- **Choose exactly what to keep** — select individual messages, select all, keep only GPT replies, or invert the selection.
- **Local-first** — captures stay in the browser extension's local database. No separate account or API key is required.

## See the GPT UI workflow

### 1. Preview the conversation

Review the reconstructed conversation before exporting.

![GPT UI Exporter conversation preview](docs/images/preview-demo.png)

### 2. Select the messages you need

Use individual checkboxes or the batch actions: **Select all**, **GPT replies only** and **Invert**. The selected count updates as you make changes.

![Message-level selection in GPT UI Exporter](docs/images/selection-preview.png)

**Save images** is on by default. Turn it off before capture to skip image downloads, or switch **Include images** off in the preview for a text-only export. SVG diagrams remain intact.

![Image inclusion and selective export — browser test with sample content](docs/images/image-export-preview.png)

### 3. Export the visual conversation

HTML is the fidelity-first output, with a standalone page and embedded styles. It is the best choice when the GPT-style reading layout and graphical content matter most.

![Standalone HTML export example](docs/images/export-preview.png)

## Export formats and fidelity

| Format | Best for | Output characteristics |
| --- | --- | --- |
| **HTML** | Reading, archiving and sharing | Fidelity-first standalone page with embedded styles and MathML; preserves supported inline SVG, embedded images and rich content |
| **DOCX** | Further editing and reporting | Editable Word document with semantic headings, paragraphs, lists, tables, embedded images and other supported structures; not a pixel-identical page copy |
| **PDF** | Fixed-layout sharing and printing | Chrome's native print workflow; choose **Save as PDF** |
| **RTF** | Compatibility with common word processors | Unicode text, common emphasis, code, basic tables and embedded PNG/JPEG pictures |

## Workflow

```mermaid
flowchart LR
  A[Open a ChatGPT conversation] --> B[Click GPT UI Exporter]
  B --> C[Capture and rebuild the conversation]
  C --> D[Preview the GPT-style reading view]
  D --> S[Select messages]
  S --> E{Choose a format}
  E --> H[HTML]
  E --> W[DOCX]
  E --> P[PDF]
  E --> R[RTF]
```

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
| Save page | Save the webpage itself | Produces a standalone HTML reading view plus editable DOCX and RTF exports |

## Privacy and data

- The extension reads the active ChatGPT tab only after the user starts a capture.
- No separate backend, external AI API or conversation upload is used.
- Captures are stored in extension-local IndexedDB.
- Uses Chrome's downloads manager only after an explicit export action; it does not read existing download history.
- Captured image bytes are stored locally; the extension may retrieve eligible image assets from their source, including OpenAI image CDN domains. Inaccessible or oversized assets are reported in the preview.

## Current scope

- Supported ChatGPT pages: `chatgpt.com` and `chat.openai.com`.
- Captures the selected conversation branch and content exposed in the page.
- Interactive cards are represented by the static content available in the DOM; hidden runtime state is not serialized.
- Very long conversations have a scan-step limit. The preview reports when that limit is reached.
- HTML is the fidelity-first format. DOCX and RTF prioritize editable semantic structure rather than pixel-perfect web styling; RTF embeds supported PNG/JPEG pictures.

## Documentation

- [Installation guide](docs/INSTALL.md)
- [Development and build](docs/DEVELOPMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Validation](docs/VALIDATION.md)
- [FAQ](docs/FAQ.md)
- [Changelog](CHANGELOG.md)

## License

MIT. See [LICENSE](LICENSE).
