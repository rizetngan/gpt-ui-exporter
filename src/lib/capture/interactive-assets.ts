import type { BlockNode, ChatMessage, InteractiveBlock } from '../document/types';

const MAX_RESOURCE = 4 * 1024 * 1024;
const MAX_TOTAL = 16 * 1024 * 1024;
const TRUSTED_HOSTS = ['chatgpt.com', 'chat.openai.com'];

function trustedResource(url: URL): boolean {
  return TRUSTED_HOSTS.includes(url.hostname)
    || /(^|\.)oaiusercontent\.com$/i.test(url.hostname)
    || /(^|\.)oaistatic\.com$/i.test(url.hostname);
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function readResource(rawUrl: string, baseUrl: string, total: { value: number }): Promise<Blob | undefined> {
  let url: URL;
  try { url = new URL(rawUrl, baseUrl); } catch { return undefined; }
  if (url.protocol !== 'blob:' && url.protocol !== 'data:' && (url.protocol !== 'https:' || !trustedResource(url))) return undefined;
  try {
    const response = await fetch(url.href, {
      credentials: trustedResource(url) ? 'include' : 'omit',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return undefined;
    const declared = Number(response.headers.get('content-length') || 0);
    if (declared > MAX_RESOURCE || total.value + declared > MAX_TOTAL) return undefined;
    const blob = await response.blob();
    if (!blob.size || blob.size > MAX_RESOURCE || total.value + blob.size > MAX_TOTAL) return undefined;
    total.value += blob.size;
    return blob;
  } catch {
    return undefined;
  }
}

async function inlineCssResources(css: string, baseUrl: string, total: { value: number }): Promise<string> {
  let output = css.replace(/@import\s+(?:url\()?['"]?https?:[^'")\s]+['"]?\)?[^;]*;/gi, '');
  const matches = Array.from(output.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi));
  for (const match of matches) {
    const raw = (match[2] || '').trim();
    if (!raw || /^(data:|#)/i.test(raw)) continue;
    const blob = await readResource(raw, baseUrl, total);
    const replacement = blob ? 'url("' + await toDataUrl(blob) + '")' : 'url("data:,")';
    output = output.replace(match[0], replacement);
  }
  return output;
}

async function archiveHtml(html: string, baseUrl: string, total: { value: number }): Promise<{ html: string; warnings: string[] }> {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const warnings: string[] = [];
  for (const style of Array.from(doc.querySelectorAll('style'))) style.textContent = await inlineCssResources(style.textContent || '', baseUrl, total);
  for (const element of Array.from(doc.querySelectorAll('[style]'))) element.setAttribute('style', await inlineCssResources(element.getAttribute('style') || '', baseUrl, total));

  for (const script of Array.from(doc.querySelectorAll('script[src]'))) {
    const src = script.getAttribute('src') || '';
    const blob = await readResource(src, baseUrl, total);
    if (!blob) {
      script.remove();
      warnings.push('部分外部脚本无法离线打包，相关交互可能不可用。');
      continue;
    }
    const source = await blob.text();
    if (/^\s*(?:<!doctype html|<html\b)/i.test(source)) { script.remove(); warnings.push('外部脚本返回了 HTML 页面，未能打包。'); continue; }
    const replacement = doc.createElement('script');
    for (const attribute of Array.from(script.attributes)) {
      if (attribute.name !== 'src' && attribute.name !== 'async' && attribute.name !== 'defer') {
        replacement.setAttribute(attribute.name, attribute.value);
      }
    }
    replacement.textContent = source;
    script.replaceWith(replacement);
  }

  for (const link of Array.from(doc.querySelectorAll('link[rel~="stylesheet"][href]'))) {
    const href = link.getAttribute('href') || '';
    if (/^data:/i.test(href)) continue;
    const blob = await readResource(href, baseUrl, total);
    if (!blob) {
      link.remove();
      warnings.push('部分外部样式无法离线打包，组件外观可能略有差异。');
      continue;
    }
    const style = doc.createElement('style');
    style.media = link.getAttribute('media') || 'all';
    const css = await blob.text();
    if (/^\s*(?:<!doctype html|<html\b)/i.test(css)) { link.remove(); warnings.push('外部样式返回了 HTML 页面，未能打包。'); continue; }
    style.textContent = await inlineCssResources(css, baseUrl, total);
    link.replaceWith(style);
  }

  for (const image of Array.from(doc.querySelectorAll('img[src], source[src]'))) {
    const src = image.getAttribute('src') || '';
    if (!src || /^(data|blob):/i.test(src) && src.startsWith('data:')) continue;
    const blob = await readResource(src, baseUrl, total);
    if (!blob || !blob.type.startsWith('image/')) {
      if (image instanceof HTMLImageElement) {
        const alt = image.alt || '';
        const replacement = doc.createElement('span');
        replacement.textContent = alt ? '[Image: ' + alt + ']' : '[Image unavailable]';
        image.replaceWith(replacement);
      } else {
        image.removeAttribute('src');
      }
      continue;
    }
    image.setAttribute('src', await toDataUrl(blob));
  }

  return {
    html: '<!doctype html>\n' + doc.documentElement.outerHTML,
    warnings: [...new Set(warnings)],
  };
}

async function archiveBlocks(blocks: BlockNode[], baseUrl: string, total: { value: number }): Promise<BlockNode[]> {
  const output: BlockNode[] = [];
  for (const block of blocks) {
    if (block.type === 'interactive') {
      const resourceBase = block.baseUrl || baseUrl;
      const source = await archiveHtml(block.html, resourceBase, total);
      const snapshot = await archiveHtml(block.snapshotHtml, resourceBase, total);
      const warnings = [...new Set([...(block.warnings || []), ...source.warnings, ...snapshot.warnings])];
      output.push({ ...block, html: source.html, snapshotHtml: snapshot.html, ...(warnings.length ? { warnings } : {}) });
    } else if (block.type === 'quote') {
      output.push({ ...block, children: await archiveBlocks(block.children, baseUrl, total) });
    } else if (block.type === 'list') {
      const items: BlockNode[][] = [];
      for (const item of block.items) items.push(await archiveBlocks(item, baseUrl, total));
      output.push({ ...block, items });
    } else {
      output.push(block);
    }
  }
  return output;
}

export async function archiveInteractiveResources(messages: ChatMessage[], baseUrl: string): Promise<ChatMessage[]> {
  const total = { value: 0 };
  const output: ChatMessage[] = [];
  for (const message of messages) {
    output.push({ ...message, blocks: await archiveBlocks(message.blocks, baseUrl, total) });
  }
  return output;
}
