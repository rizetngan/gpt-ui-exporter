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
            <h1>Message content heading</h1>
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

  it('captures ordered user and assistant turns from the legacy DOM and restores scroll', async () => {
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

  it('captures the current virtualized ChatGPT DOM using conversation-role headers', async () => {
    document.body.innerHTML = `
      <main>
        <div data-mcp-app-scroll-host="true" class="thread-scroll-container" style="overflow-y:auto;height:600px">
          <div data-rail-chat-transcript="true">
            <div data-virtualized-turn="">
              <div data-turn-key="turn-1">
                <div class="BQZwFn7g">
                  <h4 data-conversation-role="user">You</h4>
                  <div data-chatgpt-search-unit-key="turn-1:0:user" data-chatgpt-search-message-ids="user-message-1">
                    <div data-user-message-bubble="true">
                      <div data-markdown-text-tone="user-message">
                        <p>Please preserve this <strong>current</strong> discussion.</p>
                      </div>
                    </div>
                  </div>
                  <div data-chatgpt-search-unit-key="turn-1:1:assistant" data-chatgpt-search-message-ids="assistant-message-1">
                    <h4 data-conversation-role="assistant">ChatGPT</h4>
                    <div data-response-body="assistant-message-1">
                      <div data-markdown-text-style="assistant-message">
                        <h1>Message body heading</h1>
                        <h2>Current layout detected</h2>
                        <p>The new adapter must preserve <strong>rich text</strong>.</p>
                        <ul><li>Virtualized turns</li><li>Role headers</li></ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    `;
    document.title = 'Modern capture fixture | ChatGPT';
    history.replaceState({}, '', '/g/g-p-test/c/test-modern-capture');

    const scroller = document.querySelector<HTMLElement>('[data-mcp-app-scroll-host="true"]');
    expect(scroller).not.toBeNull();
    if (!scroller) return;
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 1800 });
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 600 });
    Object.defineProperty(scroller, 'scrollTop', { configurable: true, writable: true, value: 420 });

    const result = await captureConversation();

    expect(result.id).toBe('test-modern-capture');
    expect(result.title).toBe('Modern capture fixture');
    expect(result.messages.map((message) => message.role)).toEqual(['user', 'assistant']);
    expect(result.messages.map((message) => message.id)).toEqual(['user-message-1', 'assistant-message-1']);
    const userMessage = result.messages[0];
    const assistantMessage = result.messages[1];
    expect(userMessage).toBeDefined();
    expect(assistantMessage).toBeDefined();
    if (userMessage && assistantMessage) {
      expect(plainTextFromBlocks(userMessage.blocks)).toContain('current discussion');
      expect(plainTextFromBlocks(assistantMessage.blocks)).toContain('Current layout detected');
      expect(plainTextFromBlocks(assistantMessage.blocks)).toContain('Virtualized turns');
      expect(plainTextFromBlocks(assistantMessage.blocks)).toContain('rich text');
    }
    expect(scroller.scrollTop).toBe(420);
    expect(result.warnings).toEqual([]);
  });

  it('waits for ChatGPT to hydrate its message list before capturing', async () => {
    document.body.innerHTML = '<main></main>';
    document.title = 'Hydration fixture | ChatGPT';
    history.replaceState({}, '', '/c/test-hydration');

    const main = document.querySelector('main');
    expect(main).not.toBeNull();
    if (!main) return;

    window.setTimeout(() => {
      main.innerHTML = `
        <div data-mcp-app-scroll-host="true" style="overflow-y:auto;height:600px">
          <div data-rail-chat-transcript="true">
            <div data-virtualized-turn="">
              <div class="BQZwFn7g">
                <h4 data-conversation-role="user">You</h4>
                <div data-chatgpt-search-unit-key="late-user" data-chatgpt-search-message-ids="late-user">
                  <div data-user-message-bubble="true">
                    <div data-markdown-text-tone="user-message"><p>Hydrated user message</p></div>
                  </div>
                </div>
                <div data-chatgpt-search-unit-key="late-assistant">
                  <h4 data-conversation-role="assistant">ChatGPT</h4>
                  <div data-response-body="late-assistant">
                    <div data-markdown-text-style="assistant-message"><p>Hydrated assistant response</p></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }, 300);

    const result = await captureConversation();

    expect(result.messages).toHaveLength(2);
    const userMessage = result.messages[0];
    const assistantMessage = result.messages[1];
    expect(userMessage).toBeDefined();
    expect(assistantMessage).toBeDefined();
    if (userMessage && assistantMessage) {
      expect(plainTextFromBlocks(userMessage.blocks)).toContain('Hydrated user message');
      expect(plainTextFromBlocks(assistantMessage.blocks)).toContain('Hydrated assistant response');
    }
  });
});
