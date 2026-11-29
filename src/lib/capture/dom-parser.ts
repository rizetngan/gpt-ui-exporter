import type { BlockNode, InlineNode, TextInline } from '../document/types';
import { captureInteractiveFrame, captureNativeInteractiveElement, isNativeInteractiveElement } from './interactive';

const SKIP = 'button, [role="button"], script, style, nav, textarea, input, [aria-hidden="true"], .sr-only, [data-testid*="action"], [data-testid*="toolbar"]';

function textNode(text: string, marks: TextInline['marks'] = []): TextInline {
  return { type: 'text', text, ...(marks.length ? { marks } : {}) };
}

function mathSource(element: Element): string {
  const annotation = element.querySelector('annotation[encoding="application/x-tex"]');
  return annotation?.textContent?.trim()
    || element.getAttribute('data-latex')
    || element.getAttribute('alttext')
    || element.textContent?.trim()
    || '';
}

function isMath(element: Element): boolean {
  return element.matches('.katex, .katex-display, [data-testid*="math"], math');
}

function safeHttpUrl(value: string): string | undefined {
  try {
    const url = new URL(value, document.baseURI);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function safeImageUrl(value: string): string | undefined {
  try {
    const url = new URL(value, document.baseURI);
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'blob:') return url.href;
    if (url.protocol === 'data:' && /^data:image\//i.test(value)) return value;
    return undefined;
  } catch {
    return undefined;
  }
}

function parseImage(node: HTMLImageElement): Extract<InlineNode, { type: 'image' }> | undefined {
  const raw = node.currentSrc || node.getAttribute('src');
  const src = raw ? safeImageUrl(raw) : undefined;
  const width = node.naturalWidth || node.width || undefined;
  const height = node.naturalHeight || node.height || undefined;
  if (!src || (width && height && width <= 40 && height <= 40)) return undefined;
  return { type: 'image', src, alt: node.alt || '', width, height };
}

function buttonImages(node: Element): Extract<InlineNode, { type: 'image' }>[] {
  if (!node.matches('button, [role="button"]') || node.closest('[aria-hidden="true"], nav, [data-testid*="toolbar"], [data-testid*="action"]')) return [];
  return Array.from(node.querySelectorAll('img')).flatMap(img => {
    const image = parseImage(img);
    return image && (image.width || 0) >= 100 && (image.height || 0) >= 100 ? [image] : [];
  });
}

function parseInlineNode(node: Node, marks: TextInline['marks'] = []): InlineNode[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const value = node.textContent ?? '';
    return value ? [textNode(value, marks)] : [];
  }
  if (!(node instanceof Element)) return [];
  if (node.matches(SKIP)) return buttonImages(node);
  const tag = node.tagName.toLowerCase();

  if (tag === 'img') {
    const image = parseImage(node as HTMLImageElement);
    return image ? [image] : [];
  }
  if (isMath(node)) return [{ type: 'math', tex: mathSource(node) }];
  if (tag === 'a') {
    const raw = (node as HTMLAnchorElement).href || node.getAttribute('href') || '';
    const href = safeHttpUrl(raw);
    const children = Array.from(node.childNodes).flatMap((child) => parseInlineNode(child, marks));
    return href ? [{ type: 'link', href, children }] : children;
  }

  const nextMarks = [...marks];
  if (['strong', 'b'].includes(tag)) nextMarks.push('bold');
  if (['em', 'i'].includes(tag)) nextMarks.push('italic');
  if (['s', 'del', 'strike'].includes(tag)) nextMarks.push('strike');
  if (tag === 'code') nextMarks.push('code');
  return Array.from(node.childNodes).flatMap((child) => parseInlineNode(child, nextMarks));
}

export function parseInline(root: Element): InlineNode[] {
  return Array.from(root.childNodes).flatMap((node) => parseInlineNode(node));
}

function safeSvg(element: SVGElement): string {
  const clone = element.cloneNode(true) as SVGElement;
  clone.querySelectorAll('script, foreignObject, iframe').forEach((node) => node.remove());
  for (const node of [clone, ...Array.from(clone.querySelectorAll('*'))]) {
    for (const attribute of Array.from(node.attributes)) {
      if (/^on/i.test(attribute.name) || /javascript:/i.test(attribute.value)) node.removeAttribute(attribute.name);
    }
  }
  return new XMLSerializer().serializeToString(clone);
}

function languageFrom(element: Element): string | undefined {
  const code = element.querySelector('code') ?? element;
  const value = code.getAttribute('data-language')
    || Array.from(code.classList).find((name) => name.startsWith('language-'))?.slice(9)
    || Array.from(code.classList).find((name) => name.startsWith('lang-'))?.slice(5);
  return value || undefined;
}

function isControlledPanel(element: Element): boolean {
  const parent = element.parentElement;
  if (!parent) return false;
  if (element.matches('[role="tabpanel"]') && parent.querySelector('[role="tablist"]')) return true;
  if (!element.id) return false;
  return Array.from(parent.querySelectorAll('[aria-expanded][aria-controls]'))
    .some(trigger => trigger.getAttribute('aria-controls') === element.id);
}

function parseBlockNode(node: Node, includeInteractive: boolean): BlockNode[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const value = (node.textContent ?? '').trim();
    return value ? [{ type: 'paragraph', children: [textNode(value)] }] : [];
  }
  if (!(node instanceof Element)) return [];
  if (includeInteractive && isControlledPanel(node)) return [];

  if (includeInteractive && node instanceof HTMLIFrameElement && !node.closest('[aria-hidden="true"], nav, .sr-only, [data-testid*="toolbar"], [data-testid*="action"]')) {
    return [captureInteractiveFrame(node)];
  }
  if (includeInteractive && isNativeInteractiveElement(node)) {
    return [captureNativeInteractiveElement(node)];
  }
  if (node.matches(SKIP)) return buttonImages(node);
  const tag = node.tagName.toLowerCase();

  if (tag === 'hr') return [{ type: 'rule' }];
  if (tag === 'pre') {
    return [{ type: 'code', language: languageFrom(node), code: node.querySelector('code')?.textContent ?? node.textContent ?? '' }];
  }
  if (isMath(node)) return [{ type: 'math', tex: mathSource(node), display: true }];
  if (tag === 'svg') return [{ type: 'svg', markup: safeSvg(node as SVGElement) }];
  if (tag === 'img') {
    const image = parseImage(node as HTMLImageElement);
    return image ? [image] : [];
  }
  if (/^h[1-6]$/.test(tag)) {
    return [{ type: 'heading', level: Number(tag[1]) as 1 | 2 | 3 | 4 | 5 | 6, children: parseInline(node) }];
  }
  if (tag === 'blockquote') return [{ type: 'quote', children: parseBlocks(node, includeInteractive) }];
  if (tag === 'ul' || tag === 'ol') {
    const items = Array.from(node.children).filter((child) => child.tagName.toLowerCase() === 'li')
      .map((item) => parseBlocks(item, includeInteractive));
    return [{ type: 'list', ordered: tag === 'ol', items }];
  }
  if (tag === 'table') {
    const rows = Array.from(node.querySelectorAll('tr')).map((row) =>
      Array.from(row.children).filter((cell) => ['TD', 'TH'].includes(cell.tagName))
        .map((cell) => parseInline(cell))
    );
    return rows.length ? [{ type: 'table', rows }] : [];
  }
  if (tag === 'figure') return parseBlocks(node, includeInteractive);

  const hasBlockChildren = Array.from(node.children).some((child) =>
    /^(P|DIV|SECTION|ARTICLE|H[1-6]|UL|OL|PRE|BLOCKQUOTE|TABLE|HR|FIGURE|SVG|IFRAME|DETAILS|FORM|FIELDSET)$/.test(child.tagName)
    || child.matches('.katex-display, [data-testid*="math"]')
  ) || (includeInteractive && Boolean(node.querySelector('iframe, details, form, fieldset, [data-interactive="true"], [data-testid*="interactive"], [data-testid*="artifact"], [role="tablist"], [aria-expanded][aria-controls], input:not([type="hidden"]), select, textarea')));
  if (hasBlockChildren) return parseBlocks(node, includeInteractive);
  const children = parseInline(node);
  return children.length ? [{ type: 'paragraph', children }] : [];
}

