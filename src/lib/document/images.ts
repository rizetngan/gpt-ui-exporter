import type { BlockNode, ChatMessage, InlineNode } from './types';
import { stripImagesFromHtml } from './interactive';

export type ImageNode = Extract<InlineNode, { type: 'image' }>;

export function mapImages(blocks: BlockNode[], transform: (image: ImageNode) => ImageNode | undefined): BlockNode[] {
  const inline = (nodes: InlineNode[]): InlineNode[] => nodes.flatMap((node): InlineNode[] => {
    if (node.type === 'image') {
      const image = transform(node);
      return image ? [image] : [];
    }
    if (node.type === 'link') {
      const children = inline(node.children);
      return children.length ? [{ ...node, children }] : [];
    }
    return [node];
  });
  return blocks.flatMap((block): BlockNode[] => {
    switch (block.type) {
      case 'image': {
        const image = transform(block);
        return image ? [image] : [];
      }
      case 'paragraph':
      case 'heading': {
        const children = inline(block.children);
        return children.length ? [{ ...block, children }] : [];
      }
      case 'quote': {
        const children = mapImages(block.children, transform);
        return children.length ? [{ ...block, children }] : [];
      }
      case 'list': {
        const items = block.items.map(item => mapImages(item, transform)).filter(item => item.length);
        return items.length ? [{ ...block, items }] : [];
      }
      case 'table': return [{ ...block, rows: block.rows.map(row => row.map(inline)) }];
      default: return [block];
    }
  });
}

function stripInteractiveImages(blocks: BlockNode[]): BlockNode[] {
  return blocks.map((block): BlockNode => {
    if (block.type === 'interactive') {
      return { ...block, html: stripImagesFromHtml(block.html), snapshotHtml: stripImagesFromHtml(block.snapshotHtml) };
    }
    if (block.type === 'quote') return { ...block, children: stripInteractiveImages(block.children) };
    if (block.type === 'list') return { ...block, items: block.items.map(stripInteractiveImages) };
    return block;
  });
}

export function withoutImages(message: ChatMessage): ChatMessage {
  return { ...message, blocks: stripInteractiveImages(mapImages(message.blocks, () => undefined)) };
}

export function imageNodes(blocks: BlockNode[]): ImageNode[] {
  const images: ImageNode[] = [];
  mapImages(blocks, image => { images.push(image); return image; });
  return images;
}

export function isEmbeddedImage(src: string): boolean {
  return /^data:image\/(?:png|jpeg|gif|webp|bmp|avif);base64,[a-z0-9+/=]+$/i.test(src);
}
