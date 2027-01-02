// Tech Book originals: the full photo or file of each paper, on this phone only (IndexedDB), keyed by document id.
// Never uploaded. The book itself (localStorage) only keeps a small thumbnail.
const DB = "rxf-tech-book-files", STORE = "files";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(new Error("local_storage"));
  });
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result as T);
      tx.onerror = tx.onabort = () => reject(new Error("local_storage"));
    });
  } finally { db.close(); }
}
/** Resolves only once the phone has stored the whole file; rejects when it could not. */
export async function keepFile(id: string, file: Blob): Promise<void> {
  // Asks the browser not to clear this under storage pressure. It may say no; the file is still saved.
  try { void navigator.storage?.persist?.().catch(() => false); } catch { /* not supported */ }
  await run<IDBValidKey>("readwrite", (s) => s.put(file, id));
}
export const loadFile = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));
export const dropFile = (id: string) => run<undefined>("readwrite", (s) => s.delete(id));
