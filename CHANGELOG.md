# Changelog

## Unreleased — Interactive Archive

- Add a default-on option to preserve interactive content when capturing a conversation.
- Capture accessible iframe srcdoc/same-origin app source and native response widgets such as details, tabs and form controls.
- Inline trusted OpenAI-hosted and Blob-backed scripts, styles and image assets within bounded size limits.
- Render supported interactive HTML in an opaque-origin sandbox with a restrictive CSP; provide a static print snapshot and readable DOCX/RTF fallbacks.
- Exclude account-level ChatGPT actions and inaccessible cross-origin runtime state.
- Add DOMPurify-based static snapshot sanitization and interactive archive regression tests.

## 0.1.4 — Stable release update checks

- Check stable GitHub Releases at startup and every six hours.
- Show a NEW toolbar badge and a popup update entry when a newer release is available.
- Allow users to open the release page or skip a specific version.
- Confirm the expected Chrome ZIP and SHA256SUMS asset exist before showing an update.
- Keep installation replacement and Chrome reload under user control; do not silently overwrite unpacked extension files.
## 0.1.3 — Image-inclusive export

- Archive available conversation images locally, including generated image cards exposed in ChatGPT responses.
- Default to Save images on; allow capture without downloading pictures and preview-time inclusion toggling.
- Embed image bytes in standalone HTML, DOCX, PDF print output and RTF (native PNG/JPEG picture groups).
- Preserve selective message export and inline SVG diagrams.
- Report unavailable images and restrict privileged image retrieval to ChatGPT/OpenAI image hosts.
- Add automated image/RTF tests, isolated Chromium multi-format export acceptance and bilingual documentation.

## 0.1.2 — Selective message export

- Rework the bilingual project README around the product's core value: exporting GPT-style conversation UI and rich graphical content, not only plain text.
- Add an optimized product overview graphic showing capture, message selection and multi-format export.
- Reorganize the README screenshots to highlight the conversation preview, message-level selection and HTML export result.
- Add individual message checkboxes and batch actions: select all, GPT replies only, and invert selection.
- Show a live selected-message count; disable all export actions when nothing is selected.
- Apply the same selected-message set to HTML, DOCX, PDF print output and RTF.
- Add regression tests for selection behavior, selected DOCX generation, HTML/RTF filtering and PDF print exclusion.
- Use Chrome's downloads API to save generated files reliably after an explicit export action; do not read existing download history.
- Wait for ChatGPT's virtualized message list to hydrate before capture, avoiding premature empty-conversation errors.
- Add bilingual documentation and a real-browser selection screenshot.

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
