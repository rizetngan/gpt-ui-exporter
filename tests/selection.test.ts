import { describe, expect, it } from 'vitest';
import type { ConversationDocument } from '../src/lib/document/types';
import { selectMessages, selectedDocument } from '../src/lib/document/selection';
import { renderStandaloneHtml } from '../src/lib/export/html';
import { renderRtf } from '../src/lib/export/rtf';
import { readFileSync } from 'node:fs';

const document: ConversationDocument = {
  schemaVersion: 2, id: 'selection', title: 'Selection', sourceUrl: 'https://chatgpt.com/c/selection',
  capturedAt: '2026-11-28T00:00:00.000Z', theme: 'light', warnings: [],
  messages: (['user', 'assistant', 'user', 'assistant'] as const).map((role, index) => ({
    id: String(index), role, blocks: [{ type: 'paragraph', children: [{ type: 'text', text: 'message-token-' + index }] }],
  })),
};

describe('message selection', () => {
  it('selects all messages', () => expect([...selectMessages(document, new Set(), 'all')]).toEqual([0, 1, 2, 3]));
  it('selects only GPT replies', () => expect([...selectMessages(document, new Set([0]), 'assistant')]).toEqual([1, 3]));
  it('inverts the current selection, including empty and full sets', () => {
    expect([...selectMessages(document, new Set([1, 2]), 'invert')]).toEqual([0, 3]);
    expect(selectMessages(document, new Set([0, 1, 2, 3]), 'invert').size).toBe(0);
    expect(selectMessages(document, new Set(), 'invert').size).toBe(4);
  });
  it('preserves chronological order and the original document', () => {
    expect(selectedDocument(document, new Set([3, 1])).messages.map(m => m.id)).toEqual(['1', '3']);
    expect(document.messages).toHaveLength(4);
    expect(selectedDocument(document, new Set()).messages).toHaveLength(0);
  });
  it('excludes unselected messages from HTML and RTF output', async () => {
    const chosen = selectedDocument(document, new Set([1, 3]));
    for (const output of [await renderStandaloneHtml(chosen), renderRtf(chosen)]) {
      expect(output).toContain('message-token-1');
      expect(output).toContain('message-token-3');
      expect(output).not.toContain('message-token-0');
      expect(output).not.toContain('message-token-2');
    }
  });
  it('builds a DOCX from the selected message subset', async () => {
    const { buildDocx } = await import('../src/lib/export/docx');
    const chosen = selectedDocument(document, new Set([1, 3]));
    const blob = await buildDocx(chosen);
    expect(chosen.messages).toHaveLength(2);
    expect(blob.size).toBeGreaterThan(1000);
    expect(blob.type).toContain('wordprocessingml');
  });
  it('omits unselected messages from the PDF print view', () => {
    const css = readFileSync('src/entrypoints/preview/style.css', 'utf8');
    expect(css).toContain('@media print{.selection-bar,.message-selection input,.message.is-excluded{display:none!important}');
  });
});
