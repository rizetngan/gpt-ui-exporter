# Architecture

## Product flow

```text
ChatGPT tab
   │ user clicks toolbar action
   ▼
WXT popup ── message ──► ChatGPT content adapter
   │                         │
   │                         ├─ wait for active generation
   │                         ├─ walk the virtualized scroll container
   │                         ├─ parse visible message DOM
   │                         └─ normalize into ConversationDocument
   │
   ▼
Extension-local IndexedDB
   │
   ▼
Preview page
   ├─ ChatGPT-inspired renderer
   ├─ theme switch
   └─ export actions
       ├─ HTML: standalone HTML + embedded CSS
       ├─ DOCX: semantic Word document
       ├─ PDF: print-optimized browser document
       └─ RTF: Unicode rich text
```

## Main modules

| Module | Responsibility |
| --- | --- |
| `entrypoints/popup` | Detect the active tab, start capture, show progress and open preview |
| `entrypoints/content.ts` | Run the ChatGPT adapter only on supported ChatGPT pages |
| `lib/capture` | Locate messages, scan virtualized content and parse DOM nodes |
| `lib/document/types.ts` | Canonical semantic document model shared by all renderers |
| `lib/storage` | Persist captures in extension-local IndexedDB |
| `lib/export/html.ts` | Render a standalone HTML reading document |
| `lib/export/docx.ts` | Map semantic blocks into editable Word elements |
| `lib/export/rtf.ts` | Serialize rich text, lists, tables and embedded PNG/JPEG picture groups to RTF |
| `entrypoints/preview` | Preview, theme switching and export orchestration |

## Document model

The canonical document separates content semantics from the presentation layer:

- Message: role, stable ID and ordered blocks.
- Inline nodes: text, emphasis marks, links, inline images and math.
- Block nodes: paragraphs, headings, lists, code, quotes, tables, images, math, SVG and rules.
- Document metadata: source URL, capture time, source theme and warnings.

Renderers consume the same model. They do not independently scrape the page, which prevents format-specific extraction differences.

## Capture strategy

1. Capture is user initiated; the content adapter does not add a persistent floating widget to ChatGPT.
2. The adapter reads the selected conversation branch visible in the current page.
3. It waits briefly for active generation to stop, then records the current scroll position.
4. It moves through the scroll container in overlapping viewport steps, collecting messages by explicit IDs or deterministic content hashes.
5. It restores the original scroll position even if parsing fails.
6. The result reports scan-limit and partial-capture warnings instead of silently claiming a complete export.

The adapter reads the rendered DOM and does not depend on undocumented private conversation endpoints. ChatGPT can change its DOM; selectors and fixtures therefore need regression coverage.

## DOM compatibility

The capture layer keeps two message adapters:

- **Legacy layout** — messages exposed through `[data-message-author-role]`.
- **Current layout** — role headers exposed through `[data-conversation-role]`, followed by the user or assistant content node. Assistant content is exposed through `[data-response-body]`; user content is read from the adjacent user-message container.

For the current layout, the transcript is hosted inside ChatGPT's virtualized conversation area. The scanner prefers the dedicated scroll host (`[data-mcp-app-scroll-host="true"]` / `.thread-scroll-container`), walks it in overlapping viewport steps, and deduplicates using message identifiers exposed by the page.

The adapter deliberately keeps parsing separate from the role/header lookup. A future ChatGPT markup change should be handled by updating the DOM adapter and its fixtures, not by rewriting the document model or export renderers.

## Export boundaries

- HTML is the fidelity-first format and includes its own style sheet.
- DOCX preserves editable semantic structures; it is not a pixel-identical copy of the web page.
- PDF uses Chrome's native print engine to avoid rasterizing the text.
- RTF preserves Unicode text and common rich-text formatting, embedding PNG/JPEG as native picture groups.
- Image capture defaults to enabled. The content script archives image bytes during scanning; the popup retries eligible OpenAI CDN assets when page access fails. Embedded data URLs share the local document model. The preview filters image nodes independently of message selection. HTML and DOCX preserve image bytes; PDF uses the preview's embedded images; RTF converts supported sources to embedded PNG/JPEG picture data at export time.
- Interactive cards are represented by the visible static content available in the DOM. Hidden runtime state is not serialized.

## Privacy model

- No backend service.
- No analytics or telemetry.
- No account credential or cookie extraction.
- No conversation content upload.
- Captured documents stay in the browser extension's local IndexedDB until the user exports them or clears extension data.