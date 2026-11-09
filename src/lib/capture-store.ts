// Keeps an unsaved photo draft on the phone (IndexedDB), so it survives Android closing the browser while the
// camera is open ("Unable to complete previous operation due to low memory"). Per shop, operation and person.
// Everything here is best effort: if storage is blocked or full, the app works as before.
import type { CapturePhoto } from './chemist-capture';
export type StoredPhoto = { id: string; side: string; file: File };
// Optional fields keep drafts saved by earlier versions readable.
export type StoredDraft<D> = { id: string; details: D; local: StoredPhoto[]; photos?: CapturePhoto[]; step?: 'photos' | 'details'; pickingAt: number | null; savedAt: number };

/** Separate IDB connections must still finish in order: a delayed write must never undo a clear/reset. */
export class DraftStoreQueue {
  private pending = new Map<string, Promise<unknown>>();
  run<T>(key: string, operation: () => Promise<T>): Promise<T> {
    const previous = this.pending.get(key) ?? Promise.resolve();
    const result = previous.catch(() => undefined).then(operation);
    const settled = result.then(() => undefined, () => undefined);
    this.pending.set(key, settled);
    void settled.then(() => { if (this.pending.get(key) === settled) this.pending.delete(key); });
    return result;
  }
}
const operations = new DraftStoreQueue();

const DB = "rxf-capture";
const STORE = "drafts";
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

function open(): Promise<IDBDatabase | null> {
  return new Promise((ok) => {
    try {
      if (typeof indexedDB === "undefined") return ok(null);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch {
      ok(null);
    }
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | null> {
  const db = await open();
  if (!db) return null;
  return new Promise((ok) => {
    try {
      const t = db.transaction(STORE, mode);
      const req = fn(t.objectStore(STORE));
      t.oncomplete = () => { ok(req ? (req.result as T) : null); db.close(); };
      t.onerror = t.onabort = () => { ok(null); db.close(); };
    } catch {
      db.close();
      ok(null);
    }
  });
}
export const captureKey = (biz: string, kind: string, user: string) => `${user}:${biz}:${kind}`;
export async function loadDraft<D>(key: string): Promise<StoredDraft<D> | null> {
  const v = await operations.run(key, () => tx<StoredDraft<D>>("readonly", (s) => s.get(key)));
  if (!v || Date.now() - v.savedAt > MAX_AGE_MS) return null;
  return v;
}
export async function saveDraftLocal<D>(key: string, v: Omit<StoredDraft<D>, "savedAt">): Promise<boolean> {
  const snapshot = { ...v, savedAt: Date.now() };
  return (await operations.run(key, () => tx("readwrite", (s) => s.put(snapshot, key)))) !== null;
}
export async function clearDraftLocal(key: string): Promise<void> {
  await operations.run(key, () => tx("readwrite", (s) => s.delete(key)));
}
/** A picker opened in the last 10 minutes and no photo came back = the browser was restarted meanwhile. */
export function wasInterrupted(pickingAt: number | null, now = Date.now()): boolean {
  return pickingAt != null && now - pickingAt < 10 * 60 * 1000;
}
