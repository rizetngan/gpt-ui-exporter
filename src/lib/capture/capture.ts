import type { ChatMessage, ConversationDocument, CaptureProgress } from '../document/types';
import { parseMessageContent } from './dom-parser';
import { ImageArchive } from './image-assets';
import { archiveInteractiveResources } from './interactive-assets';
import { imageNodes, withoutImages } from '../document/images';
import { plainTextFromBlocks } from '../document/normalize';

function collectInteractiveWarnings(blocks: ChatMessage['blocks']): string[] {
  const warnings: string[] = [];
  for (const block of blocks) {
    if (block.type === 'interactive') warnings.push(...(block.warnings || []));
    else if (block.type === 'quote') warnings.push(...collectInteractiveWarnings(block.children));
    else if (block.type === 'list') for (const item of block.items) warnings.push(...collectInteractiveWarnings(item));
  }
  return warnings;
}

type MessageRole = 'user' | 'assistant';
type MessageCandidate = { node: Element; role: MessageRole };

const LEGACY_MESSAGE_SELECTOR = '[data-message-author-role]';
const MODERN_ROLE_SELECTOR = '[data-conversation-role="user"], [data-conversation-role="assistant"]';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function notify(progress: CaptureProgress): void {
  try { chrome.runtime.sendMessage({ type: 'GPT_UI_PROGRESS', progress }); } catch { /* popup may be closed */ }
}

function isMessageRole(value: string | null): value is MessageRole {
  return value === 'user' || value === 'assistant';
}

/**
 * ChatGPT has used more than one conversation DOM:
 * - Legacy: [data-message-author-role]
 * - Current: h4[data-conversation-role] followed by the message body
 *
 * Keep both adapters so a ChatGPT UI rollout does not break older layouts.
 */
function getMessageNodes(): MessageCandidate[] {
  const legacy = Array.from(document.querySelectorAll(LEGACY_MESSAGE_SELECTOR))
    .flatMap((node): MessageCandidate[] => {
      const role = node.getAttribute('data-message-author-role');
      return isMessageRole(role) && !node.closest('[aria-hidden="true"]')
        ? [{ node, role }]
        : [];
    });

  if (legacy.length) return legacy;

  const modern = Array.from(document.querySelectorAll(MODERN_ROLE_SELECTOR))
    .flatMap((header): MessageCandidate[] => {
      const role = header.getAttribute('data-conversation-role');
      if (!isMessageRole(role) || header.closest('[aria-hidden="true"]')) return [];

      let content = header.nextElementSibling;
      if (role === 'assistant' && !content?.matches('[data-response-body]')) {
        content = header.parentElement?.querySelector(':scope > [data-response-body]') ?? content;
      }
      if (role === 'user' && !content?.matches('[data-chatgpt-search-unit-key], [data-user-message-bubble]')) {
        content = header.parentElement?.querySelector(':scope > [data-chatgpt-search-unit-key], :scope > [data-user-message-bubble]') ?? content;
      }

      return content && !content.closest('[aria-hidden="true"]') ? [{ node: content, role }] : [];
    });

  if (modern.length) return modern;

  // Fallback for transitional ChatGPT builds where the role heading is absent
  // but the message body attributes are already present.
  const transitional = Array.from(document.querySelectorAll('[data-user-message-bubble="true"], [data-response-body]'))
    .map((node): MessageCandidate => {
      const isUser = node.matches('[data-user-message-bubble="true"]');
      return {
        node: isUser ? node.closest('[data-chatgpt-search-unit-key]') ?? node : node,
        role: isUser ? 'user' : 'assistant',
      };
    });

  return transitional.filter(({ node }) => !node.closest('[aria-hidden="true"]'));
}

