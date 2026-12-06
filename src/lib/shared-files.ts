// Files shared INTO Rx Fingertip from the phone's Share menu (Google Drive, Photos, WhatsApp, Gallery...).
// The service worker (public/sw.js) receives the shared files and keeps them in this browser-only IndexedDB store
// for one hour. Nothing is uploaded until the person picks a destination and confirms there.
import { DOCUMENT_TYPES, normalizeUpload, uploadMime } from "./document-upload";

export const SHARE_DB = "rxf-share";
export const SHARE_STORE = "files";
export const SHARE_TTL_MS = 60 * 60 * 1000;
export const SHARE_MAX_FILES = 100;
export const SHARE_MAX_BYTES = 20 * 1024 * 1024;
export const SHARE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export const SHARE_ALLOWED_TYPES = [...SHARE_IMAGE_TYPES, ...DOCUMENT_TYPES];

export type SharedFile = { id: number; at: number; file: File };

type T = { en: string; te: string };
export type ShareDestination = { to: "/my-health" | "/photo-batch" | "/purchase-invoice" | "/sales-bill"; title: T; hint: T };

/** True when a stored file is still inside its one-hour window. */
export function isFresh(at: number, now: number): boolean {
  return Number.isFinite(at) && now - at >= 0 && now - at < SHARE_TTL_MS;
}

/** Only photos and the supported document types may be kept; size and MIME are checked after Android MIME repair. */
export function shareFileOk(file: { type: string; name?: string; size: number }): boolean {
  if (!(file.size > 0 && file.size <= SHARE_MAX_BYTES)) return false;
  return SHARE_ALLOWED_TYPES.includes(uploadMime(file));
}

/** Where a shared file can go, by account type. Unknown or other roles get nothing yet (the files stay for an hour). */
export function destinationsFor(accountType: string | null | undefined): ShareDestination[] {
  if (accountType === "patient") {
    return [
      {
        to: "/my-health",
        title: { en: "My records (Bharose Store)", te: "నా రికార్డులు (భరోసే స్టోర్)" },
        hint: { en: "Prescription or report", te: "ప్రిస్క్రిప్షన్ లేదా రిపోర్ట్" },
      },
    ];
  }
  if (accountType === "chemist") {
    return [
      {
        to: "/photo-batch",
        title: { en: "Product photos (batch)", te: "ఉత్పత్తి ఫోటోలు (బ్యాచ్)" },
        hint: { en: "Many product photos at once, from Google Photos, WhatsApp, Gallery or Files", te: "Google Photos, WhatsApp, గ్యాలరీ లేదా ఫైల్స్ నుండి చాలా ఉత్పత్తి ఫోటోలు ఒకేసారి" },
      },
      {
        to: "/purchase-invoice",
        title: { en: "Purchase invoice", te: "కొనుగోలు ఇన్వాయిస్" },
        hint: { en: "Bills from your distributor", te: "మీ డిస్ట్రిబ్యూటర్ బిల్లులు" },
      },
      {
        to: "/sales-bill",
        title: { en: "Sales bill", te: "అమ్మకం బిల్లు" },
        hint: { en: "Handwritten or printed bills", te: "చేతిరాత లేదా ప్రింట్ బిల్లులు" },
      },
    ];
  }
  return [];
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no_indexeddb"));
    const req = indexedDB.open(SHARE_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(SHARE_STORE)) req.result.createObjectStore(SHARE_STORE, { keyPath: "id", autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("idb_open"));
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("idb_tx"));
    tx.onabort = () => reject(tx.error ?? new Error("idb_abort"));
  });
}

type Row = { id: number; at: number; name: string; type: string; lastModified: number; blob: Blob };

/** Fresh shared files, oldest first. Expired or unusable rows are deleted on the way. Any storage failure gives an empty list. */
export async function listShared(now = Date.now()): Promise<SharedFile[]> {
  try {
    const db = await open();
    try {
      const rows = await new Promise<Row[]>((resolve, reject) => {
        const req = db.transaction(SHARE_STORE, "readonly").objectStore(SHARE_STORE).getAll();
        req.onsuccess = () => resolve(req.result as Row[]);
        req.onerror = () => reject(req.error);
      });
      const keep: SharedFile[] = [];
      const drop: number[] = [];
      for (const r of rows) {
        if (!isFresh(r.at, now) || !(r.blob instanceof Blob)) {
          drop.push(r.id);
          continue;
        }
        const file = normalizeUpload(new File([r.blob], r.name || "shared-file", { type: r.type, lastModified: r.lastModified || r.at }));
        if (!shareFileOk(file)) {
          drop.push(r.id);
          continue;
        }
        keep.push({ id: r.id, at: r.at, file });
      }
      if (drop.length) await removeShared(drop);
      return keep.sort((a, b) => a.at - b.at || a.id - b.id).slice(0, SHARE_MAX_FILES);
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

/** Deletes the given rows. Failure is silent: the one-hour expiry cleans up anyway. */
export async function removeShared(ids: number[]): Promise<void> {
  if (!ids.length) return;
  try {
    const db = await open();
    try {
      const tx = db.transaction(SHARE_STORE, "readwrite");
      const store = tx.objectStore(SHARE_STORE);
      for (const id of ids) store.delete(id);
      await done(tx);
    } finally {
      db.close();
    }
  } catch {
    /* expires by itself */
  }
}

export async function clearShared(): Promise<void> {
  try {
    const db = await open();
    try {
      const tx = db.transaction(SHARE_STORE, "readwrite");
      tx.objectStore(SHARE_STORE).clear();
      await done(tx);
    } finally {
      db.close();
    }
  } catch {
    /* expires by itself */
  }
}
