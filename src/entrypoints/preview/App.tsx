import { useEffect, useMemo, useRef, useState } from 'react';
import type { ElementType } from 'react';
import { ArrowLeft, Check, Code2, Download, FileText, LoaderCircle, Moon, Sun } from 'lucide-react';
import type { BlockNode, ConversationDocument, InlineNode, InteractiveBlock } from '../../lib/document/types';
import { createSandboxHtml } from '../../lib/document/interactive';
import { withoutImages } from '../../lib/document/images';
import { prepareRtfImages } from '../../lib/capture/image-assets';
import { countWords } from '../../lib/document/normalize';
import { selectedDocument, selectMessages } from '../../lib/document/selection';
import type { SelectionAction } from '../../lib/document/selection';
import { getDocument } from '../../lib/storage/database';
import { renderStandaloneHtml } from '../../lib/export/html';
import { renderRtf } from '../../lib/export/rtf';

function filename(value: string): string {
  return (value || 'chatgpt-conversation').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 90) || 'chatgpt-conversation';
}

function safeHttpUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function safeImageUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
    if (url.protocol === 'data:' && /^data:image\//i.test(value)) return value;
    return undefined;
  } catch {
    return undefined;
  }
}

async function downloadBlob(blob: Blob, name: string): Promise<void> {
  const url = URL.createObjectURL(blob);
  let downloadId: number | undefined;
  let cleaned = false;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    chrome.downloads.onChanged.removeListener(onChanged);
    URL.revokeObjectURL(url);
  };
  const onChanged = (delta: chrome.downloads.DownloadDelta) => {
    if (downloadId !== undefined && delta.id === downloadId && (delta.state?.current === 'complete' || delta.error)) {
      cleanup();
    }
  };

  chrome.downloads.onChanged.addListener(onChanged);
  try {
    downloadId = await chrome.downloads.download({ url, filename: name, saveAs: false });
    const [item] = await chrome.downloads.search({ id: downloadId });
    if (item && (item.state === 'complete' || item.error)) cleanup();
    window.setTimeout(cleanup, 5 * 60 * 1000);
  } catch (cause) {
    cleanup();
    throw cause;
  }
}

function MathView({ tex, display = false }: { tex: string; display?: boolean }) {
  const [html, setHtml] = useState('');
  useEffect(() => {
    let active = true;
    void import('katex/dist/katex.min.css');
    import('katex').then(({ default: katex }) => {
      if (active) setHtml(katex.renderToString(tex, { throwOnError: false, displayMode: display, strict: 'ignore' }));
    });
    return () => { active = false; };
  }, [tex, display]);
  const Tag = display ? 'div' : 'span';
  return <Tag className={display ? 'math-block' : 'math-inline'} dangerouslySetInnerHTML={{ __html: html }} />;
}

function InteractiveView({ block }: { block: InteractiveBlock }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(Math.min(960, Math.max(300, block.height || 480)));
  const liveHtml = useMemo(() => createSandboxHtml(block), [block]);
  const snapshotHtml = useMemo(() => createSandboxHtml({ ...block, mode: 'snapshot', html: block.snapshotHtml }), [block]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || event.data?.type !== 'GPT_UI_ARCHIVE_RESIZE') return;
      const next = Number(event.data.height);
      if (Number.isFinite(next)) setHeight(Math.max(260, Math.min(1600, next)));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const kind = block.mode === 'artifact' ? 'GPT 应用' : block.mode === 'native' ? '交互组件' : '静态嵌入';
  return <section className="interactive-archive">
    <div className="interactive-heading"><span>INTERACTIVE</span><strong>{block.title}</strong><small>{kind}</small></div>
    {block.warnings?.length ? <div className="interactive-warning">{block.warnings.join(' ')}</div> : null}
    <iframe ref={frameRef} className="interactive-live" title={block.title} sandbox="allow-scripts" referrerPolicy="no-referrer" loading="lazy" style={{ height }} srcDoc={liveHtml} />
    <iframe className="interactive-print" title={block.title} sandbox="" referrerPolicy="no-referrer" style={{ height }} srcDoc={snapshotHtml} />
  </section>;
}
function InlineContent({ nodes }: { nodes: InlineNode[] }) {
  return <>{nodes.map((node, index) => {
    if (node.type === 'text') {
      let content: React.ReactNode = node.text;
      for (const mark of node.marks ?? []) {
        if (mark === 'bold') content = <strong>{content}</strong>;
        if (mark === 'italic') content = <em>{content}</em>;
        if (mark === 'strike') content = <s>{content}</s>;
        if (mark === 'code') content = <code className="inline-code">{content}</code>;
      }
      return <span key={index}>{content}</span>;
    }
    if (node.type === 'math') return <MathView key={index} tex={node.tex} />;
    if (node.type === 'image') {
      const src = safeImageUrl(node.src);
      return src ? <img className="inline-image" key={index} src={src} alt={node.alt} /> : <span key={index} className="image-unavailable">[Image unavailable{node.alt ? ": " + node.alt : ""}]</span>;
    }
    const href = safeHttpUrl(node.href);
    return href
      ? <a key={index} href={href} target="_blank" rel="noreferrer"><InlineContent nodes={node.children} /></a>
      : <InlineContent key={index} nodes={node.children} />;
  })}</>;
}

