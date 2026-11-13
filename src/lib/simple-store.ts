// Shortage photos waiting to be sent stay on this phone (IndexedDB) until the order is placed, so a failed
// upload never loses the photo; "Send again" resends the same photo with the same request id (no duplicate order).
/** order/sent are set once the order is placed but the photo is not yet attached: retry then only attaches. */
export type PendingShortage = { id: string; shop: string; file: Blob; distributor?: string; order?: string; sent?: number };
const DB = "rxf-simple", STORE = "pending";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 2);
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
const key = (user: string, shop: string) => `${user}:${shop}`;
export const keepPending = (user: string, p: PendingShortage) => run<IDBValidKey>("readwrite", (s) => s.put(p, key(user, p.shop)));
export const loadPending = (user: string, shop: string) => run<PendingShortage | undefined>("readonly", (s) => s.get(key(user, shop)));
export const clearPending = (user: string, shop: string) => run<undefined>("readwrite", (s) => s.delete(key(user, shop)));
