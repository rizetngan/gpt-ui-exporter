import { beforeEach, describe, expect, it, vi } from 'vitest';
import { captureConversation } from '../src/lib/capture/capture';
import { plainTextFromBlocks } from '../src/lib/document/normalize';

describe('conversation capture', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <main>
        <article data-message-author-role="user">
          <div class="whitespace-pre-wrap">Please preserve this discussion.</div>
        </article>
        <article data-message-author-role="assistant">
          <div class="markdown">
            <h2>Capture result</h2>
            <p>The structure should remain <strong>editable</strong>.</p>
          </div>
        </article>
      </main>
    `;
    document.title = 'Capture fixture | ChatGPT';
    document.documentElement.classList.add('dark');
    history.replaceState({}, '', '/c/test-capture');
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 1800 });
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(document.documentElement, 'scrollTop', { configurable: true, writable: true, value: 420 });
    vi.stubGlobal('chrome', { runtime: { sendMessage: vi.fn() } });
  });

  it('captures ordered user and assistant turns and restores the scroll position', async () => {
    const result = await captureConversation();

    expect(result.title).toBe('Capture fixture');
    expect(result.id).toBe('test-capture');
    expect(result.theme).toBe('dark');
    expect(result.messages.map((message) => message.role)).toEqual(['user', 'assistant']);
    const userMessage = result.messages[0];
    const assistantMessage = result.messages[1];
    expect(userMessage).toBeDefined();
    expect(assistantMessage).toBeDefined();
    if (userMessage && assistantMessage) {
      expect(plainTextFromBlocks(userMessage.blocks)).toContain('Please preserve this discussion.');
      expect(plainTextFromBlocks(assistantMessage.blocks)).toContain('Capture result');
    }
    expect(document.documentElement.scrollTop).toBe(420);
    expect(result.warnings).toEqual([]);
  });
});