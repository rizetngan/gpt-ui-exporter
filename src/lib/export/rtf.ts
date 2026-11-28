import type { BlockNode, ConversationDocument, InlineNode } from '../document/types';

function escapeRtf(value: string): string {
  let output = '';
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const char = value[index];
    if (char === '\\' || char === '{' || char === '}') output += `\\${char}`;
    else if (char === '\n') output += '\\line ';
    else if (code < 128) output += char;
    else output += `\\u${code > 32767 ? code - 65536 : code}?`;
  }
  return output;
}

function inlineRtf(nodes: InlineNode[]): string {
  return nodes.map((node) => {
    if (node.type === 'text') {
      let value = escapeRtf(node.text);
      for (const mark of node.marks ?? []) {
        if (mark === 'bold') value = `\\b ${value}\\b0 `;
        if (mark === 'italic') value = `\\i ${value}\\i0 `;
        if (mark === 'strike') value = `\\strike ${value}\\strike0 `;
        if (mark === 'code') value = `\\f1 ${value}\\f0 `;
      }
      return value;
    }
    if (node.type === 'math') return `\\i ${escapeRtf(node.tex)}\\i0 `;
    if (node.type === 'image') return escapeRtf(node.alt ? `[Image: ${node.alt}]` : '[Image]');
    return inlineRtf(node.children);
  }).join('');
}

function blockRtf(block: BlockNode): string {
  switch (block.type) {
    case 'paragraph': return `\\pard\\sa160 ${inlineRtf(block.children)}\\par\n`;
    case 'heading': return `\\pard\\sb260\\sa120\\b\\fs${block.level < 3 ? 32 : 28} ${inlineRtf(block.children)}\\b0\\fs24\\par\n`;
    case 'code': return `\\pard\\sb120\\sa120\\highlight1\\f1\\fs20 ${escapeRtf(block.code)}\\f0\\highlight0\\fs22\\par\n`;
    case 'quote': return `\\pard\\li360\\i ${blocksRtf(block.children)}\\i0\\par\n`;
    case 'list': return block.items.map((item, index) => `\\pard\\li360 ${block.ordered ? `${index + 1}.` : '\\u8226?'} ${blocksRtf(item)}\\par\n`).join('');
    case 'table': return block.rows.map((row) => {
      const cells = row.map((cell) => inlineRtf(cell));
      const step = Math.floor(9000 / Math.max(1, cells.length));
      return `\\trowd\\trgaph108 ${cells.map((cell, index) => `\\cellx${step * (index + 1)}`).join(' ')} ${cells.map((cell) => `${cell}\\cell`).join(' ')}\\row\n`;
    }).join('');
    case 'image': return `\\pard\\i ${escapeRtf(block.alt ? `[Image: ${block.alt}]` : '[Image]')}\\i0\\par\n`;
    case 'math': return `\\pard\\qc\\i ${escapeRtf(block.tex)}\\i0\\par\n`;
    case 'svg': return '\\pard\\i [Diagram]\\i0\\par\n';
    case 'rule': return '\\pard\\brdrb\\brdrs\\brdrw10\\par\n';
  }
}

function blocksRtf(blocks: BlockNode[]): string {
  return blocks.map(blockRtf).join('');
}

export function renderRtf(document: ConversationDocument): string {
  const messages = document.messages.map((message) => {
    const label = message.role === 'user' ? 'You' : 'ChatGPT';
    return `\\pard\\sb280\\sa120\\b\\fs18 ${label}\\b0\\fs22\\par\n${blocksRtf(message.blocks)}`;
  }).join('');
  return `{\\rtf1\\ansi\\deff0\\uc1{\\fonttbl{\\f0 Aptos;}{\\f1 Consolas;}}{\\colortbl;\\red248\\green248\\blue248;}\\viewkind4\\pard\\qc\\b\\fs36 ${escapeRtf(document.title)}\\b0\\fs22\\par\n${messages}}`;
}