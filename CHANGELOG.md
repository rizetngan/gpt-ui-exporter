# Changelog

## 0.1.1 — ChatGPT conversation compatibility

- Add support for the current ChatGPT conversation DOM using `data-conversation-role`, `data-response-body` and the current user-message content markers.
- Keep the legacy `data-message-author-role` adapter for older ChatGPT layouts.
- Detect the current ChatGPT conversation scroll host and preserve the original scroll position during capture.
- Fix conversation title selection so assistant message headings are not mistaken for the conversation title.
- Add regression coverage for the current virtualized conversation layout.

## 0.1.0 — Initial release

- Add a Manifest V3 Chrome extension built with WXT, React and TypeScript.
- Capture the active ChatGPT conversation from the rendered page.
- Scan long and virtualized conversations, merge messages and restore the original scroll position.
- Normalize conversation content into a shared semantic document model.
- Reconstruct user and assistant message presentation in a dedicated preview.
- Preserve headings, emphasis, links, lists, tables, code, images, MathML and sanitized inline SVG where available.
- Export standalone HTML, editable DOCX, print-ready PDF and RTF.
- Store captures locally in extension IndexedDB.
- Add English and Simplified Chinese documentation and automated CI checks.