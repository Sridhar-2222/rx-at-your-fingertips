// Universal uploads that stay on the phone (owner, 9 Nov 2026: "leave memory issues to customers on mobile",
// "universal uploads enabled"). Any file (photo, PDF, Excel, Word, WhatsApp file) is kept in this phone's own
// storage (IndexedDB), never uploaded; the cloud keeps text records only. Shared from the phone with the phone's
// Share list (WhatsApp, Google Drive backup). One shelf per person + business, so two accounts never mix.

export type Paper = { id: string; shelf: string; name: string; type: string; size: number; added: number; blob: Blob };
export type PaperInfo = Omit<Paper, "blob">;

const DB = "fingertip-papers";
let opened: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  if (!opened) opened = new Promise((ok, bad) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore("papers", { keyPath: "id" }); s.createIndex("shelf", "shelf"); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { opened = null; bad(r.error ?? new Error("storage_blocked")); };
  });
  return opened;
}
function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((d) => new Promise<T>((ok, bad) => {
    const t = d.transaction("papers", mode);
    const req = run(t.objectStore("papers"));
    t.oncomplete = () => ok(req.result);
    t.onerror = () => bad(t.error ?? new Error("storage_failed"));
    t.onabort = () => bad(t.error ?? new Error("storage_full"));
  }));
}

export const shelfFor = (userId: string, scope: string) => `${userId}:${scope}`;

export async function addPapers(shelf: string, files: File[]): Promise<number> {
  let n = 0;
  for (const f of files) {
    const id = crypto.randomUUID();
    await tx("readwrite", (s) => s.put({ id, shelf, name: f.name || "file", type: f.type || "application/octet-stream", size: f.size, added: Date.now(), blob: f } satisfies Paper));
    n++;
  }
  return n;
}
export async function listPapers(shelf: string): Promise<PaperInfo[]> {
  const all = await tx<Paper[]>("readonly", (s) => s.index("shelf").getAll(shelf));
  return all.map(({ blob: _b, ...rest }) => rest).sort((a, b) => b.added - a.added);
}
export const getPaper = (id: string) => tx<Paper | undefined>("readonly", (s) => s.get(id));
export const removePaper = (id: string) => tx("readwrite", (s) => s.delete(id));

/** How much this phone is holding for a shelf (shown so people can move old papers to Google Drive). */
export const shelfBytes = (papers: PaperInfo[]) => papers.reduce((a, p) => a + p.size, 0);
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
/** A short label for the file kind, from its type or name. */
export function kindOf(p: Pick<PaperInfo, "type" | "name">): "photo" | "pdf" | "sheet" | "doc" | "file" {
  const t = p.type.toLowerCase(), n = p.name.toLowerCase();
  if (t.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/.test(n)) return "photo";
  if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (/sheet|excel|csv/.test(t) || /\.(xlsx?|csv)$/.test(n)) return "sheet";
  if (/word|msword|text\//.test(t) || /\.(docx?|txt)$/.test(n)) return "doc";
  return "file";
}
