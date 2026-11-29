import type { InteractiveBlock } from '../document/types';
import { sanitizeSnapshotHtml } from '../document/interactive';

const STYLE_PROPERTIES = [
  'display', 'position', 'box-sizing', 'width', 'min-width', 'max-width', 'height', 'min-height', 'max-height',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'gap', 'row-gap', 'column-gap', 'align-items', 'align-content', 'justify-content', 'flex', 'flex-direction',
  'flex-wrap', 'grid-template-columns', 'grid-template-rows', 'overflow', 'overflow-x', 'overflow-y',
  'background-color', 'background-image', 'background-size', 'background-position',
  'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align',
  'white-space', 'word-break', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-radius', 'box-shadow', 'opacity', 'transform', 'vertical-align',
];

function plainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.innerText || doc.body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 12000);
}

function replaceCanvasSnapshots(sourceRoot: ParentNode, cloneRoot: ParentNode, ownerDocument: Document): void {
  const sourceCanvases = Array.from(sourceRoot.querySelectorAll('canvas'));
  const cloneCanvases = Array.from(cloneRoot.querySelectorAll('canvas'));
  sourceCanvases.forEach((canvas, index) => {
    const target = cloneCanvases[index];
    if (!target) return;
    try {
      const image = ownerDocument.createElement('img');
      image.src = canvas.toDataURL('image/png');
      image.width = canvas.width;
      image.height = canvas.height;
      image.alt = canvas.getAttribute('aria-label') || 'Canvas snapshot';
      target.replaceWith(image);
    } catch { /* Tainted or unsupported canvases keep their DOM placeholder. */ }
  });
}

function dimensions(element: Element): { width?: number; height?: number } {
  const rect = element.getBoundingClientRect();
  return {
    ...(rect.width > 0 ? { width: Math.round(rect.width) } : {}),
    ...(rect.height > 0 ? { height: Math.round(rect.height) } : {}),
  };
}

function copyFormState(source: Element, clone: Element): void {
  if (source.tagName === 'INPUT' && clone.tagName === 'INPUT') {
    const input = source as HTMLInputElement;
    const output = clone as HTMLInputElement;
    output.value = input.value;
    if (input.checked) output.setAttribute('checked', '');
    else output.removeAttribute('checked');
    if (input.disabled) output.setAttribute('disabled', '');
    return;
  }
  if (source.tagName === 'TEXTAREA' && clone.tagName === 'TEXTAREA') {
    (clone as HTMLTextAreaElement).textContent = (source as HTMLTextAreaElement).value;
    return;
  }
  if (source.tagName === 'SELECT' && clone.tagName === 'SELECT') {
    const input = source as HTMLSelectElement;
    const output = clone as HTMLSelectElement;
    Array.from(output.options).forEach((option, index) => {
      if (input.options[index]?.selected) option.setAttribute('selected', '');
      else option.removeAttribute('selected');
    });
    return;
  }
  if (source.tagName === 'DETAILS' && clone.tagName === 'DETAILS' && (source as HTMLDetailsElement).open) {
    clone.setAttribute('open', '');
  }
}

