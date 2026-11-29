import { describe, expect, it, vi } from 'vitest';
import { parseBlocks } from '../src/lib/capture/dom-parser';
import { archiveInteractiveResources } from '../src/lib/capture/interactive-assets';
import { createSandboxHtml, sanitizeSnapshotHtml } from '../src/lib/document/interactive';
import { withoutImages } from '../src/lib/document/images';
import type { InteractiveBlock, ChatMessage } from '../src/lib/document/types';

describe('interactive archive capture', () => {
  it('captures an iframe srcdoc app with its inline runtime and a sanitized static snapshot', () => {
    const root = document.createElement('div');
    const frame = document.createElement('iframe');
    frame.title = 'Budget calculator';
    frame.setAttribute('srcdoc', '<!doctype html><html><head><style>.app{color:green}</style></head><body><main class="app"><button id="add">Add</button><output>0</output></main><script>document.querySelector("#add").addEventListener("click",()=>{});</script></body></html>');
    root.append(frame);

    const [block] = parseBlocks(root);
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;

    expect(block.mode).toBe('artifact');
    expect(block.title).toBe('Budget calculator');
    expect(block.html).toContain('addEventListener');
    expect(block.snapshotHtml).not.toContain('Budget calculator');
    expect(block.snapshotHtml).toContain('<button');
    expect(block.snapshotHtml).not.toContain('<script');
    expect(block.text).toContain('Add');
  });

  it('captures a tab list with all linked panels as one widget', () => {
    const root = document.createElement('div');
    root.innerHTML = '<section><div role="tablist"><button role="tab" aria-controls="panel-a" aria-selected="true">Overview</button><button role="tab" aria-controls="panel-b">Details</button></div><div id="panel-a" role="tabpanel">Overview panel</div><div id="panel-b" role="tabpanel" hidden>Details panel</div></section>';
    const blocks = parseBlocks(root);
    expect(blocks).toHaveLength(1);
    const block = blocks[0];
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;
    expect(block.snapshotHtml).toContain('panel-a');
    expect(block.snapshotHtml).toContain('panel-b');
    expect(block.snapshotHtml).toContain('Overview panel');
    expect(block.snapshotHtml).toContain('Details panel');
  });

  it('captures native disclosure and form widgets as an isolated interactive block', () => {
    const root = document.createElement('div');
    root.innerHTML = '<details open><summary>Advanced options</summary><label>Threshold <input type="range" min="0" max="100" value="72"></label></details>';
    const [block] = parseBlocks(root);
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;

    expect(block.mode).toBe('native');
    expect(block.snapshotHtml).toContain('<details open');
    expect(block.snapshotHtml).toContain('type="range"');
    expect(block.text).toContain('Advanced options');

    const sandbox = createSandboxHtml(block);
    expect(sandbox).toContain('Content-Security-Policy');
    expect(sandbox).toContain("connect-src 'none'");
    expect(sandbox).toContain('aria-expanded');
  });

  it('captures an aria-expanded trigger together with its controlled panel', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div><button aria-expanded="false" aria-controls="extra-panel">Show details</button><section id="extra-panel" hidden>Additional details</section></div>';
    const blocks = parseBlocks(root);
    expect(blocks).toHaveLength(1);
    const block = blocks[0];
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;
    expect(block.snapshotHtml).toContain('extra-panel');
    expect(block.snapshotHtml).toContain('Additional details');
    expect(createSandboxHtml(block)).toContain('aria-expanded');
  });

  it('captures a canvas rendering as a static image fallback', () => {
    const root = document.createElement('div');
    root.innerHTML = '<section data-interactive="true"><canvas width="320" height="180" aria-label="Trend chart"></canvas></section>';
    const canvas = root.querySelector('canvas')!;
    Object.defineProperty(canvas, 'toDataURL', { value: () => 'data:image/png;base64,AAAA' });

    const [block] = parseBlocks(root);
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;
    expect(block.snapshotHtml).toContain('data:image/png;base64,AAAA');
    expect(block.snapshotHtml).toContain('alt="Trend chart"');
  });

  it('keeps inline app scripts but strips event handlers and remote executable dependencies', () => {
    const block: InteractiveBlock = {
      type: 'interactive',
      mode: 'artifact',
      title: 'Unsafe sample',
      html: '<html><head><script src="https://evil.example/app.js"></script></head><body><button onclick="alert(1)">Run</button><script>window.ready = true;</script></body></html>',
      snapshotHtml: '<button>Run</button>',
      text: 'Run',
    };
    const sandbox = createSandboxHtml(block);
    expect(sandbox).toContain('window.ready = true');
    expect(sandbox).not.toContain('https://evil.example/app.js');
    expect(sandbox).not.toContain('onclick=');
    expect(sandbox).toContain("default-src 'none'");
  });

  it('inlines trusted OpenAI-hosted app bundles for offline execution', async () => {
    const blob = { size: 22, type: 'application/javascript', text: async () => 'window.booted = true;' } as unknown as Blob;
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => String(blob.size) },
      blob: async () => blob,
    });
    vi.stubGlobal('fetch', fetchMock);
    const message: ChatMessage = {
      id: 'bundle',
      role: 'assistant',
      blocks: [{
        type: 'interactive',
        mode: 'artifact',
        title: 'Bundled app',
        html: '<html><body><script src="/assets/app.js"></script><main>App</main></body></html>',
        snapshotHtml: '<main>App</main>',
        text: 'App',
      }],
    };

    const [result] = await archiveInteractiveResources([message], 'https://chatgpt.com/c/test');
    const block = result?.blocks[0];
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;
    expect(block.html).toContain('window.booted = true;');
    expect(block.html).not.toContain('src="/assets/app.js"');
    expect(fetchMock).toHaveBeenCalledWith('https://chatgpt.com/assets/app.js', expect.objectContaining({ credentials: 'include' }));
  });

  it('drops untrusted external scripts and records a warning', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const message: ChatMessage = {
      id: 'external',
      role: 'assistant',
      blocks: [{
        type: 'interactive',
        mode: 'artifact',
        title: 'External app',
        html: '<html><body><script src="https://evil.example/app.js"></script><main>App</main></body></html>',
        snapshotHtml: '<main>App</main>',
        text: 'App',
      }],
    };

    const [result] = await archiveInteractiveResources([message], 'https://chatgpt.com/c/test');
    const block = result?.blocks[0];
    expect(block?.type).toBe('interactive');
    if (block?.type !== 'interactive') return;
    expect(block.html).not.toContain('evil.example');
    expect(block.warnings?.join(' ')).toContain('外部脚本');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sanitizes static widget snapshots before they enter the archive', () => {
    const html = sanitizeSnapshotHtml('<section><button onclick="alert(1)">Open</button><script>alert(2)</script><iframe src="https://evil.example"></iframe></section>');
    expect(html).toContain('Open');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<iframe');
  });

  it('removes embedded images when the image option is disabled', () => {
    const message: ChatMessage = {
      id: 'interactive-images',
      role: 'assistant',
      blocks: [{
        type: 'interactive',
        mode: 'native',
        title: 'Image widget',
        html: '<html><body><img src="data:image/png;base64,AAAA" alt="Chart"><details><summary>More</summary></details></body></html>',
        snapshotHtml: '<img src="data:image/png;base64,AAAA" alt="Chart"><details><summary>More</summary></details>',
        text: 'Chart',
      }],
    };
    const result = withoutImages(message);
    const block = result.blocks[0];
    expect(block?.type).toBe('interactive');
    if (block?.type === 'interactive') {
      expect(block.html).not.toContain('<img');
      expect(block.snapshotHtml).toContain('[Image: Chart]');
      expect(block.snapshotHtml).not.toContain('data:image/png');
    }
  });
});
