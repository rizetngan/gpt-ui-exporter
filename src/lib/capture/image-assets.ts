import { isEmbeddedImage, imageNodes, mapImages } from '../document/images';
import type { ImageNode } from '../document/images';
import type { ChatMessage } from '../document/types';

const MAX_IMAGE = 16 * 1024 * 1024;
const MAX_TOTAL = 32 * 1024 * 1024;

export function trustedImageUrl(src: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && (
      ['chatgpt.com', 'chat.openai.com'].includes(url.hostname)
      || /(^|\.)oaiusercontent\.com$/.test(url.hostname)
      || /(^|\.)oaistatic\.com$/.test(url.hostname)
    );
  } catch { return false; }
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function normalizeBlob(blob: Blob, forcePng = false): Promise<string> {
  if (!blob.size || blob.size > MAX_IMAGE || !blob.type.startsWith('image/')) throw new Error('Unsupported image');
  if (/^image\/(png|jpeg)$/i.test(blob.type) || !forcePng && /^image\/(gif|bmp)$/i.test(blob.type)) return dataUrl(blob);
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
    const result = canvas.toDataURL('image/png');
    if (result.length > MAX_IMAGE * 1.4) throw new Error('Image too large');
    return result;
  } finally { bitmap.close(); }
}

export async function fetchImage(src: string, forcePng = false): Promise<string> {
  if (/^data:image\/(png|jpeg);base64,/i.test(src) && isEmbeddedImage(src)) return src;
  if (!forcePng && /^data:image\/(gif|bmp);base64,/i.test(src) && isEmbeddedImage(src)) return src;
  if (isEmbeddedImage(src)) return normalizeBlob(await (await fetch(src)).blob(), forcePng);
  const url = new URL(src);
  if (!['http:', 'https:', 'blob:'].includes(url.protocol)) throw new Error('Unsupported image URL');
  const response = await fetch(src, {
    credentials: trustedImageUrl(src) ? 'include' : 'omit',
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('Image request failed');
  return normalizeBlob(await response.blob(), forcePng);
}

export class ImageArchive {
  private cache = new Map<string, Promise<string>>();
  private total = 0;

  capture(image: ImageNode, element?: HTMLImageElement): void {
    if (this.cache.has(image.src)) return;
    const task = (async () => {
      if (this.total >= MAX_TOTAL) return isEmbeddedImage(image.src) ? '' : image.src;
      let result = image.src;
      try { result = await fetchImage(image.src); }
      catch {
        if (element?.naturalWidth && element.naturalHeight) {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = element.naturalWidth;
            canvas.height = element.naturalHeight;
            canvas.getContext('2d')!.drawImage(element, 0, 0);
            result = canvas.toDataURL('image/png');
          } catch { /* cross-origin canvas; extension fetch will retry */ }
        }
      }
      if (isEmbeddedImage(result)) {
        if (result.length > MAX_IMAGE * 1.4 || this.total + result.length > MAX_TOTAL) return isEmbeddedImage(image.src) ? '' : image.src;
        this.total += result.length;
      }
      return result;
    })();
    this.cache.set(image.src, task);
  }

  async resolve(messages: ChatMessage[]): Promise<ChatMessage[]> {
    const entries = new Map(await Promise.all([...this.cache].map(async ([src, task]) => [src, await task] as const)));
    let serialized = 0;
    return messages.map(message => ({ ...message, blocks: mapImages(message.blocks, image => {
      let src = entries.get(image.src) ?? image.src;
      if (isEmbeddedImage(src)) {
        if (serialized + src.length > MAX_TOTAL) src = '';
        else serialized += src.length;
      }
      return { ...image, src };
    }) }));
  }
}

/** Extension-page retry for OpenAI CDN images blocked by page CORS. */
export async function completeImageArchive(messages: ChatMessage[]): Promise<{ messages: ChatMessage[]; failures: number }> {
  const replacements = new Map<string, string>();
  const images = messages.flatMap(message => imageNodes(message.blocks));
  let total = images.reduce((sum, image) => sum + (isEmbeddedImage(image.src) ? image.src.length : 0), 0);
  for (const image of images) {
    if ((/^data:image\/(png|jpeg);base64,/i.test(image.src) && isEmbeddedImage(image.src)) || replacements.has(image.src)) continue;
    let result = '';
    if ((isEmbeddedImage(image.src) || trustedImageUrl(image.src)) && total < MAX_TOTAL) {
      try {
        const data = await fetchImage(image.src);
        if (data.length <= MAX_IMAGE * 1.4 && total + data.length <= MAX_TOTAL) {
          result = data;
          total += data.length;
        }
      } catch { /* explicit unavailable image placeholder below */ }
    }
    replacements.set(image.src, result);
  }
  let failures = 0;
  return {
    messages: messages.map(message => ({ ...message, blocks: mapImages(message.blocks, image => {
      const src = replacements.has(image.src) ? replacements.get(image.src)! : image.src;
      if (!src) failures++;
      return { ...image, src };
    }) })),
    failures,
  };
}


export async function prepareRtfImages(messages: ChatMessage[]): Promise<ChatMessage[]> {
  const replacements = new Map<string, string>();
  const images = messages.flatMap(message => imageNodes(message.blocks));
  const ready = (src: string) => /^data:image\/(png|jpeg);base64,/i.test(src) && isEmbeddedImage(src);
  let total = images.reduce((sum, image) => sum + (ready(image.src) ? image.src.length : 0), 0);

  for (const image of images) {
    if (ready(image.src) || replacements.has(image.src)) continue;
    let result = '';
    if ((isEmbeddedImage(image.src) || trustedImageUrl(image.src)) && total < MAX_TOTAL) {
      try {
        const data = await fetchImage(image.src, true);
        if (ready(data) && data.length <= MAX_IMAGE * 1.4 && total + data.length <= MAX_TOTAL) {
          result = data;
          total += data.length;
        }
      } catch { /* RTF falls back to the image description when conversion is unavailable */ }
    }
    replacements.set(image.src, result);
  }

  return messages.map(message => ({
    ...message,
    blocks: mapImages(message.blocks, image => {
      if (ready(image.src)) return image;
      return replacements.has(image.src) ? { ...image, src: replacements.get(image.src)! } : image;
    }),
  }));
}
