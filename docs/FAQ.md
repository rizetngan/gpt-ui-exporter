# FAQ

[English](FAQ.md) · [简体中文](FAQ.zh-CN.md)

## Capture says no messages were detected

Check these items in order:

1. Make sure the active tab is a conversation on `chatgpt.com` or `chat.openai.com`, not the home or settings page.
2. Refresh the ChatGPT tab and wait for the conversation to finish loading.
3. If the assistant is still generating, wait for it to finish before capturing.
4. Open `chrome://extensions`, confirm GPT UI Exporter is enabled and click Reload after an update.

## Why does the extension need the downloads permission?

The permission lets GPT UI Exporter save HTML, DOCX and RTF files through Chrome's download manager after you explicitly start an export. The extension does not read existing download history or upload exported files or conversation content.

## How do I export only GPT replies or selected messages?

Each message has its own checkbox in the preview. Select messages individually, or use **Select all**, **GPT replies only**, or **Invert** to change the selection in bulk. The selected count updates live, and all four export formats include only selected messages. Export actions are disabled when nothing is selected.

## Why must I refresh ChatGPT after installing or updating?

Chrome injects the content script when a page loads. Installing or reloading an extension does not replace a content script that is already running in an open ChatGPT tab.

## Can very long conversations be captured?

The extension scans ChatGPT's virtualized scroll area and deduplicates messages by their identifiers. Extremely long conversations are bounded by a scan-step limit. The preview shows a warning if that limit is reached; review the message count and final turns before exporting.

## Why might an exported image fail to load?

Version 0.1.3 archives available image bytes locally by default. Expired, restricted or oversized images may still be unavailable and are marked in the preview. Disable Save images before capture to skip image downloads; Include images in the preview controls the output. RTF embeds PNG/JPEG bytes as native picture objects. GIF, BMP and other convertible image formats are rasterized to PNG for RTF only; animated GIFs become a still frame in RTF, while HTML retains the original GIF.

## Why does PDF open the print dialog?

PDF uses Chrome's native print engine to produce a text-based PDF instead of rasterizing the entire page. Choose **Save as PDF** in the print dialog.

## Why is DOCX not pixel-identical to the preview?

HTML is the fidelity-first format. DOCX prioritizes editability and semantic structure, so complex layouts, interactive cards and some visualizations may not be pixel-identical.

## Is conversation content uploaded?

No. The extension has no separate backend and does not upload conversation content. Captures stay in extension-local IndexedDB for the current Chrome profile.
