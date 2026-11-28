import type { ChatMessage, ConversationDocument, CaptureProgress } from '../document/types';
import { parseMessageContent } from './dom-parser';
import { plainTextFromBlocks } from '../document/normalize';

const MESSAGE_SELECTOR = '[data-message-author-role]';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function notify(progress: CaptureProgress): void {
  try { chrome.runtime.sendMessage({ type: 'GPT_UI_PROGRESS', progress }); } catch { /* popup may be closed */ }
}

function getMessageNodes(): Element[] {
  const nodes = Array.from(document.querySelectorAll(MESSAGE_SELECTOR));
  return nodes.filter((node) => {
    const role = node.getAttribute('data-message-author-role');
    return (role === 'user' || role === 'assistant') && !node.closest('[aria-hidden="true"]');
  });
}

function findScroller(anchor: Element): HTMLElement {
  let current: HTMLElement | null = anchor.parentElement;
  let best: HTMLElement | null = null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = getComputedStyle(current);
    if (current.scrollHeight > current.clientHeight + 80 && /(auto|scroll|overlay)/.test(style.overflowY)) {
      best = current;
    }
    current = current.parentElement;
  }
  return best ?? (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

function stableId(node: Element, role: string, blocks: ChatMessage['blocks']): string {
  const turn = node.closest('[data-testid^="conversation-turn"]');
  const explicit = node.getAttribute('data-message-id')
    || turn?.getAttribute('data-testid')
    || turn?.getAttribute('data-message-id');
  if (explicit) return explicit;
  const text = plainTextFromBlocks(blocks).slice(0, 500);
  let hash = 2166136261;
  for (const char of `${role}:${text}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return `${role}-${(hash >>> 0).toString(16)}`;
}

function collectVisible(map: Map<string, ChatMessage>): void {
  for (const node of getMessageNodes()) {
    const role = node.getAttribute('data-message-author-role');
    if (role !== 'user' && role !== 'assistant') continue;
    const blocks = parseMessageContent(node);
    const text = plainTextFromBlocks(blocks).trim();
    if (!blocks.length || !text && !blocks.some((block) => block.type === 'image' || block.type === 'svg')) continue;
    const id = stableId(node, role, blocks);
    if (!map.has(id)) map.set(id, { id, role, blocks });
  }
}

function isStreaming(): boolean {
  return Boolean(document.querySelector('[data-testid="stop-button"], button[aria-label*="Stop generating"], button[aria-label*="Stop streaming"]'));
}

async function waitForGeneration(): Promise<boolean> {
  const started = Date.now();
  while (isStreaming() && Date.now() - started < 20000) await sleep(350);
  return isStreaming();
}

function makeTitle(): string {
  const title = document.querySelector('[data-testid="conversation-title"]')?.textContent?.trim()
    || document.querySelector('main h1')?.textContent?.trim()
    || document.title.replace(/\s*[|–-]\s*ChatGPT\s*$/i, '').trim();
  return title || 'ChatGPT Conversation';
}

export async function captureConversation(): Promise<ConversationDocument> {
  const initialNodes = getMessageNodes();
  const anchor = initialNodes[0];
  if (!anchor) throw new Error('没有检测到当前对话。请先打开一条 ChatGPT 聊天记录。');

  const warnings: string[] = [];
  notify({ phase: 'waiting', found: 0, scanned: 0, detail: '等待回复生成完成' });
  if (await waitForGeneration()) warnings.push('采集时检测到回复仍在生成，最后一条消息可能不完整。');

  const messages = new Map<string, ChatMessage>();
  const scroller = findScroller(anchor);
  const originalTop = scroller.scrollTop;
  const originalBehavior = scroller.style.scrollBehavior;

  try {
    scroller.style.scrollBehavior = 'auto';
    scroller.scrollTop = 0;
    await sleep(260);
    collectVisible(messages);
    notify({ phase: 'scanning', found: messages.size, scanned: 1, detail: '正在读取完整对话' });

    let lastTop = -1;
    let stableBottom = 0;
    let scanned = 1;
    const maxScans = 420;

    while (scanned < maxScans) {
      const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      if (scroller.scrollTop >= maxTop - 4) {
        stableBottom += 1;
        if (stableBottom >= 3) break;
      } else {
        stableBottom = 0;
      }
      if (scroller.scrollTop === lastTop && stableBottom >= 1) break;
      lastTop = scroller.scrollTop;
      scroller.scrollTop = Math.min(maxTop, scroller.scrollTop + Math.max(220, Math.round(scroller.clientHeight * 0.72)));
      await sleep(180);
      collectVisible(messages);
      scanned += 1;
      if (scanned % 4 === 0) {
        notify({ phase: 'scanning', found: messages.size, scanned, detail: `已读取 ${messages.size} 条消息` });
      }
    }

    if (scanned >= maxScans) warnings.push('对话长度超过本次自动扫描上限，导出可能不完整。');
  } finally {
    scroller.scrollTop = originalTop;
    scroller.style.scrollBehavior = originalBehavior;
  }

  const result = Array.from(messages.values());
  if (!result.length) throw new Error('页面中没有提取到可导出的消息内容。');
  if (result.length < getMessageNodes().length) warnings.push('部分消息未能完成解析，请检查预览中的消息数量。');

  const id = location.pathname.match(/\/c\/([^/?]+)/)?.[1] || crypto.randomUUID();
  const theme = document.documentElement.classList.contains('dark')
    || getComputedStyle(document.documentElement).colorScheme === 'dark' ? 'dark' : 'light';

  notify({ phase: 'complete', found: result.length, scanned: result.length, detail: '采集完成' });
  return {
    schemaVersion: 1, id, title: makeTitle(), sourceUrl: location.href,
    capturedAt: new Date().toISOString(), theme, messages: result, warnings,
  };
}