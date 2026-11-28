import type { ConversationDocument } from './types';

export type SelectionAction = 'all' | 'assistant' | 'invert';

export function selectMessages(document: ConversationDocument, current: ReadonlySet<number>, action: SelectionAction): Set<number> {
  return new Set(document.messages.flatMap((message, index) =>
    action === 'all' || (action === 'assistant' && message.role === 'assistant')
      || (action === 'invert' && !current.has(index)) ? [index] : [],
  ));
}

export function selectedDocument(document: ConversationDocument, selection: ReadonlySet<number>): ConversationDocument {
  return { ...document, messages: document.messages.filter((_, index) => selection.has(index)) };
}
