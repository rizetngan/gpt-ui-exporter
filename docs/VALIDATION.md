# Validation

## Automated checks

Run:

```bash
npm run typecheck
npm test
npm run build
```

Current interactive-archive branch: TypeScript check passed, 34 automated tests passed, and the production Chrome build completed successfully.

## Parser regression coverage

- Headings, paragraphs and inline emphasis
- Links and inline code
- Ordered and unordered lists
- Code blocks and language labels
- Tables and images
- KaTeX annotation extraction
- SVG script/event-handler stripping
- Interactive iframe srcdoc capture and static snapshot generation
- Native disclosure/form widget capture and form-state preservation
- Canvas rendering snapshots are converted to embedded PNG fallbacks
- DOMPurify sanitization for static widget snapshots
- Sandboxed HTML generation, CSP restrictions and event-handler stripping
- Interactive image removal when the image option is disabled
- Removal of action buttons and hidden controls
- Legacy `data-message-author-role` capture adapter
- Current `data-conversation-role` / `data-response-body` capture adapter
- Virtualized transcript scroll-host detection
- Message order, stable IDs and original scroll-position restoration
- Conversation title selection independent of headings inside assistant replies
- Message selection: individual toggle, select all, assistant-only selection, and invert
- Selected-message filtering for HTML and RTF, DOCX generation from the selected subset, and PDF print exclusion
- Empty selection disables all export actions

## Manual browser acceptance

| Case | Expected result |
| --- | --- |
| ChatGPT new-chat page | Extension explains that a conversation must be opened |
| Normal conversation | Capture completes and preview opens |
| Current ChatGPT conversation layout | Reads `data-conversation-role` headers and adjacent message bodies |
| User / assistant turns | Correct order and role presentation |
| Conversation title | Uses the ChatGPT conversation title, not a heading inside an assistant reply |
| Long conversation | Scanning advances through virtualized turns without duplicates |
| Mid-page starting position | Original ChatGPT scroll position is restored |
| Streaming response | Waits up to the configured limit and reports a warning if still active |
| Heading / list / table / code | Preserved in preview and exported HTML |
| Math / SVG | Rendered when exposed in the DOM |
| Iframe srcdoc app | Inline app script and visible controls are preserved in an isolated preview frame |
| Native response widget | Details, basic ARIA tabs, expanded panels and form controls remain usable |
| Account-level ChatGPT controls | Like/dislike, regenerate, edit and share controls are not captured |
| External executable dependencies | Untrusted third-party scripts are removed; a static fallback and warning are retained |
| Sandboxed app | Cannot access parent DOM or extension APIs; external resource loads and connection APIs are blocked by CSP |
| HTML print | Uses the static snapshot instead of the live app frame |
| DOCX / RTF | Interactive content has a readable text fallback |
| HTML | Opens as a standalone local document |
| DOCX | Opens in Word and remains editable |
| PDF | Print preview has no clipped main content |
| RTF | Opens with Unicode text, common formatting and embedded PNG/JPEG picture data |
| Message selection | Individual checkbox, select all, GPT replies only, and invert update the selected count |
| Selective export | HTML, DOCX, PDF and RTF contain only selected messages |
| Empty selection | All export actions are disabled |
| Offline | Preview and HTML rendering work without a backend |

## Latest live acceptance

- Environment: Windows + Chrome 158, current ChatGPT conversation layout.
- Live capture: current role headers and adjacent message bodies were detected; user/assistant order and the conversation title were correct.
- Scroll position: the original ChatGPT scroll position was restored after capture.
- Demo preview: headings, lists, tables, an SVG chart, math and code rendered in the preview.
- Live selection acceptance: default all-selected state, assistant-only, invert, individual toggle, select all, and empty-selection export lock all passed in Chrome.
- Selection screenshot: `docs/images/selection-preview.png`.

## Interactive Archive acceptance (automated fixtures)

- Ten dedicated tests cover iframe srcdoc capture, native widget capture, CSP sandbox output, static snapshot sanitization and image removal inside interactive HTML.
- Export tests verify sandboxed HTML, print snapshot inclusion and readable RTF fallback.
- Headless Chrome smoke test passed: the archived counter increments from 0 to 1, the iframe cannot read the parent document (SecurityError), and the frame uses sandbox=allow-scripts only.

A live authenticated ChatGPT artifact/Canvas acceptance is still required before release.

## v0.1.3 image acceptance

- 24 automated tests passed, including image capture, HTML embedding, DOCX media and text-only filtering.
- Windows isolated Chromium, routed synthetic ChatGPT conversation and test PNG: default image toggle, capture disabled (no additional archive request), captured image bytes, preview off/on, assistant-only selection and disabled preview toggle after text-only capture all passed.
- Actual HTML, DOCX and RTF downloads contained embedded image bytes when enabled and none when disabled. Actual PDF print output contained an image object only when enabled.
- RTF picture groups use native \\pngblip / \\jpegblip payloads with explicit pixel and display dimensions; image payloads were decoded and checked against the PNG signature.
- GIF browser acceptance: the standalone HTML retains the original GIF data URL, while RTF converts it to PNG at export time and embeds the decoded PNG bytes.
- Screenshot: `docs/images/image-export-preview.png` (synthetic sample conversation, actual extension UI).
- Authenticated live ChatGPT-generated image variants have not yet been verified in this build.

## Known boundaries

- The adapter depends on ChatGPT's rendered DOM and must be regression-tested after significant ChatGPT UI changes.
- Very large conversations are bounded by a 420-step scan limit; the preview displays a warning when that limit is reached.
- Images that cannot be fetched or exceed the archive size budget are marked unavailable; RTF embeds archived PNG/JPEG image bytes as native picture objects.
- Interactive apps are preserved when source is exposed through srcdoc or a readable same-origin iframe. Third-party executable dependencies and inaccessible cross-origin app internals are not restored; they fall back to a static snapshot with a warning.
- PDF is a native print workflow: the user selects **Save as PDF** in Chrome's print dialog.