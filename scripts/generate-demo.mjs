import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!doctype html><html><body></body></html>');
Object.assign(globalThis, { window: dom.window, document: dom.window.document, DOMParser: dom.window.DOMParser });
const { renderStandaloneHtml } = await import('../src/lib/export/html.ts');

const chartSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 260" role="img" aria-label="Weekly activity chart">
  <rect width="720" height="260" rx="18" fill="#f7f8fa"/>
  <g stroke="#e2e5eb" stroke-width="1"><path d="M64 48H680M64 96H680M64 144H680M64 192H680"/></g>
  <g fill="#8c9ab2"><rect x="102" y="120" width="44" height="72" rx="7"/><rect x="190" y="91" width="44" height="101" rx="7"/><rect x="278" y="104" width="44" height="88" rx="7"/><rect x="366" y="65" width="44" height="127" rx="7"/><rect x="454" y="78" width="44" height="114" rx="7"/><rect x="542" y="42" width="44" height="150" rx="7"/></g>
  <path d="M124 111L212 82L300 95L388 56L476 69L564 33" fill="none" stroke="#2c8a68" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="#2c8a68"><circle cx="124" cy="111" r="5"/><circle cx="212" cy="82" r="5"/><circle cx="300" cy="95" r="5"/><circle cx="388" cy="56" r="5"/><circle cx="476" cy="69" r="5"/><circle cx="564" cy="33" r="5"/></g>
  <g fill="#7c8492" font-family="Arial,sans-serif" font-size="13"><text x="124" y="222" text-anchor="middle">Mon</text><text x="212" y="222" text-anchor="middle">Tue</text><text x="300" y="222" text-anchor="middle">Wed</text><text x="388" y="222" text-anchor="middle">Thu</text><text x="476" y="222" text-anchor="middle">Fri</text><text x="564" y="222" text-anchor="middle">Sat</text></g>
</svg>`;
const imageData = 'data:image/svg+xml,' + encodeURIComponent(chartSvg);
const interactiveDemoHtml = [
  '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:22px;font:14px/1.5 Inter,Arial,sans-serif;color:#243247;background:#f7f9fc}.card{max-width:460px;margin:auto;padding:22px;border:1px solid #dfe6ef;border-radius:16px;background:#fff;box-shadow:0 8px 28px #1b365d12}.value{display:block;font-size:42px;font-weight:700;margin:12px 0 18px;color:#276c58}button{border:0;border-radius:9px;padding:10px 16px;background:#276c58;color:white;font-weight:600;cursor:pointer}button:active{transform:translateY(1px)}</style></head><body>',
  '<main class="card"><strong>Interactive counter</strong><p>Click the button to change the state.</p><output id="value" class="value">0</output><button id="add" type="button">Add one</button></main>',
  '<script>let count=0;const value=document.getElementById("value");document.getElementById("add").addEventListener("click",()=>{value.textContent=String(++count)});</script>',
  '</body></html>',
].join('');
const interactiveDemoSnapshot = '<section><strong>Interactive counter</strong><p>Current value: 0</p><button type="button">Add one</button></section>';


const document = {
  schemaVersion: 2,
  id: 'demo',
  title: 'A conversation, faithfully restored',
  sourceUrl: 'https://chatgpt.com/',
  capturedAt: '2026-11-29T09:00:00.000Z',
  theme: 'light',
  warnings: [],
  interactiveCaptured: true,
  messages: [
    {
      id: 'u1',
      role: 'user',
      blocks: [
        { type: 'paragraph', children: [{ type: 'text', text: 'Can you turn this discussion into a clear project brief, while keeping the original structure and important details?' }] },
      ],
    },
    {
      id: 'a1',
      role: 'assistant',
      blocks: [
        { type: 'paragraph', children: [{ type: 'text', text: 'Absolutely. I’ll preserve the meaning and make the result easier to scan, share and continue editing.' }] },
        { type: 'heading', level: 2, children: [{ type: 'text', text: 'Project direction' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'The goal is to build a ' }, { type: 'text', text: 'local-first workflow', marks: ['bold'] }, { type: 'text', text: ' that turns a long conversation into a document without flattening its visual hierarchy.' }] },
        { type: 'list', ordered: false, items: [
          [{ type: 'paragraph', children: [{ type: 'text', text: 'Keep user and assistant turns visually distinct.' }] }],
          [{ type: 'paragraph', children: [{ type: 'text', text: 'Preserve headings, tables, code, links and formulas.' }] }],
          [{ type: 'paragraph', children: [{ type: 'text', text: 'Let the user review the result before exporting.' }] }],
        ] },
        { type: 'heading', level: 3, children: [{ type: 'text', text: 'A small data snapshot' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'The normalized document model keeps content separate from the renderer, so each export format can make its own trade-offs.' }] },
        { type: 'table', rows: [
          [[{ type: 'text', text: 'Format' }], [{ type: 'text', text: 'Best use' }], [{ type: 'text', text: 'Output' }]],
          [[{ type: 'text', text: 'HTML' }], [{ type: 'text', text: 'Visual fidelity' }], [{ type: 'text', text: 'Standalone' }]],
          [[{ type: 'text', text: 'DOCX' }], [{ type: 'text', text: 'Further editing' }], [{ type: 'text', text: 'Editable' }]],
          [[{ type: 'text', text: 'PDF' }], [{ type: 'text', text: 'Sharing' }], [{ type: 'text', text: 'Print-ready' }]],
        ] },
        { type: 'image', src: imageData, alt: 'Weekly activity trend' },
        { type: 'math', tex: String.raw`\sum_{i=1}^{n} w_i x_i = 1`, display: true },
        { type: 'code', language: 'ts', code: 'const exportFormats = [\'html\', \'docx\', \'pdf\', \'rtf\'];\nconst isLocalFirst = true;' },
        { type: 'interactive', mode: 'artifact', title: 'Interactive counter', html: interactiveDemoHtml, snapshotHtml: interactiveDemoSnapshot, text: 'A small counter whose button updates the visible value.' },
      ],
    },
    {
      id: 'u2',
      role: 'user',
      blocks: [
        { type: 'paragraph', children: [{ type: 'text', text: 'What should the first release prioritize?' }] },
      ],
    },
    {
      id: 'a2',
      role: 'assistant',
      blocks: [
        { type: 'paragraph', children: [{ type: 'text', text: 'Start with a reliable capture-and-review loop. A smaller set of faithful, predictable exports is more valuable than a long format list that silently loses structure.' }] },
        { type: 'paragraph', children: [{ type: 'text', text: 'Reference: ' }, { type: 'link', href: 'https://chatgpt.com/', children: [{ type: 'text', text: 'ChatGPT' }] }] },
      ],
    },
  ],
};

const html = await renderStandaloneHtml(document);
const output = resolve(process.cwd(), 'docs', 'demo-export.html');
await writeFile(output, html, 'utf8');
console.log('Generated', output);
