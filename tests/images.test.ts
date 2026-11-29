import { afterEach, describe, expect, it, vi } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { parseMessageContent } from '../src/lib/capture/dom-parser';
import { ImageArchive, completeImageArchive, prepareRtfImages, trustedImageUrl } from '../src/lib/capture/image-assets';
import { imageNodes, withoutImages } from '../src/lib/document/images';
import { selectedDocument } from '../src/lib/document/selection';
import { renderStandaloneHtml } from '../src/lib/export/html';
import { buildDocx } from '../src/lib/export/docx';
import { renderRtf } from '../src/lib/export/rtf';
import type { ChatMessage, ConversationDocument } from '../src/lib/document/types';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l8sAAAAASUVORK5CYII=';
const image = { type: 'image' as const, src: png, alt: 'Generated image', width: 1, height: 1 };
const message: ChatMessage = { role: 'assistant', id: 'image', blocks: [
  {type:'paragraph', children:[{type:'text',text:'Keep text'}, {type:'link',href:'https://example.com',children:[image]}]},
  {type:'quote',children:[image]},
  {type:'list',ordered:false,items:[[image]]},
  {type:'table',rows:[[[image]]]},
  {type:'svg',markup:'<svg></svg>'},
] };
const sample: ConversationDocument = { schemaVersion:2,id:'images',title:'Images',sourceUrl:'https://chatgpt.com/c/images',capturedAt:'2026-11-29T00:00:00Z',theme:'light',warnings:[],messages:[message] };

async function readZip(blob: Blob) {
  const bytes = await new Promise<ArrayBuffer>((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
  return unzipSync(new Uint8Array(bytes));
}
afterEach(() => vi.unstubAllGlobals());

describe('image archiving and export', () => {
  it('captures image cards outside markdown and ignores tiny control icons', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-markdown-text-style="assistant-message"><p>Here is the result.</p></div><button><img width="512" height="384" src="https://example.com/generated.png" alt="Generated image"></button><button><img width="16" height="16" src="https://example.com/icon.png"></button>';
    const nodes = imageNodes(parseMessageContent(root));
    expect(nodes.map(n => n.src)).toEqual(['https://example.com/generated.png']);
  });
  it('captures image-only replies and blob URLs', () => {
    const root = document.createElement('div');
    root.innerHTML = '<img width="512" height="384" src="blob:https://chatgpt.com/generated" alt="Image">';
    expect(imageNodes(parseMessageContent(root))[0]?.src).toBe('blob:https://chatgpt.com/generated');
  });
  it('archives local image data without requesting a remote URL', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch',fetch);
    const archive = new ImageArchive();
    archive.capture(image);
    const result = await archive.resolve([message]);
    expect(imageNodes(result[0]!.blocks).every(n=>n.src===png)).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('keeps PNG bytes ready for RTF without re-encoding', async () => {
    const prepared = await prepareRtfImages([message]);
    expect(imageNodes(prepared[0]!.blocks).every(node => node.src === png)).toBe(true);
  });
  it('removes nested images and preserves text, diagrams, original data and selection', async () => {
    const filtered = withoutImages(message);
    expect(imageNodes(filtered.blocks)).toHaveLength(0);
    expect(imageNodes(message.blocks)).toHaveLength(4);
    const chosen = selectedDocument({...sample,messages:[filtered]},new Set([0]));
    const html = await renderStandaloneHtml(chosen);
    expect(html).toContain('Keep text');
    expect(html).toContain('<svg>');
    expect(html).not.toContain(png);
    expect(renderRtf(chosen)).not.toContain('\\pict');
    expect(renderRtf(chosen)).not.toContain('[Image');
    const zip = await readZip(await buildDocx(chosen));
    expect(Object.keys(zip).filter(p=>p.startsWith('word/media/') && !p.endsWith('/'))).toHaveLength(0);
  });
  it('embeds images in HTML and Word media, including nested images', async () => {
    const html = await renderStandaloneHtml(sample);
    expect(html).toContain(png);
    expect(html).not.toContain('Image unavailable');
    const rtf = renderRtf(sample);
    expect(rtf.match(/\\pict\\pngblip/g)?.length).toBe(4);
    expect(rtf).toContain('\\picwgoal15\\pichgoal15');
    expect(rtf).toContain('89504e470d0a1a0a');
    const zip = await readZip(await buildDocx(sample));
    expect(Object.keys(zip).some(p=>p.startsWith('word/media/') && p.endsWith('.png'))).toBe(true);
    const xml = strFromU8(zip['word/document.xml']!);
    expect(xml.match(/<w:drawing>/g)?.length).toBe(4);
  });
  it('does not retry arbitrary CDN requests with extension privileges', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch',fetch);
    expect(trustedImageUrl('https://files.oaiusercontent.com/image')).toBe(true);
    expect(trustedImageUrl('https://oaiusercontent.com.example.org/image')).toBe(false);
    const result = await completeImageArchive([{...message,blocks:[{...image,src:'https://example.com/image.png'}]}]);
    expect(result.failures).toBe(1);
    expect(imageNodes(result.messages[0]!.blocks)[0]!.src).toBe('');
    expect(fetch).not.toHaveBeenCalled();
  });
});
