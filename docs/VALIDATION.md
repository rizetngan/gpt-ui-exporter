# Validation

## Automated checks

Run:

```bash
npm run typecheck
npm test
npm run build
```

Latest local run: TypeScript check passed, 17 tests passed, and the production Chrome build completed successfully.

## Parser regression coverage

- Headings, paragraphs and inline emphasis
- Links and inline code
- Ordered and unordered lists
- Code blocks and language labels
- Tables and images
- KaTeX annotation extraction
- SVG script/event-handler stripping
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
| HTML | Opens as a standalone local document |
| DOCX | Opens in Word and remains editable |
| PDF | Print preview has no clipped main content |
| RTF | Opens with Unicode text and common formatting intact |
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

## Known first-build boundaries

- The adapter depends on ChatGPT's rendered DOM and must be regression-tested after significant ChatGPT UI changes.
- Very large conversations are bounded by a 420-step scan limit; the preview displays a warning when that limit is reached.
- External and temporary image URLs are not embedded yet.
- Complex interactive widgets are exported as static visible content.
- PDF is a native print workflow: the user selects **Save as PDF** in Chrome's print dialog.