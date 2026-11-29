import type { BlockNode, ConversationDocument, InlineNode } from '../document/types';
import { createSandboxHtml } from '../document/interactive.ts';

const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char] ?? char));

function safeUrl(value: string, allowImageData = false): string {
  try {
    const url = new URL(value, 'https://chatgpt.com');
    const allowed = ['http:', 'https:'].includes(url.protocol)
      || allowImageData && url.protocol === 'data:' && /^data:image\//i.test(value);
    return allowed ? esc(value) : '#';
  } catch { return '#'; }
}

function renderInline(nodes: InlineNode[], math: (tex: string, display: boolean) => string): string {
  return nodes.map((node) => {
    if (node.type === 'text') {
      let text = esc(node.text);
      for (const mark of node.marks ?? []) {
        const tags: Record<string, [string, string]> = {
          bold: ['<strong>', '</strong>'], italic: ['<em>', '</em>'],
          strike: ['<s>', '</s>'], code: ['<code class="inline-code">', '</code>'],
        };
        const pair = tags[mark];
        if (pair) text = pair[0] + text + pair[1];
      }
      return text;
    }
    if (node.type === 'math') return math(node.tex, false);
    if (node.type === 'image') return node.src ? `<img class="inline-image" src="${safeUrl(node.src, true)}" alt="${esc(node.alt)}">` : esc(node.alt ? `[Image unavailable: ${node.alt}]` : '[Image unavailable]');
    return `<a href="${safeUrl(node.href)}" target="_blank" rel="noopener noreferrer">${renderInline(node.children, math)}</a>`;
  }).join('');
}

