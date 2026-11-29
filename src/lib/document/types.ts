export type MessageRole = 'user' | 'assistant' | 'system';

export interface TextInline {
  type: 'text';
  text: string;
  marks?: Array<'bold' | 'italic' | 'strike' | 'code'>;
}

export interface LinkInline {
  type: 'link';
  href: string;
  children: InlineNode[];
}

export interface ImageInline {
  type: 'image';
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface MathInline {
  type: 'math';
  tex: string;
}

export type InlineNode = TextInline | LinkInline | ImageInline | MathInline;

export interface ParagraphBlock {
  type: 'paragraph';
  children: InlineNode[];
}

export interface HeadingBlock {
  type: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: InlineNode[];
}

export interface ListBlock {
  type: 'list';
  ordered: boolean;
  items: BlockNode[][];
}

export interface CodeBlock {
  type: 'code';
  language?: string;
  code: string;
}

export interface QuoteBlock {
  type: 'quote';
  children: BlockNode[];
}

export interface TableBlock {
  type: 'table';
  rows: Array<Array<InlineNode[]>>;
}

export interface ImageBlock extends ImageInline {}

export interface MathBlock {
  type: 'math';
  tex: string;
  display: boolean;
}

export interface SvgBlock {
  type: 'svg';
  markup: string;
}

export interface RuleBlock {
  type: 'rule';
}

export interface InteractiveBlock {
  type: 'interactive';
  mode: 'artifact' | 'native' | 'snapshot';
  title: string;
  /** Original artifact source. It is only rendered inside an opaque-origin sandboxed iframe. */
  html: string;
  /** Sanitized visual fallback used by print and non-interactive document formats. */
  snapshotHtml: string;
  text: string;
  width?: number;
  height?: number;
  baseUrl?: string;
  warnings?: string[];
}

export type BlockNode =
  | ParagraphBlock | HeadingBlock | ListBlock | CodeBlock | QuoteBlock
  | TableBlock | ImageBlock | MathBlock | SvgBlock | RuleBlock | InteractiveBlock;

export interface ChatMessage {
  id: string;
  role: MessageRole;
  blocks: BlockNode[];
  model?: string;
  createdAt?: string;
}

export interface ConversationDocument {
  schemaVersion: 2;
  id: string;
  title: string;
  sourceUrl: string;
  capturedAt: string;
  theme: 'light' | 'dark';
  messages: ChatMessage[];
  warnings: string[];
  imagesCaptured?: boolean;
  interactiveCaptured?: boolean;
}

export interface CaptureProgress {
  phase: 'waiting' | 'scanning' | 'complete';
  found: number;
  scanned: number;
  detail: string;
}
