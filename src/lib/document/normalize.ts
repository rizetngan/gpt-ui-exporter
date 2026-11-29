import type { BlockNode, ConversationDocument, InlineNode } from './types';

export function plainTextFromInline(nodes: InlineNode[]): string {
  return nodes.map((node) => {
    if (node.type === 'text') return node.text;
    if (node.type === 'image') return node.alt ? '[Image: ' + node.alt + ']' : '[Image]';
    if (node.type === 'math') return node.tex;
    return plainTextFromInline(node.children);
  }).join('');
}

export function plainTextFromBlocks(blocks: BlockNode[]): string {
  return blocks.map((block) => {
    switch (block.type) {
      case 'paragraph':
      case 'heading':
        return plainTextFromInline(block.children);
      case 'code':
        return block.code;
      case 'math':
        return block.tex;
      case 'image':
        return block.alt ? '[Image: ' + block.alt + ']' : '[Image]';
      case 'svg':
        return '[Diagram]';
      case 'interactive':
        return '[Interactive: ' + (block.title || 'content') + '] ' + (block.text || '') + ' ' + (block.warnings || []).join(' ');
      case 'rule':
        return '';
      case 'quote':
        return plainTextFromBlocks(block.children);
      case 'list':
        return block.items.map((item) => plainTextFromBlocks(item)).join('\n');
      case 'table':
        return block.rows.map((row) => row.map(plainTextFromInline).join(' | ')).join('\n');
    }
  }).filter(Boolean).join('\n\n');
}

export function countWords(document: ConversationDocument): number {
  const text = document.messages.map((message) => plainTextFromBlocks(message.blocks)).join(' ');
  return text.trim() ? text.trim().split(/\s+/u).length : 0;
}
