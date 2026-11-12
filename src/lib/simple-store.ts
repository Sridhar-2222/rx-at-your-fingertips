import type { SimpleKind, SimpleLine, StockRead, UploadState } from "./simple";
export type SimplePhoto = { id: string; file: File; upload: UploadState; path?: string; lines?: SimpleLine[]; stock?: StockRead; saved?: boolean; quality?: boolean };
export type SimpleJob = { id: string; kind: SimpleKind; photos: SimplePhoto[]; distributor: string; orders: { request: string; id?: string; photoIds: string[]; items: { product_name: string; qty: number }[]; attached?: boolean }[] };
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => { const r = indexedDB.open("rxf-simple", 1); r.onupgradeneeded = () => r.result.createObjectStore("jobs"); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(new Error("local_storage")); });
}
export async function localJob(key: string, value?: SimpleJob): Promise<SimpleJob | null> {
  const db = await open();
  try { return await new Promise((resolve, reject) => {
    const tx = db.transaction("jobs", value ? "readwrite" : "readonly");
    const r = value ? tx.objectStore("jobs").put(value, key) : tx.objectStore("jobs").get(key);
    tx.oncomplete = () => resolve(value ?? r.result ?? null); tx.onerror = tx.onabort = () => reject(new Error("local_storage"));
  }); } finally { db.close(); }
}