function CodeBlock({ block }: { block: Extract<BlockNode, { type: 'code' }> }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(block.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1300);
  }
  return <pre className="code-block">
    <div className="code-toolbar"><span>{block.language || 'CODE'}</span><button onClick={copy}>{copied ? <Check size={13} /> : <Code2 size={13} />}{copied ? '已复制' : '复制'}</button></div>
    <code>{block.code}</code>
  </pre>;
}

function BlockContent({ blocks }: { blocks: BlockNode[] }) {
  return <>{blocks.map((block, index) => {
    switch (block.type) {
      case 'paragraph': return <p key={index}><InlineContent nodes={block.children} /></p>;
      case 'heading': {
        const Tag = `h${block.level}` as ElementType;
        return <Tag key={index}><InlineContent nodes={block.children} /></Tag>;
      }
      case 'code': return <CodeBlock key={index} block={block} />;
      case 'quote': return <blockquote key={index}><BlockContent blocks={block.children} /></blockquote>;
      case 'list': {
        const Tag = block.ordered ? 'ol' : 'ul';
        return <Tag key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}><BlockContent blocks={item} /></li>)}</Tag>;
      }
      case 'table': return <div className="table-wrap" key={index}><table><tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}><InlineContent nodes={cell} /></td>)}</tr>)}</tbody></table></div>;
      case 'image': {
        const src = safeImageUrl(block.src);
        return src ? <figure key={index}><img src={src} alt={block.alt} />{block.alt && <figcaption>{block.alt}</figcaption>}</figure> : <p key={index} className="image-unavailable">[Image unavailable{block.alt ? ": " + block.alt : ""}]</p>;
      }
      case 'math': return <MathView key={index} tex={block.tex} display={block.display} />;
      case 'svg': return <div className="diagram" key={index} dangerouslySetInnerHTML={{ __html: block.markup }} />;
      case 'interactive': return <InteractiveView key={index} block={block} />;
      case 'rule': return <hr key={index} />;
    }
  })}</>;
}

