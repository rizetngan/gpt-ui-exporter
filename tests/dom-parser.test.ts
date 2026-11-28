import { describe, expect, it } from 'vitest';
import { parseBlocks } from '../src/lib/capture/dom-parser';
import { plainTextFromBlocks } from '../src/lib/document/normalize';

describe('ChatGPT DOM parser', () => {
  it('preserves headings, paragraphs, emphasis, links, lists and code', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <h2>Project <strong>summary</strong></h2>
      <p>Read <a href="https://example.com">the source</a> and <em>keep this</em>.</p>
      <ul><li>First item</li><li>Second item</li></ul>
      <pre><code class="language-ts">const value = 42;</code></pre>
      <button>Copy</button>
    `;
    const blocks = parseBlocks(root);
    expect(blocks.map((block) => block.type)).toEqual(['heading', 'paragraph', 'list', 'code']);
    expect(plainTextFromBlocks(blocks)).toContain('Project summary');
    expect(plainTextFromBlocks(blocks)).toContain('const value = 42;');
  });

  it('keeps table cells, inline images, formulas and SVG diagrams', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <table><tbody><tr><th>Metric</th><td>86%</td></tr></tbody></table>
      <p><img src="https://example.com/chart.png" alt="Chart"></p>
      <div class="katex-display"><span class="katex"><math><semantics><annotation encoding="application/x-tex">x^2 + y^2</annotation></semantics></math></span></div>
      <svg viewBox="0 0 10 10"><script>alert(1)</script><path d="M0 0L10 10" onclick="alert(1)"></path></svg>
    `;
    const blocks = parseBlocks(root);
    expect(blocks.some((block) => block.type === 'table')).toBe(true);
    expect(blocks.some((block) => block.type === 'paragraph' && block.children.some((child) => child.type === 'image'))).toBe(true);
    expect(blocks.some((block) => block.type === 'math')).toBe(true);
    const svg = blocks.find((block) => block.type === 'svg');
    expect(svg?.type).toBe('svg');
    if (svg?.type === 'svg') {
      expect(svg.markup).not.toContain('<script');
      expect(svg.markup).not.toContain('onclick');
    }
  });

  it('rejects script URLs and non-image data URLs', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <p><a href="javascript:alert(1)">unsafe link</a>
      <img src="data:text/html,<script>alert(1)</script>" alt="unsafe image"></p>
    `;
    const blocks = parseBlocks(root);
    const paragraph = blocks.find((block) => block.type === 'paragraph');
    expect(paragraph?.type).toBe('paragraph');
    if (paragraph?.type === 'paragraph') {
      expect(paragraph.children.some((node) => node.type === 'link')).toBe(false);
      expect(paragraph.children.some((node) => node.type === 'image')).toBe(false);
      expect(plainTextFromBlocks(blocks)).toContain('unsafe link');
    }
  });

  it('does not serialize buttons or hidden controls', () => {
    const root = document.createElement('div');
    root.innerHTML = '<p>Visible answer</p><button>Copy answer</button><div aria-hidden="true">Hidden label</div>';
    const text = plainTextFromBlocks(parseBlocks(root));
    expect(text).toContain('Visible answer');
    expect(text).not.toContain('Copy answer');
    expect(text).not.toContain('Hidden label');
  });
});