function inlineComputedStyles(source: Element, clone: Element): void {
  const computed = source.ownerDocument.defaultView?.getComputedStyle(source) || getComputedStyle(source);
  for (const property of STYLE_PROPERTIES) {
    const value = computed.getPropertyValue(property);
    if (!value || value === 'none' || /url\(\s*["']?https?:/i.test(value)) continue;
    try { (clone as HTMLElement).style.setProperty(property, value); } catch { /* SVG and custom elements. */ }
  }
  copyFormState(source, clone);
  const sourceChildren = Array.from(source.children);
  const cloneChildren = Array.from(clone.children);
  sourceChildren.forEach((child, index) => {
    const cloned = cloneChildren[index];
    if (cloned) inlineComputedStyles(child, cloned);
  });
}

function snapshotFromDocument(doc: Document): string {
  const styleSheets: string[] = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n');
      if (rules) styleSheets.push(rules);
    } catch { /* Cross-origin stylesheets are intentionally not read. */ }
  }
  const styles = [
    ...Array.from(doc.querySelectorAll('style')).map(style => style.textContent || ''),
    ...styleSheets,
  ].filter(Boolean).join('\n');
  const bodyClone = doc.body?.cloneNode(true) as HTMLElement | null;
  if (doc.body && bodyClone) {
    inlineComputedStyles(doc.body, bodyClone);
    replaceCanvasSnapshots(doc.body, bodyClone, doc);
  }
  const body = bodyClone?.innerHTML || doc.body?.innerHTML || '';
  return sanitizeSnapshotHtml((styles ? '<style>' + styles + '</style>' : '') + body);
}

function snapshotFromFrameSource(source: string): { html: string; text: string } {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  const html = snapshotFromDocument(doc);
  return { html, text: plainText(html) };
}

export function captureInteractiveFrame(frame: HTMLIFrameElement): InteractiveBlock {
  let source = frame.getAttribute('srcdoc') || '';
  let frameDocument: Document | null = null;
  try { frameDocument = frame.contentDocument; } catch { /* Cross-origin frame. */ }

  if (!source && frameDocument?.documentElement) {
    source = '<!doctype html>' + frameDocument.documentElement.outerHTML;
  }

  const title = frame.title?.trim()
    || frameDocument?.title?.trim()
    || '交互式内容';
  const size = dimensions(frame);
  if (source) {
    const hasRenderedBody = Boolean(frameDocument?.body?.innerHTML.trim());
    const snapshot = hasRenderedBody && frameDocument
      ? { html: snapshotFromDocument(frameDocument), text: plainText(frameDocument.body.innerHTML) }
      : snapshotFromFrameSource(source);
    return {
      type: 'interactive',
      mode: 'artifact',
      title,
      html: source,
      snapshotHtml: snapshot.html,
      text: snapshot.text || title,
      baseUrl: frameDocument?.baseURI && !frameDocument.baseURI.startsWith('about:')
        ? frameDocument.baseURI
        : frame.src || document.baseURI,
      ...size,
    };
  }

  const sourceUrl = frame.getAttribute('src') || '';
  const message = sourceUrl
    ? '该嵌入内容由外部页面提供，当前页面无法读取其运行源码。'
    : '该嵌入内容未提供可读取的源码。';
  const safeSource = /^https:\/\//i.test(sourceUrl) ? sourceUrl : '';
  const fallback = '<section><strong>' + title.replace(/[&<>"]/g, '') + '</strong><p>' + message + '</p>'
    + (safeSource ? '<p>原始内容：' + safeSource.replace(/[&<>"]/g, '') + '</p>' : '') + '</section>';
  return {
    type: 'interactive',
    mode: 'snapshot',
    title,
    html: fallback,
    snapshotHtml: sanitizeSnapshotHtml(fallback),
    text: title + '。' + message,
    warnings: ['Original embedded source was inaccessible; a static placeholder was saved.'],
    ...size,
  };
}

export function isNativeInteractiveElement(element: Element): boolean {
  if (element.closest('[aria-hidden="true"], nav, .sr-only, [data-testid*="toolbar"], [data-testid*="action"]')) return false;
  return element.matches(
    'details, form, fieldset, [data-interactive="true"], [data-testid*="interactive"], [data-testid*="artifact"], [role="tablist"], [role="tab"], [aria-expanded][aria-controls], input:not([type="hidden"]), select, textarea',
  );
}

export function captureNativeInteractiveElement(element: Element): InteractiveBlock {
  let source = element;
  if (element.matches('input, select, textarea')) {
    source = element.closest('label, fieldset, form') || element.parentElement || element;
  }

  const ownerDocument = source.ownerDocument;
  let clone: Element;
  if (element.matches('[role="tablist"]')) {
    const wrapper = ownerDocument.createElement('div');
    const tabListClone = element.cloneNode(true) as Element;
    wrapper.append(tabListClone);
    inlineComputedStyles(element, tabListClone);
    const panelIds = Array.from(element.querySelectorAll('[role="tab"][aria-controls]'))
      .map(tab => tab.getAttribute('aria-controls') || '').filter(Boolean);
    for (const id of panelIds) {
      const panel = ownerDocument.getElementById(id) || Array.from(element.parentElement?.querySelectorAll('[id]') ?? []).find(candidate => candidate.id === id) || null;
      if (!panel || element.contains(panel) || Array.from(wrapper.querySelectorAll('[id]')).some(node => node.id === id)) continue;
      const panelClone = panel.cloneNode(true) as Element;
      replaceCanvasSnapshots(panel, panelClone, ownerDocument);
      inlineComputedStyles(panel, panelClone);
      if ((panel as HTMLElement).hidden || panel.getAttribute('aria-hidden') === 'true') (panelClone as HTMLElement).style.removeProperty('display');
      wrapper.append(panelClone);
    }
    clone = wrapper;
  } else if (element.matches('[aria-expanded][aria-controls]')) {
    const wrapper = ownerDocument.createElement('div');
    const triggerClone = element.cloneNode(true) as Element;
    wrapper.append(triggerClone);
    inlineComputedStyles(element, triggerClone);
    const id = element.getAttribute('aria-controls') || '';
    const panel = id ? ownerDocument.getElementById(id) || Array.from(element.parentElement?.querySelectorAll('[id]') ?? []).find(candidate => candidate.id === id) || null : null;
    if (panel && !element.contains(panel)) {
      const panelClone = panel.cloneNode(true) as Element;
      replaceCanvasSnapshots(panel, panelClone, ownerDocument);
      inlineComputedStyles(panel, panelClone);
      if ((panel as HTMLElement).hidden || panel.getAttribute('aria-hidden') === 'true') (panelClone as HTMLElement).style.removeProperty('display');
      wrapper.append(panelClone);
    }
    clone = wrapper;
  } else {
    clone = source.cloneNode(true) as Element;
    replaceCanvasSnapshots(source, clone, ownerDocument);
    inlineComputedStyles(source, clone);
  }

  const html = sanitizeSnapshotHtml(clone.outerHTML);
  const label = source.getAttribute('aria-label')
    || source.querySelector('legend, summary, h1, h2, h3, h4, label, [role="tab"]')?.textContent?.trim()
    || source.textContent?.trim()
    || '交互组件';
  const size = dimensions(source);
  return {
    type: 'interactive',
    mode: 'native',
    title: label.slice(0, 120),
    html,
    snapshotHtml: html,
    text: plainText(html) || label,
    ...size,
  };
}