function findScroller(anchor: Element): HTMLElement {
  const explicitHost = anchor.closest('[data-mcp-app-scroll-host="true"], .thread-scroll-container');
  if (explicitHost instanceof HTMLElement && explicitHost.scrollHeight > explicitHost.clientHeight + 80) {
    return explicitHost;
  }

  let current: HTMLElement | null = anchor.parentElement as HTMLElement | null;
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

function stableId(node: Element, role: MessageRole, blocks: ChatMessage['blocks']): string {
  const messageIds = node.getAttribute('data-chatgpt-search-message-ids')
    || node.closest('[data-chatgpt-search-message-ids]')?.getAttribute('data-chatgpt-search-message-ids');
  const explicit = node.getAttribute('data-message-id')
    || node.getAttribute('data-response-body')
    || messageIds?.trim().split(/\s+/).find(Boolean)
    || node.closest('[data-testid^="conversation-turn"]')?.getAttribute('data-testid');

  if (explicit) return explicit;

  const text = plainTextFromBlocks(blocks).slice(0, 500);
  let hash = 2166136261;
  for (const char of `${role}:${text}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return `${role}-${(hash >>> 0).toString(16)}`;
}

function collectVisible(map: Map<string, ChatMessage>, archive?: ImageArchive, includeInteractive = true): void {
  for (const { node, role } of getMessageNodes()) {
    const blocks = parseMessageContent(node, includeInteractive);
    const text = plainTextFromBlocks(blocks).trim();
    if (!blocks.length || !text && !blocks.some((block) => block.type === 'svg') && !imageNodes(blocks).length) continue;

    const id = stableId(node, role, blocks);
    if (archive) {
      const elements = Array.from(node.querySelectorAll('img'));
      for (const image of imageNodes(blocks)) archive.capture(image, elements.find(img => (img.currentSrc || img.src) === image.src));
    }
    const message = { id, role, blocks };
    const captured = archive ? message : withoutImages(message);
    const previous = map.get(id);
    if (!previous || imageNodes(captured.blocks).length > imageNodes(previous.blocks).length) map.set(id, captured);
  }
}

/**
 * ChatGPT's conversation shell can appear before its virtualized message list
 * has hydrated. Wait briefly instead of treating that normal loading window as
 * an empty conversation.
 */
async function waitForMessageNodes(timeoutMs = 12000): Promise<MessageCandidate[]> {
  const started = Date.now();
  let nodes = getMessageNodes();
  while (!nodes.length && Date.now() - started < timeoutMs) {
    await sleep(250);
    nodes = getMessageNodes();
  }
  return nodes;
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
  const pageTitle = document.title.replace(/\s*[|–-]\s*ChatGPT\s*$/i, '').trim();
  const title = document.querySelector('[data-testid="conversation-title"]')?.textContent?.trim()
    || (pageTitle && !/^chatgpt$/i.test(pageTitle) ? pageTitle : '');
  return title || 'ChatGPT Conversation';
}

export async function captureConversation(includeImages = true, includeInteractive = true): Promise<ConversationDocument> {
  notify({ phase: 'waiting', found: 0, scanned: 0, detail: '等待对话内容加载' });
  const initialNodes = await waitForMessageNodes();
  const anchor = initialNodes[0]?.node;
  if (!anchor) {
    throw new Error('没有识别到当前 ChatGPT 对话。请等待聊天内容加载完成后重试；如果刚安装或更新扩展，请刷新 ChatGPT 页面。');
  }

  const warnings: string[] = [];
  notify({ phase: 'waiting', found: 0, scanned: 0, detail: '等待回复生成完成' });
  if (await waitForGeneration()) warnings.push('采集时检测到回复仍在生成，最后一条消息可能不完整。');

  const messages = new Map<string, ChatMessage>();
  const archive = includeImages ? new ImageArchive() : undefined;
  const scroller = findScroller(anchor);
  const originalTop = scroller.scrollTop;
  const originalBehavior = scroller.style.scrollBehavior;

  try {
    scroller.style.scrollBehavior = 'auto';
    scroller.scrollTop = 0;
    await sleep(260);
    collectVisible(messages, archive, includeInteractive);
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
      scroller.scrollTop = Math.min(
        maxTop,
        scroller.scrollTop + Math.max(220, Math.round(scroller.clientHeight * 0.72)),
      );
      await sleep(220);
      collectVisible(messages, archive, includeInteractive);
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

  const collected = Array.from(messages.values());
  let result = archive ? await archive.resolve(collected) : collected;
  if (includeInteractive) result = await archiveInteractiveResources(result, location.href);
  const interactiveWarnings = result.flatMap(message => collectInteractiveWarnings(message.blocks));
  warnings.push(...interactiveWarnings.filter((warning, index) => interactiveWarnings.indexOf(warning) === index));
  if (!result.length) throw new Error('已找到对话区域，但没有提取到可导出的消息内容。请刷新页面后重试。');
  if (result.length < getMessageNodes().length) warnings.push('部分消息未能完成解析，请检查预览中的消息数量。');

  const id = location.pathname.match(/\/c\/([^/?]+)/)?.[1] || crypto.randomUUID();
  const theme = document.documentElement.classList.contains('dark')
    || getComputedStyle(document.documentElement).colorScheme === 'dark' ? 'dark' : 'light';

  notify({ phase: 'complete', found: result.length, scanned: result.length, detail: '采集完成' });
  return {
    schemaVersion: 2, id, title: makeTitle(), sourceUrl: location.href,
    capturedAt: new Date().toISOString(), theme, messages: result, warnings, imagesCaptured: includeImages, interactiveCaptured: includeInteractive,
  };
}
