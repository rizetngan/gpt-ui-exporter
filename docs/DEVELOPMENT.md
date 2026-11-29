# Development

[English](DEVELOPMENT.md) · [简体中文](DEVELOPMENT.zh-CN.md)

## Requirements

- Node.js 22+
- npm
- Google Chrome for manual extension testing

## Setup

```bash
git clone https://github.com/rizetngan/gpt-ui-exporter.git
cd gpt-ui-exporter
npm install
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the WXT development build |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run Vitest tests |
| `npm run check` | Run typecheck, tests and production build |
| `npm run build` | Build the Chrome Manifest V3 extension |
| `npm run zip` | Create the distributable Chrome ZIP |
| `npm run demo` | Regenerate `docs/demo-export.html` |

The unpacked production build is written to `.output/chrome-mv3/`. The release ZIP is written to `.output/`.

## Load the development build

1. Run `npm run build`.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select `.output/chrome-mv3/`.
6. Open or refresh a ChatGPT conversation.

After changing the content script, reload the extension and refresh the ChatGPT tab. Content scripts already injected into an open tab are not replaced by an extension reload alone.

## Project structure

```text
src/
  entrypoints/
    content.ts          ChatGPT content-script entry
    background.ts      Stable release update checks
    popup/              Toolbar popup and capture action
    preview/            Conversation preview and export UI
  lib/
    capture/            DOM adapters, virtual scrolling, iframe capture and asset archiving
    document/           Shared document model, message selection and sandbox policies
    export/             Interactive HTML, DOCX, PDF print and RTF serializers
    storage/            Extension-local IndexedDB
  styles/               Shared styles
tests/                  Parser, capture and export regression tests
docs/                   User guides, architecture and validation
scripts/                Demo and installer scripts
```

## Capture adapter tests

The capture layer supports both:

- Legacy ChatGPT message nodes: `[data-message-author-role]`
- Current ChatGPT conversation roles: `[data-conversation-role]`, with message bodies in the adjacent user or assistant content nodes

The current layout also uses a virtualized transcript and a dedicated scroll host. Regression tests cover both DOM generations, message ordering, title selection and scroll restoration.

## Release

1. Update the version in `package.json`.
2. Keep the popup version label and `CHANGELOG.md` in sync.
3. Run `npm run check`.
4. Run `npm run zip`.
5. Commit and push the changes.
6. Push a version tag such as `v0.2.0`; the GitHub Release workflow builds and attaches the Chrome ZIP.

See [Architecture](ARCHITECTURE.md), [Interactive Archive](INTERACTIVE-ARCHIVE.md) and [Validation](VALIDATION.md) for implementation and acceptance details.
