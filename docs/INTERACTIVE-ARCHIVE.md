# Interactive Archive

## Goal

Preserve the interactive output embedded in a ChatGPT response, while keeping account-level ChatGPT controls out of the archive.

The feature has two capture paths:

1. **Generated apps** — iframe srcdoc or same-origin iframe documents that expose their source.
2. **Native response widgets** — semantic HTML controls such as disclosure panels, tab groups, forms, inputs and selects.

## Capture model

Interactive content is represented as an InteractiveBlock in the shared document model:

- **artifact** stores the accessible app source and a sanitized static snapshot.
- **native** stores a sanitized clone of a native response widget, including current form values and computed visual styles.
- **snapshot** stores a static placeholder when the original embedded source cannot be read.

The content adapter only looks inside message content and excludes hidden controls, action toolbars and page-level ChatGPT actions. The capture option **Preserve interactive content** is on by default.

Trusted OpenAI-hosted scripts, styles and image resources exposed by an embedded app are fetched during capture and inlined within size limits. Blob-backed assets are also inlined so the saved archive does not depend on a temporary browser Blob URL. Untrusted third-party executable resources are not downloaded.

## Rendering and export

| Destination | Behavior |
| --- | --- |
| Preview | Runs supported interactive source in an isolated iframe |
| Standalone HTML | Embeds a live sandboxed iframe plus a static print snapshot |
| PDF | Prints the static snapshot |
| DOCX | Writes a readable text fallback and capture warnings |
| RTF | Writes a readable text fallback and capture warnings |

The live frame uses sandbox="allow-scripts" without allow-same-origin. Its CSP blocks external subresources and connection APIs; the iframe sandbox also denies same-origin access, popups, top-level navigation, plugins and form submission. A small parent/child message bridge only reports the frame's preferred height; the parent verifies the message source before applying it.

Native widget support replays standard browser behavior for disclosure panels and basic ARIA tab/expanded controls. It does not attempt to serialize arbitrary React event listeners from the parent page.

## Explicit exclusions

- Like/dislike, regenerate, edit, share and other account-level ChatGPT actions.
- Controls that belong to the conversation toolbar rather than the response body.
- Hidden server-side state, authenticated API calls and backend persistence.
- Cross-origin iframe internals when the page does not expose readable source.
- Arbitrary third-party scripts, network calls, nested frames and external executable dependencies.

If a component relies on unavailable resources or inaccessible cross-origin state, the archive keeps its readable snapshot/placeholder and records a warning instead of silently claiming full interactivity.

## Security boundaries

- Never use allow-same-origin on archived interactive frames.
- Never allow a captured frame to access the parent DOM or extension APIs.
- Do not enable arbitrary connect-src, form-action, worker-src, object-src or nested frame-src.
- Remove inline event-handler attributes, JavaScript URLs, external script references and unsafe embedded objects before rendering.
- Sanitize static snapshots with DOMPurify.
- Keep resource inlining restricted to trusted OpenAI hosts and Blob URLs, with per-resource and per-conversation byte limits.

## Acceptance checklist

- [x] Capture an inline srcdoc app with inline JavaScript.
- [ ] Capture a same-origin iframe whose source is readable.
- [x] Verify a button-driven state change survives in Preview and exported HTML (headless Chrome: 0 to 1).
- [x] Verify native details, tabs, aria-expanded and range inputs; select control coverage remains pending.
- [x] Verify canvas-based charts retain a static PNG snapshot for PDF/print.
- [x] Verify message toolbar controls are not captured.
- [x] Verify external scripts and event-handler attributes are removed.
- [x] Verify an archived frame cannot read the parent document (headless Chrome returns SecurityError).
- [ ] Verify network requests are blocked in a live browser session.
- [x] Verify HTML provides a script-free static print snapshot rather than printing the live frame.
- [x] Verify DOCX and RTF contain a readable fallback.
- [x] Verify disabling images removes embedded widget images.
- [ ] Verify inaccessible cross-origin content produces a warning and static fallback.

- [ ] Run a live authenticated ChatGPT artifact/Canvas capture against current production DOM.