export function parseBlocks(root: Element, includeInteractive = true): BlockNode[] {
  return Array.from(root.childNodes).flatMap((node) => parseBlockNode(node, includeInteractive));
}

export function parseMessageContent(message: Element, includeInteractive = true): BlockNode[] {
  const content = message.querySelector(
    '[data-markdown-text-style="assistant-message"], [data-markdown-text-tone="user-message"]',
  ) ?? message.querySelector(
    '.markdown, [data-testid="message-content"], [class*="message-content"], .whitespace-pre-wrap',
  ) ?? message;
  if (content === message) return parseBlocks(content, includeInteractive);

  // Keep generated interactive embeds and image cards that are siblings of Markdown, in DOM order.
  function walk(root: Element): BlockNode[] {
    return Array.from(root.children).flatMap((node): BlockNode[] => {
      if (node === content || node.matches('[data-markdown-text-style="assistant-message"], [data-markdown-text-tone="user-message"]')) {
        return parseBlocks(node, includeInteractive);
      }
      if (node.contains(content)) return walk(node);
      if (includeInteractive && node instanceof HTMLIFrameElement && !node.closest('[aria-hidden="true"], nav, .sr-only, [data-testid*="toolbar"], [data-testid*="action"]')) return [captureInteractiveFrame(node)];
      if (includeInteractive && isNativeInteractiveElement(node)) return [captureNativeInteractiveElement(node)];
      if (node.matches(SKIP)) return buttonImages(node);
      if (node.matches('img')) { const image = parseImage(node as HTMLImageElement); return image ? [image] : []; }
      return walk(node);
    });
  }
  return walk(message);
}