export default function App() {
  const id = new URLSearchParams(location.search).get('id') || '';
  const [documentData, setDocumentData] = useState<ConversationDocument>();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');
  const [includeImages, setIncludeImages] = useState(true);
  const [selection, setSelection] = useState<Set<number>>(() => new Set());

  useEffect(() => {
    getDocument(id).then((value) => {
      if (!value) setError('找不到这份本地预览。请返回 ChatGPT 重新采集。');
      else {
        setDocumentData(value);
        setTheme(value.theme);
        setIncludeImages(value.imagesCaptured !== false);
        setSelection(selectMessages(value, new Set(), 'all'));
      }
    }).catch(() => setError('读取本地预览失败。')).finally(() => setLoading(false));
  }, [id]);

  const displayDocument = useMemo(() => documentData && !includeImages ? { ...documentData, messages: documentData.messages.map(withoutImages) } : documentData, [documentData, includeImages]);
  const exportDocument = useMemo(() => displayDocument ? selectedDocument(displayDocument, selection) : undefined, [displayDocument, selection]);
  const selectedCount = exportDocument?.messages.length ?? 0;
  const words = useMemo(() => exportDocument ? countWords(exportDocument) : 0, [exportDocument]);
  const exportDisabled = Boolean(exporting) || selectedCount === 0;

  function applySelection(action: SelectionAction) {
    if (documentData) setSelection((previous) => selectMessages(documentData, previous, action));
  }

  function toggleMessage(index: number) {
    setSelection((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  async function exportAs(format: 'html' | 'docx' | 'pdf' | 'rtf') {
    if (!exportDocument || !selectedCount) return;
    if (format === 'pdf') {
      setExporting('pdf');
      try {
        await Promise.all(Array.from(window.document.querySelectorAll<HTMLImageElement>('.message:not(.is-excluded) img')).map(image => image.decode().catch(() => undefined)));
        window.print();
      } finally { setExporting(''); }
      return;
    }
    setExporting(format);
    try {
      const name = filename(exportDocument.title);
      if (format === 'html') {
        const html = await renderStandaloneHtml(exportDocument);
        await downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${name}.html`);
      } else if (format === 'docx') {
        const { buildDocx } = await import('../../lib/export/docx');
        await downloadBlob(await buildDocx(exportDocument), `${name}.docx`);
      } else if (format === 'rtf') {
        const rtfMessages = await prepareRtfImages(exportDocument.messages);
        const rtfDocument = { ...exportDocument, messages: rtfMessages };
        await downloadBlob(new Blob([renderRtf(rtfDocument)], { type: 'application/rtf;charset=utf-8' }), `${name}.rtf`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '导出失败，请重试。');
    } finally {
      setExporting('');
    }
  }

  if (loading) return <div className="state-screen"><LoaderCircle className="spin" size={22} /><span>正在载入预览…</span></div>;
  if (error && !documentData) return <div className="state-screen error-state"><p>{error}</p></div>;
  if (!documentData) return null;

  return <div className={`preview-app ${theme}`} data-theme={theme}>
    <header className="topbar">
      <div className="topbar-inner">
        <a className="back-link" href={documentData.sourceUrl} title="返回原始对话"><ArrowLeft size={16} /></a>
        <div className="topbar-brand"><span className="brand-mark">G</span><strong>GPT UI Exporter</strong><span className="preview-label">PREVIEW</span></div>
        <div className="topbar-actions">
          <button className="theme-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title="切换主题">{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button className="export-button secondary" onClick={() => exportAs('rtf')} disabled={exportDisabled} title={includeImages ? 'RTF 内嵌支持的图片' : undefined}><FileText size={15} /> RTF</button>
          <button className="export-button secondary" onClick={() => exportAs('docx')} disabled={exportDisabled}>{exporting === 'docx' ? <LoaderCircle className="spin" size={15} /> : <FileText size={15} />} DOCX</button>
          <button className="export-button secondary" onClick={() => exportAs('pdf')} disabled={exportDisabled}><FileText size={15} /> PDF</button>
          <button className="export-button primary" onClick={() => exportAs('html')} disabled={exportDisabled}>{exporting === 'html' ? <LoaderCircle className="spin" size={15} /> : <Download size={15} />} HTML</button>
        </div>
      </div>
    </header>

    <main className="document-shell">
      <section className="document-heading">
        <div className="document-kicker">CHATGPT CONVERSATION</div>
        <h1>{documentData.title}</h1>
        <div className="document-stats"><span>{selectedCount} 条消息</span><i /> <span>约 {words.toLocaleString()} 词</span><i /> <span>{new Date(documentData.capturedAt).toLocaleString()}</span></div>
      </section>

      {documentData.warnings.length > 0 && <div className="warning-strip">{documentData.warnings.map((warning) => <div key={warning}>{warning}</div>)}</div>}

      <div className="selection-bar" role="group" aria-label="选择导出消息">
        <span className="selection-count" aria-live="polite">已选 <strong>{selectedCount}</strong><span className="selection-total"> / {documentData.messages.length}</span></span>
        <div className="selection-actions">
          <label className="image-option" title={documentData.imagesCaptured === false ? "\u672c\u6b21\u672a\u91c7\u96c6\u56fe\u7247" : undefined}><input type="checkbox" checked={includeImages} disabled={documentData.imagesCaptured === false || Boolean(exporting)} onChange={event => setIncludeImages(event.target.checked)} /><span>{"\u5305\u542b\u56fe\u7247"}</span></label>
          <button type="button" onClick={() => applySelection('all')} disabled={selectedCount === documentData.messages.length}>全选</button>
          <button type="button" onClick={() => applySelection('assistant')}>仅 GPT 回复</button>
          <button type="button" onClick={() => applySelection('invert')}>反选</button>
        </div>
      </div>

      <section className="conversation">
        {(displayDocument ?? documentData).messages.map((message, index) => <article className={`message ${message.role}${selection.has(index) ? '' : ' is-excluded'}`} key={message.id + index}>
          <div className="message-role"><label className="message-selection"><input type="checkbox" checked={selection.has(index)} onChange={() => toggleMessage(index)} aria-label={`选择第 ${index + 1} 条${message.role === 'assistant' ? ' GPT 回复' : '用户消息'}`} /><span className={`role-mark ${message.role}`}>{message.role === 'user' ? 'U' : 'G'}</span><span>{message.role === 'user' ? 'You' : 'ChatGPT'}</span></label></div>
          <div className="message-content"><BlockContent blocks={message.blocks} /></div>
        </article>)}
      </section>

      <footer className="document-footer"><span>Exported with GPT UI Exporter</span><span>{selectedCount} messages</span></footer>
    </main>
    {error && <div className="toast-error">{error}<button onClick={() => setError('')}>关闭</button></div>}
  </div>;
}
