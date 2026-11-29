import { useEffect, useState } from 'react';
import { ArrowUpRight, FileText, LoaderCircle, MessageSquareText, ShieldCheck, Sparkles } from 'lucide-react';
import type { ConversationDocument, CaptureProgress } from '../../lib/document/types';
import { completeImageArchive } from '../../lib/capture/image-assets';
import { saveDocument } from '../../lib/storage/database';

import type { UpdateInfo } from '../../lib/update';
import { newer } from '../../lib/update';

type ActiveTab = chrome.tabs.Tab | undefined;

export default function App() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  useEffect(() => {
    const load = () => { void chrome.storage.local.get(['releaseUpdate', 'skippedUpdate']).then(({releaseUpdate, skippedUpdate}) => {
      const candidate = releaseUpdate as UpdateInfo | null;
      setUpdate(candidate && candidate.version !== skippedUpdate && newer(candidate.version, chrome.runtime.getManifest().version) ? candidate : null);
    }); };
    const changed = () => load();
    load(); chrome.storage.onChanged.addListener(changed);
    return () => chrome.storage.onChanged.removeListener(changed);
  }, []);
  const [tab, setTab] = useState<ActiveTab>();
  const [busy, setBusy] = useState(false);
  const [includeImages, setIncludeImages] = useState(true);
  const [includeInteractive, setIncludeInteractive] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<CaptureProgress>();
  const isChat = Boolean(tab?.url && /^https:\/\/(chatgpt\.com|chat\.openai\.com)\//.test(tab.url));

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(([active]) => setTab(active));
    const listener = (message: { type?: string; progress?: CaptureProgress }) => {
      if (message.type === 'GPT_UI_PROGRESS' && message.progress) setProgress(message.progress);
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  async function capture() {
    if (!tab?.id) return;
    setBusy(true);
    setError('');
    setProgress({ phase: 'waiting', found: 0, scanned: 0, detail: '正在连接当前会话' });
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { type: 'GPT_UI_CAPTURE', includeImages, includeInteractive }) as
        | { ok: true; document: ConversationDocument }
        | { ok: false; error: string };
      if (!response?.ok) throw new Error(response?.error || '采集失败，请刷新 ChatGPT 页面后重试。');
      const document = response.document;
      if (includeImages) {
        setProgress({ phase: 'scanning', found: document.messages.length, scanned: document.messages.length, detail: '\u6b63\u5728\u4fdd\u5b58\u56fe\u7247' });
        const archive = await completeImageArchive(document.messages);
        document.messages = archive.messages;
        if (archive.failures) document.warnings.push(`${archive.failures} \u5f20\u56fe\u7247\u672a\u80fd\u4fdd\u5b58\uff0c\u5df2\u5728\u9884\u89c8\u4e2d\u6807\u8bb0\u3002`);
      }
      document.id = `${document.id}-${Date.now()}`;
      await saveDocument(document);
      await chrome.tabs.create({
        url: chrome.runtime.getURL(`preview.html?id=${encodeURIComponent(document.id)}`),
      });
      window.close();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '采集失败，请刷新 ChatGPT 页面后重试。';
      setError(message.includes('Receiving end does not exist')
        ? '扩展已安装，但当前页面还未加载采集脚本。刷新 ChatGPT 页面后重试。'
        : message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="popup">
      <header className="brand">
        <div className="brand-mark"><MessageSquareText size={18} strokeWidth={2.2} /></div>
        <div><strong>GPT UI Exporter</strong><span>Conversation archive</span></div>
        <button className="version" title="Check for updates" onClick={() => { void chrome.runtime.sendMessage({type: "CHECK_RELEASE_UPDATE"}); }}>{chrome.runtime.getManifest().version}</button>
      </header>

      {update && <section className="capture-card" aria-label="Software update">
        <strong>New version {update.version}</strong>
        <p className="capture-subtitle">Download the update, replace the existing extension folder, then reload it in Chrome.</p>
        <button className="primary-button" onClick={() => { void chrome.tabs.create({url: update.url}); }}>Get update <ArrowUpRight size={16}/></button>
        <button onClick={() => { void chrome.storage.local.set({skippedUpdate: update.version}); void chrome.action.setBadgeText({text: ''}); setUpdate(null); }}>Skip this version</button>
      </section>}
      <section className="capture-card">
        <div className="eyebrow"><span className="live-dot" /> CURRENT TAB</div>
        {isChat ? (
          <>
            <h1>{tab?.title?.replace(/\s*[|–-]\s*ChatGPT\s*$/i, '') || 'ChatGPT 对话'}</h1>
            <p className="capture-subtitle">将当前对话还原为可预览、可编辑的文档。</p>
          </>
        ) : (
          <>
            <h1>打开一条 ChatGPT 对话</h1>
            <p className="capture-subtitle">在 chatgpt.com 中打开要保存的聊天记录，再点击扩展图标。</p>
          </>
        )}
        <label className="image-option"><input type="checkbox" checked={includeImages} disabled={busy} onChange={event => setIncludeImages(event.target.checked)} /> <span>{'\u4fdd\u5b58\u56fe\u7247'}</span></label>
        <label className="image-option"><input type="checkbox" checked={includeInteractive} disabled={busy} onChange={event => setIncludeInteractive(event.target.checked)} /> <span>保留交互内容</span></label>
        <button className="primary-button" onClick={capture} disabled={!isChat || busy}>
          {busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}
          {busy ? '正在采集对话…' : '预览并导出'}
          {!busy && <ArrowUpRight size={16} className="button-arrow" />}
        </button>
        {busy && (
          <div className="progress-row">
            <span className="progress-track"><i /></span>
            <span>{progress?.detail || '正在读取会话内容'}</span>
          </div>
        )}
        {error && <div className="error-message">{error}</div>}
      </section>

      <section className="format-row" aria-label="Export formats">
        <div className="format-icon html">H</div>
        <div className="format-icon docx">W</div>
        <div className="format-icon pdf">P</div>
        <div className="format-icon rtf">R</div>
        <span>HTML · DOCX · PDF · RTF</span>
      </section>

      <footer className="privacy">
        <ShieldCheck size={15} />
        <span>本地处理 · 不上传聊天内容</span>
        <span className="privacy-separator">·</span>
        <FileText size={14} />
        <span>先预览，再导出</span>
      </footer>
    </main>
  );
}
