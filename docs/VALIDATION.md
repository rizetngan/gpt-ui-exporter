# Validation

## Automated checks

Run:

```bash
npm run typecheck
npm test
npm run build
```

## Parser regression coverage

- Headings, paragraphs and inline emphasis
- Links and inline code
- Ordered and unordered lists
- Code blocks and language labels
- Tables and images
- KaTeX annotation extraction
- SVG script/event-handler stripping
- Removal of action buttons and hidden controls

## Manual browser acceptance

| Case | Expected result |
| --- | --- |
| ChatGPT new-chat page | Extension explains that a conversation must be opened |
| Normal conversation | Capture completes and preview opens |
| User / assistant turns | Correct order and role presentation |
| Long conversation | Scanning advances through virtualized turns without duplicates |
| Mid-page starting position | Original ChatGPT scroll position is restored |
| Streaming response | Waits up to the configured limit and reports a warning if still active |
| Heading / list / table / code | Preserved in preview and exported HTML |
| Math / SVG | Rendered when exposed in the DOM |
| HTML | Opens as a standalone local document |
| DOCX | Opens in Word and remains editable |
| PDF | Print preview has no clipped main content |
| RTF | Opens with Unicode text and common formatting intact |
| Offline | Preview and HTML rendering work without a backend |

## Known first-build boundaries

- The adapter depends on ChatGPT's rendered DOM and must be regression-tested after significant ChatGPT UI changes.
- Very large conversations are bounded by a 420-step scan limit; the preview displays a warning when that limit is reached.
- External and temporary image URLs are not embedded yet.
- Complex interactive widgets are exported as static visible content.
- PDF is a native print workflow: the user selects **Save as PDF** in Chrome's print dialog.