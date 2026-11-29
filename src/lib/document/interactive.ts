import DOMPurify from 'dompurify';
import type { InteractiveBlock } from './types';

const SANDBOX_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline' data: blob:",
  "img-src data: blob:",
  "font-src data: blob:",
  "media-src data: blob:",
  "connect-src 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "worker-src 'none'",
  "navigate-to 'none'",
].join('; ');

const NATIVE_RUNTIME = [
  '(() => {',
  "  document.addEventListener('click', (event) => {",
  "    const tab = event.target instanceof Element ? event.target.closest('[role=tab][aria-controls]') : null;",
  '    if (tab) {',
  "      const list = tab.closest('[role=tablist]');",
  "      const tabs = list ? Array.from(list.querySelectorAll('[role=tab][aria-controls]')) : [tab];",
  '      for (const item of tabs) {',
  "        const selected = item === tab;",
  "        item.setAttribute('aria-selected', String(selected));",
  "        item.setAttribute('tabindex', selected ? '0' : '-1');",
  "        const panel = document.getElementById(item.getAttribute('aria-controls') || '');",
  '        if (panel) {',
  '          panel.hidden = !selected;',
  "          panel.setAttribute('aria-hidden', String(!selected));",
  "          if (selected) panel.style.removeProperty('display');",
  '        }',
  '      }',
  '      return;',
  '    }',
  "    const trigger = event.target instanceof Element ? event.target.closest('[aria-expanded][aria-controls]') : null;",
  '    if (trigger) {',
  "      const expanded = trigger.getAttribute('aria-expanded') !== 'true';",
  "      trigger.setAttribute('aria-expanded', String(expanded));",
  "      const panel = document.getElementById(trigger.getAttribute('aria-controls') || '');",
  '      if (panel) {',
  '        panel.hidden = !expanded;',
  "        panel.setAttribute('aria-hidden', String(!expanded));",
  "        if (expanded) panel.style.removeProperty('display');",
  '      }',
  '    }',
  '  });',
  "  document.addEventListener('input', (event) => {",
  '    const control = event.target;',
  "    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;",
  '    if (!control.id) return;',
  "    for (const output of document.querySelectorAll('output[for]')) {",
  '      if (output.htmlFor === control.id) output.value = control.value;',
  '    }',
  '  });',
  '})();',
].join('\n');

const RESIZE_RUNTIME = [
  '(() => {',
  '  let previous = 0;',
  '  const report = () => {',
  '    const height = Math.ceil(Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0));',
  '    if (height > 0 && Math.abs(height - previous) > 2) {',
  '      previous = height;',
  "      parent.postMessage({ type: 'GPT_UI_ARCHIVE_RESIZE', height }, '*');",
  '    }',
  '  };',
  "  window.addEventListener('load', report);",
  "  window.addEventListener('resize', report);",
  '  if (typeof ResizeObserver !== "undefined") {',
  '    new ResizeObserver(report).observe(document.documentElement);',
  '  }',
  '  requestAnimationFrame(report);',
  '  setTimeout(report, 250);',
  '  setTimeout(report, 1000);',
  '})();',
].join('\n');

export function sanitizeSnapshotHtml(html: string): string {
  return String(DOMPurify.sanitize(html, {
    ADD_ATTR: ['aria-controls', 'aria-expanded', 'aria-selected', 'role', 'tabindex', 'open', 'data-state', 'data-testid'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'base', 'meta'],
    FORBID_ATTR: ['srcdoc'],
    ALLOW_DATA_ATTR: true,
  }));
}

export function createSandboxHtml(block: InteractiveBlock): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(block.html || block.snapshotHtml || '', 'text/html');

  doc.querySelectorAll('base, iframe, object, embed, portal').forEach((node) => node.remove());
  doc.querySelectorAll('meta[http-equiv]').forEach((node) => {
    const value = node.getAttribute('http-equiv')?.toLowerCase();
    if (value === 'refresh' || value === 'content-security-policy') node.remove();
  });
  doc.querySelectorAll('script[src]').forEach((node) => {
    const src = node.getAttribute('src') || '';
    node.remove();
  });
  doc.querySelectorAll('link[rel~="stylesheet"], link[rel="preload"], link[rel="modulepreload"]').forEach((node) => {
    const href = node.getAttribute('href') || '';
    if (!/^data:/i.test(href)) node.remove();
  });

  for (const element of [doc.documentElement, ...Array.from(doc.querySelectorAll('*'))]) {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      if (name.startsWith('on') || name === 'srcdoc') {
        element.removeAttribute(attribute.name);
        continue;
      }
      if (['href', 'src', 'xlink:href', 'action', 'formaction', 'poster'].includes(name)
        && /^(javascript|vbscript):/i.test(value)) {
        element.removeAttribute(attribute.name);
      }
      if (name === 'target' && value.toLowerCase() === '_blank') element.removeAttribute(attribute.name);
    }
  }

  let head = doc.head;
  if (!head) {
    head = doc.createElement('head');
    doc.documentElement.insertBefore(head, doc.body);
  }
  const csp = doc.createElement('meta');
  csp.httpEquiv = 'Content-Security-Policy';
  csp.content = SANDBOX_CSP;
  head.insertBefore(csp, head.firstChild);

  if (block.mode === 'native') {
    const nativeScript = doc.createElement('script');
    nativeScript.textContent = NATIVE_RUNTIME;
    doc.body.appendChild(nativeScript);
  }
  const resizeScript = doc.createElement('script');
  resizeScript.textContent = RESIZE_RUNTIME;
  doc.body.appendChild(resizeScript);

  return '<!doctype html>\n' + doc.documentElement.outerHTML;
}

export function stripImagesFromHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('img, picture, video[poster]').forEach((node) => {
    const alt = node instanceof HTMLImageElement ? node.alt : '';
    const replacement = doc.createElement('span');
    replacement.textContent = alt ? '[Image: ' + alt + ']' : '[Image omitted]';
    node.replaceWith(replacement);
  });
  return '<!doctype html>' + doc.documentElement.outerHTML;
}
