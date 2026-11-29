import {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, Packer,
  Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType, ImageRun,
} from 'docx';
import type { BlockNode, ConversationDocument, InlineNode } from '../document/types';
import { imageNodes, isEmbeddedImage } from '../document/images';
import type { ImageNode } from '../document/images';
import { plainTextFromBlocks } from '../document/normalize';

function safeHttpUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function picture(node: ImageNode): ImageRun | TextRun {
  const match = /^data:image\/(png|jpeg|gif|bmp);base64,(.+)$/i.exec(node.src);
  if (match && isEmbeddedImage(node.src)) {
    const binary = atob(match[2]!);
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    const type = match[1]!.toLowerCase() === 'jpeg' ? 'jpg' : match[1]!.toLowerCase() as 'png' | 'gif' | 'bmp';
    let width = node.width || 480;
    let height = node.height || 320;
    if (type === 'png' && bytes.length >= 24) {
      const view = new DataView(bytes.buffer);
      width = view.getUint32(16) || width;
      height = view.getUint32(20) || height;
    }
    const scale = Math.min(1, 560 / width, 700 / height);
    return new ImageRun({ type, data: bytes, transformation: { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }, altText: { title: node.alt || 'Image', description: node.alt || 'Image', name: 'Image' } });
  }
  return new TextRun({ text: node.alt ? '[Image unavailable: ' + node.alt + ']' : '[Image unavailable]', italics: true, color: '777777' });
}

function inlineRuns(nodes: InlineNode[]): Array<TextRun | ExternalHyperlink | ImageRun> {
  const runs: Array<TextRun | ExternalHyperlink | ImageRun> = [];
  for (const node of nodes) {
    if (node.type === 'text') {
      runs.push(new TextRun({
        text: node.text,
        bold: node.marks?.includes('bold'),
        italics: node.marks?.includes('italic'),
        strike: node.marks?.includes('strike'),
        font: node.marks?.includes('code') ? 'Consolas' : 'Aptos',
        color: node.marks?.includes('code') ? '7C3AED' : '222222',
      }));
    } else if (node.type === 'math') {
      runs.push(new TextRun({ text: node.tex, italics: true }));
    } else if (node.type === 'image') {
      runs.push(picture(node));
    } else {
      const href = safeHttpUrl(node.href);
      if (!href || imageNodes([{type: 'paragraph', children: node.children}]).length > 0) {
        runs.push(...inlineRuns(node.children));
        continue;
      }
      const text = node.children.map((child) => child.type === 'text' ? child.text : child.type === 'math' ? child.tex : '').join('');
      runs.push(new ExternalHyperlink({ link: href, children: [new TextRun({ text, style: 'Hyperlink' })] }));
    }
  }
  return runs;
}

function paragraph(text: string): Paragraph {
  return new Paragraph({ children: [new TextRun(text)] });
}

function blockParagraph(block: BlockNode): Paragraph[] {
  switch (block.type) {
    case 'paragraph': return [new Paragraph({ children: inlineRuns(block.children), spacing: { after: 160 } })];
    case 'heading': {
      const levels = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
      return [new Paragraph({ heading: levels[block.level - 1], children: inlineRuns(block.children), spacing: { before: 260, after: 120 } })];
    }
    case 'code': return [new Paragraph({
      children: [new TextRun({ text: block.code, font: 'Consolas', size: 19, color: 'EAEAEA' })],
      shading: { type: ShadingType.CLEAR, fill: '202124' },
      spacing: { before: 100, after: 160 },
      indent: { left: 180, right: 180 },
    })];
    case 'quote': if (imageNodes(block.children).length) return block.children.flatMap(blockParagraph);
      return [new Paragraph({
      children: [new TextRun({ text: plainTextFromBlocks(block.children), italics: true, color: '666666' })],
      indent: { left: 360 },
      border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'AAAAAA', space: 8 } },
      spacing: { before: 100, after: 100 },
    })];
    case 'list': return block.items.flatMap((item, index) => {
      if (imageNodes(item).length) return item.flatMap(blockParagraph);
      const text = plainTextFromBlocks(item);
      return block.ordered
        ? new Paragraph({ children: [new TextRun({ text: `${index + 1}. ${text}` })], indent: { left: 360 }, spacing: { after: 80 } })
        : new Paragraph({ children: [new TextRun({ text })], bullet: { level: 0 }, indent: { left: 360 }, spacing: { after: 80 } });
    });
    case 'table': return [paragraph(block.rows.map((row) => row.map((cell) => cell.map((n) => n.type === 'text' ? n.text : n.type === 'math' ? n.tex : '').join('')).join('  |  ')).join('\n'))];
    case 'image': return [new Paragraph({ children: [picture(block)], spacing: { after: 140 } })];
    case 'math': return [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: block.tex, italics: true })], spacing: { before: 120, after: 120 } })];
    case 'svg': return [paragraph('[Diagram]')];
    case 'interactive': return [paragraph(plainTextFromBlocks([block]))];
    case 'rule': return [new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'D9D9D9' } } })];
  }
}

function tableParagraph(block: Extract<BlockNode, { type: 'table' }>): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: block.rows.map((row) => new TableRow({
      children: row.map((cell) => new TableCell({
        children: [new Paragraph({ children: inlineRuns(cell) })],
        margins: { top: 90, bottom: 90, left: 120, right: 120 },
      })),
    })),
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: 'D9D9D9' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D9D9D9' },
      left: { style: BorderStyle.SINGLE, size: 1, color: 'D9D9D9' },
      right: { style: BorderStyle.SINGLE, size: 1, color: 'D9D9D9' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'D9D9D9' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'D9D9D9' },
    },
  });
}

function renderBlocks(blocks: BlockNode[]): Array<Paragraph | Table> {
  const output: Array<Paragraph | Table> = [];
  for (const block of blocks) {
    if (block.type === 'table') output.push(tableParagraph(block));
    else output.push(...blockParagraph(block));
  }
  return output;
}

export async function buildDocx(document: ConversationDocument): Promise<Blob> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(document.title)], spacing: { after: 220 } }),
    new Paragraph({ children: [new TextRun({ text: `Exported from ChatGPT · ${new Date(document.capturedAt).toLocaleString()}`, color: '777777', size: 18 })], spacing: { after: 360 } }),
  ];
  for (const message of document.messages) {
    children.push(new Paragraph({
      heading: HeadingLevel.HEADING_3,
      children: [new TextRun(message.role === 'user' ? 'You' : 'ChatGPT')],
      spacing: { before: 220, after: 100 },
    }));
    children.push(...renderBlocks(message.blocks));
  }
  const doc = new Document({ sections: [{ properties: {}, children }] });
  return Packer.toBlob(doc);
}