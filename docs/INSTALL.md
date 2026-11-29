# Install GPT UI Exporter

[English](INSTALL.md) · [简体中文](INSTALL.zh-CN.md)

GPT UI Exporter is distributed as an unpacked Chrome extension ZIP. The first installation requires one manual confirmation in Chrome's extension manager. It uses Chrome's downloads permission to save files only after you explicitly start an export; it does not read existing download history.

## Windows quick install

Open PowerShell and run:

```powershell
irm https://raw.githubusercontent.com/rizetngan/gpt-ui-exporter/main/scripts/install-windows.ps1 | iex
```

The installer:

1. Fetches the latest GitHub Release.
2. Downloads the Chrome ZIP and verifies it against `SHA256SUMS.txt` when provided.
3. Extracts it to `%LOCALAPPDATA%\GPT UI Exporter`.
4. Opens `chrome://extensions`.

Then finish the one-time Chrome setup:

1. Enable **Developer mode**.
2. Click **Load unpacked**.
3. Select `%LOCALAPPDATA%\GPT UI Exporter`.
4. Pin GPT UI Exporter to the toolbar.

## Manual installation

1. Open [GitHub Releases](https://github.com/rizetngan/gpt-ui-exporter/releases).
2. Download the asset named `gpt-ui-exporter-<version>-chrome.zip`.
3. Extract the ZIP to a permanent folder.
4. Open `chrome://extensions`.
5. Enable **Developer mode**.
6. Click **Load unpacked**.
7. Select the extracted folder that contains `manifest.json`.

![Chrome Load unpacked controls](images/install-load-unpacked.png)

After Chrome loads the extension, GPT UI Exporter appears in the extensions list. Pin it to the toolbar for quick access.

![GPT UI Exporter loaded in Chrome](images/install-extension-card.png)

## First use

1. Open a conversation on [ChatGPT](https://chatgpt.com).
2. If the page was already open before installation, refresh it once.
3. Click the GPT UI Exporter toolbar icon.
4. Choose **预览并导出**.
5. Review the conversation and use individual checkboxes, Select all, GPT replies only, or Invert to choose what to export.
6. Choose HTML, DOCX, PDF or RTF; only selected messages are included.

## Update

The extension checks stable GitHub releases at startup and every six hours. A NEW badge and popup action open the verified release source. Unpacked Chrome extensions cannot overwrite or reload their own files; follow the existing update steps below. Keep the installation path unchanged to preserve the extension identity and local documents.

### If installed with the Windows script

Run the same PowerShell command again. The script downloads the latest package into the same folder.

Then:

1. Open `chrome://extensions`.
2. Click the reload icon on the GPT UI Exporter card.
3. Refresh any ChatGPT tab that was already open.

### If installed manually

1. Download the latest Release ZIP.
2. Extract it over the existing extension folder.
3. Open `chrome://extensions` and click the extension's reload icon.
4. Refresh ChatGPT.

Keep the extension folder in the same location after loading it unpacked. Moving or deleting that folder will make Chrome lose the installed extension path.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| GPT UI Exporter is not in the toolbar | Open the puzzle-piece menu and pin the extension |
| Popup says to open a ChatGPT conversation | Switch to a conversation on `chatgpt.com` or `chat.openai.com` |
| Capture finds no messages | Refresh the ChatGPT tab, wait for the conversation to finish loading, then try again |
| The extension was updated but still behaves the same | Click Reload on `chrome://extensions`, then refresh the ChatGPT tab |
| Some images do not load in the export | Check the Save images and Include images options; expired, restricted or oversized images may not be archived |

## Uninstall

1. Open `chrome://extensions`.
2. Find GPT UI Exporter.
3. Click **Remove** and confirm.

Removing the extension also removes its extension-local capture database from that Chrome profile.