function renderBlock(block: BlockNode, math: (tex: string, display: boolean) => string): string {
  switch (block.type) {
    case 'paragraph': return `<p>${renderInline(block.children, math)}</p>`;
    case 'heading': return `<h${block.level}>${renderInline(block.children, math)}</h${block.level}>`;
    case 'code': return '<pre class="code-block"><div class="code-language">' + esc(block.language || 'code') + '<button class="code-copy" type="button" onclick="navigator.clipboard?.writeText(this.parentElement.nextElementSibling.textContent)">&#22797;&#21046;</button></div><code>' + esc(block.code) + '</code></pre>';
    case 'quote': return `<blockquote>${renderBlocks(block.children, math)}</blockquote>`;
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul';
      return `<${tag}>${block.items.map((item) => `<li>${renderBlocks(item, math)}</li>`).join('')}</${tag}>`;
    }
    case 'table': return `<div class="table-wrap"><table><tbody>${block.rows.map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell, math)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    case 'image': return block.src ? `<figure><img src="${safeUrl(block.src, true)}" alt="${esc(block.alt)}"><figcaption>${esc(block.alt)}</figcaption></figure>` : `<p>${esc(block.alt ? `[Image unavailable: ${block.alt}]` : '[Image unavailable]')}</p>`;
    case 'math': return math(block.tex, block.display);
    case 'svg': return `<div class="diagram">${block.markup}</div>`;
    case 'interactive': {
      const live = esc(createSandboxHtml(block));
      const snapshot = esc(createSandboxHtml({ ...block, mode: 'snapshot', html: block.snapshotHtml }));
      const height = Math.min(960, Math.max(300, block.height || 480));
      return '<section class="interactive-archive"><div class="interactive-heading"><span>INTERACTIVE</span><strong>' + esc(block.title) + '</strong></div><iframe class="interactive-live" data-archive-frame="live" title="' + esc(block.title) + '" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy" style="height:' + height + 'px" srcdoc="' + live + '"></iframe><iframe class="interactive-print" title="' + esc(block.title) + '" sandbox="" referrerpolicy="no-referrer" style="height:' + height + 'px" srcdoc="' + snapshot + '"></iframe></section>';
    }
    case 'rule': return '<hr>';
  }
}

function renderBlocks(blocks: BlockNode[], math: (tex: string, display: boolean) => string): string {
  return blocks.map((block) => renderBlock(block, math)).join('');
}

const STYLES = `
:root{color-scheme:light dark;--page:#f7f7f8;--surface:#fff;--ink:#242424;--muted:#777;--line:#e7e7e7;--user:#f0f0f0;--code:#171717;--code-ink:#ededed}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font:15px/1.72 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
body.dark{--page:#212121;--surface:#2a2a2a;--ink:#ececec;--muted:#a0a0a0;--line:#414141;--user:#303030;--code:#151515;--code-ink:#ededed}
.document{max-width:880px;margin:0 auto;padding:52px 32px 80px}.document-header{padding-bottom:28px;border-bottom:1px solid var(--line);margin-bottom:36px}
.document-title{font-size:25px;line-height:1.3;font-weight:650;letter-spacing:-.035em;margin:0 0 10px}.document-meta{font-size:12px;color:var(--muted)}
.message{margin:0 0 34px;display:flex;flex-direction:column;gap:9px}.message-role{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:650}
.message.user{align-items:flex-end}.message.user .message-body{background:var(--user);border-radius:22px;padding:13px 18px;max-width:82%;width:fit-content}
.message.assistant .message-body{width:100%}.message-body>*:first-child{margin-top:0}.message-body>*:last-child{margin-bottom:0}
h1,h2,h3,h4,h5,h6{line-height:1.3;letter-spacing:-.025em;margin:1.55em 0 .55em}h1{font-size:1.7em}h2{font-size:1.45em}h3{font-size:1.2em}p{margin:.65em 0}
a{color:#3979c3;text-decoration:underline;text-underline-offset:2px}ul,ol{padding-left:1.5em;margin:.7em 0}li{padding-left:.2em;margin:.22em 0}blockquote{margin:1em 0;padding:.2em 0 .2em 1em;border-left:3px solid #aaa;color:var(--muted)}
.code-block{position:relative;background:var(--code);color:var(--code-ink);border-radius:12px;padding:42px 18px 18px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.65 "SFMono-Regular",Consolas,monospace;margin:1em 0}
.code-language{position:absolute;top:12px;left:16px;right:16px;display:flex;align-items:center;justify-content:space-between;color:#aaa;font:11px/1.2 Inter,sans-serif;text-transform:uppercase;letter-spacing:.06em}.code-copy{border:1px solid #555;background:transparent;color:#ddd;border-radius:5px;padding:3px 8px;font:11px Inter,sans-serif;cursor:pointer}.code-copy:hover{background:#333}
.inline-code{background:color-mix(in srgb,var(--ink) 8%,transparent);padding:.12em .36em;border-radius:5px;font:.9em "SFMono-Regular",Consolas,monospace}
.table-wrap{overflow-x:auto;margin:1em 0}table{border-collapse:collapse;width:100%;font-size:.94em}td{border:1px solid var(--line);padding:9px 12px;vertical-align:top}tr:first-child td{font-weight:600;background:color-mix(in srgb,var(--ink) 4%,transparent)}
img{max-width:100%;height:auto;border-radius:9px}figure{margin:1em 0}figcaption{font-size:12px;color:var(--muted);margin-top:5px}.inline-image{max-width:min(100%,520px);vertical-align:middle}
.math-block{padding:12px 16px;margin:1em 0;background:color-mix(in srgb,var(--ink) 4%,transparent);border-radius:9px;white-space:pre-wrap;font-family:Georgia,serif}
.math-inline{font-family:Georgia,serif}.diagram{overflow:auto;margin:1em 0}.diagram svg{max-width:100%;height:auto}hr{border:0;border-top:1px solid var(--line);margin:1.6em 0}
math{font-size:1.08em}.math-block math{display:block;text-align:center}
.interactive-archive{margin:1.35em 0;border:1px solid var(--line);border-radius:13px;overflow:hidden;background:var(--surface)}
.interactive-heading{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line);font-size:11px}
.interactive-heading span{font-size:9px;letter-spacing:.12em;color:var(--muted);font-weight:700}.interactive-heading strong{font-weight:650}
.archive-warnings{margin:0 0 24px;padding:10px 14px;border:1px solid #e5c98d;background:#fff8e8;color:#6f5622;border-radius:9px;font-size:12px}.archive-warnings p{margin:0 0 4px}.archive-warnings p:last-child{margin-bottom:0}
.interactive-live,.interactive-print{display:block;width:100%;min-height:280px;border:0;background:#fff}.interactive-print{display:none}
@media(max-width:640px){.document{padding:28px 18px 48px}.message.user .message-body{max-width:94%}}
@media print{.interactive-live{display:none!important}.interactive-print{display:block!important}.interactive-archive{break-inside:avoid-page}.code-copy{display:none!important}body{background:#fff!important;color:#222!important}.document{max-width:none;padding:0}.message.user .message-body{background:#f1f1f1!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}.code-block{break-inside:avoid;print-color-adjust:exact;-webkit-print-color-adjust:exact}a{color:inherit}}
`;

export async function renderStandaloneHtml(document: ConversationDocument): Promise<string> {
  const { default: katex } = await import('katex');
  const math = (tex: string, display: boolean) => katex.renderToString(tex, {
    output: 'mathml', throwOnError: false, displayMode: display, strict: 'ignore',
  });
  const warnings = document.warnings.length ? '<aside class=archive-warnings>' + document.warnings.map(warning => '<p>' + esc(warning) + '</p>').join('') + '</aside>' : '';
  const body = document.messages.map((message) => `
    <article class="message ${message.role}">
      <div class="message-role">${message.role === 'user' ? 'You' : 'ChatGPT'}</div>
      <div class="message-body">${renderBlocks(message.blocks, math)}</div>
    </article>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(document.title)}</title><style>${STYLES}</style></head>
  <body class="${document.theme}"><main class="document"><header class="document-header"><h1 class="document-title">${esc(document.title)}</h1><div class="document-meta">ChatGPT conversation · ${new Date(document.capturedAt).toLocaleString()}</div></header>${warnings}${body}</main><script>window.addEventListener("message",event=>{if(event.data?.type!=="GPT_UI_ARCHIVE_RESIZE")return;for(const frame of document.querySelectorAll("iframe[data-archive-frame=live]")){if(frame.contentWindow!==event.source)continue;const height=Number(event.data.height);if(Number.isFinite(height))frame.style.height=Math.max(260,Math.min(1600,height))+"px";}});</script></body></html>`;
}
