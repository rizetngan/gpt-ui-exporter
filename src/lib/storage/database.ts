import type { ConversationDocument } from '../document/types';

const DB_NAME = 'gpt-ui-exporter';
const STORE = 'documents';
const DB_VERSION = 2;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local document storage.'));
  });
}

export async function saveDocument(document: ConversationDocument): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite');
    transaction.objectStore(STORE).put(document);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Could not save document.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Document save was cancelled.'));
  });
  db.close();
}

export async function getDocument(id: string): Promise<ConversationDocument | undefined> {
  const db = await openDatabase();
  const result = await new Promise<ConversationDocument | undefined>((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(id);
    request.onsuccess = () => {
      const stored = request.result as (ConversationDocument & { schemaVersion?: number }) | undefined;
      resolve(stored ? { ...stored, schemaVersion: 2, interactiveCaptured: stored.interactiveCaptured ?? false } : undefined);
    };
    request.onerror = () => reject(request.error ?? new Error('Could not read document.'));
  });
  db.close();
  return result;
}