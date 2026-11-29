import { describe, expect, it } from 'vitest';
import { renderStandaloneHtml } from '../src/lib/export/html';
import { renderRtf } from '../src/lib/export/rtf';
import type { ConversationDocument } from '../src/lib/document/types';

const sample: ConversationDocument = {
  schemaVersion: 2,
  id: 'sample',
  title: 'Export test',
  sourceUrl: 'https://chatgpt.com/c/sample',
  capturedAt: '2026-11-28T00:00:00.000Z',
  theme: 'light',
  warnings: ['Interactive source warning.', 'External script removed.'],
  messages: [{
    id: 'm1',
    role: 'assistant',
    blocks: [
      { type: 'heading', level: 2, children: [{ type: 'text', text: 'Rich output' }] },
      { type: 'paragraph', children: [{ type: 'text', text: 'Hello ', marks: ['bold'] }, { type: 'link', href: 'https://example.com', children: [{ type: 'text', text: 'world' }] }] },
      { type: 'math', tex: 'x^2 + y^2', display: true },
      { type: 'code', language: 'ts', code: 'const ok = true;' },
      { type: 'interactive', mode: 'artifact', title: 'Interactive demo', html: '<html><body><button>Run</button><script>window.ready=true</script></body></html>', snapshotHtml: '<button>Run</button>', text: 'Run demo', warnings: ['External script removed.'] },
    ],
  }],
};

describe('document renderers', () => {
  it('creates a standalone HTML document with message styling, MathML and sandboxed interactive content', async () => {
    const html = await renderStandaloneHtml(sample);
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Rich output');
    expect(html).toContain('const ok = true;');
    expect(html).toContain('.message.assistant');
    expect(html).toContain('<math');
    expect(html).toContain('sandbox="allow-scripts"');
    expect(html).toContain('Content-Security-Policy');
    expect(html).toContain('interactive-print');
    expect(html).toContain('window.ready=true');
    expect(html).toContain('Interactive source warning.');
  });

  it('creates a DOCX blob with editable document content', async () => {
    const { buildDocx } = await import('../src/lib/export/docx');
    const blob = await buildDocx(sample);
    expect(blob.size).toBeGreaterThan(1000);
    expect(blob.type).toContain('wordprocessingml');
  });

  it('creates valid RTF framing and encodes non-ASCII text', () => {
    const localized = { ...sample, title: '导出测试' };
    const rtf = renderRtf(localized);
    expect(rtf.startsWith('{\\rtf1')).toBe(true);
    expect(rtf).toContain('\\u');
    expect(rtf).toContain('Interactive demo');
    expect(rtf).toContain('External script removed.');
    expect(rtf.endsWith('}')).toBe(true);
    expect(rtf).not.toContain('\\pict');
  });
});
