// Universal uploads that stay on the phone (owner, 9 Nov 2026: "leave memory issues to customers on mobile",
// "universal uploads enabled"). Any file (photo, PDF, Excel, Word, WhatsApp file) is kept in this phone's own
// storage (IndexedDB), never uploaded; the cloud keeps text records only. Shared from the phone with the phone's
// Share list (WhatsApp, Google Drive backup). One shelf per person + business, so two accounts never mix.

export type Paper = { id: string; shelf: string; name: string; type: string; size: number; added: number; blob: Blob; category?: string; note?: string };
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

// ---- Malware safety (owner question, 9 Nov 2026) --------------------------------------------------------------
// 1. Programs and script files are never kept (an .apk or .exe forwarded on WhatsApp must not sit in the app).
// 2. Only plain, safe kinds open INSIDE the app (photos, PDF, plain text). Anything else (Word, Excel, zip…) goes
//    to the phone's Share list for its own app to open. A web page (.html) or .svg opened from a blob would run
//    inside this site, next to the sign-in, so those are blocked entirely.
const BLOCKED_EXT = /\.(apk|aab|xapk|apks|exe|msi|bat|cmd|com|scr|pif|cpl|dll|jar|js|mjs|vbs|vbe|wsf|ps1|psm1|sh|bash|py|php|pl|rb|html?|xhtml|xht|shtml|svgz?|xml|xsl|hta|mht|mhtml|lnk|reg|iso|img|dmg|appimage|deb|rpm)$/i;
const BLOCKED_TYPE = /(javascript|ecmascript|x-msdownload|x-msdos|x-executable|x-sh|x-python|html|svg|xml|android\.package-archive|java-archive|x-ms-installer)/i;
export function isBlockedFile(f: { name: string; type: string }): boolean {
  return BLOCKED_EXT.test(f.name.trim()) || BLOCKED_TYPE.test(f.type);
}
/** The type a file may be opened with inside the app, or null = share only (opened by another app). */
export function safeOpenType(p: { name: string; type: string }): string | null {
  if (isBlockedFile(p)) return null;
  const n = p.name.toLowerCase(), t = p.type.toLowerCase();
  if (/^image\/(jpeg|png|webp|gif|heic|heif)$/.test(t) || /\.(jpe?g|png|webp|gif|heic|heif)$/.test(n)) return t.startsWith("image/") ? t : "image/jpeg";
  if (t === "application/pdf" || n.endsWith(".pdf")) return "application/pdf";
  if (t === "text/plain" || n.endsWith(".txt")) return "text/plain";
  return null;
}

/** Video or audio that may PLAY inside the app (in a <video>/<audio> element, never opened as a page), or null. */
export function playType(p: { name: string; type: string }): { type: string; media: "video" | "audio" } | null {
  if (isBlockedFile(p)) return null;
  const n = p.name.toLowerCase(), t = p.type.toLowerCase();
  if (/^video\/(mp4|webm|3gpp|quicktime|x-m4v)$/.test(t)) return { type: t, media: "video" };
  if (!t.startsWith("audio/") && /\.(mp4|m4v|webm|3gp|mov)$/.test(n)) return { type: n.endsWith(".webm") ? "video/webm" : n.endsWith(".3gp") ? "video/3gpp" : n.endsWith(".mov") ? "video/quicktime" : "video/mp4", media: "video" };
  if (/^audio\/(ogg|opus|mpeg|mp4|aac|amr|webm|x-m4a)$/.test(t)) return { type: t, media: "audio" };
  if (/\.(opus|ogg|mp3|m4a|aac|amr)$/.test(n)) return { type: n.endsWith(".mp3") ? "audio/mpeg" : n.endsWith(".m4a") ? "audio/mp4" : n.endsWith(".aac") ? "audio/aac" : n.endsWith(".amr") ? "audio/amr" : "audio/ogg", media: "audio" };
  return null;
}

/** Keeps the safe files; returns how many were kept and the names refused. */
export async function addPapers(shelf: string, files: File[], meta: { category?: string; note?: string } = {}): Promise<{ kept: number; refused: string[]; ids: string[] }> {
  let kept = 0;
  const refused: string[] = [];
  const ids: string[] = [];
  for (const f of files) {
    if (isBlockedFile(f)) { refused.push(f.name || "file"); continue; }
    const id = crypto.randomUUID();
    await tx("readwrite", (s) => s.put({ id, shelf, name: f.name || "file", type: f.type || "application/octet-stream", size: f.size, added: Date.now(), blob: f, ...(meta.category ? { category: meta.category } : {}), ...(meta.note?.trim() ? { note: meta.note.trim().slice(0, 2000) } : {}) } satisfies Paper));
    kept++; ids.push(id);
  }
  return { kept, refused, ids };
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
export function kindOf(p: Pick<PaperInfo, "type" | "name">): "photo" | "video" | "pdf" | "sheet" | "doc" | "file" {
  const t = p.type.toLowerCase(), n = p.name.toLowerCase();
  if (t.startsWith("video/") || /\.(mp4|m4v|webm|3gp|mov)$/.test(n)) return "video";
  if (t.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/.test(n)) return "photo";
  if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (/sheet|excel|csv/.test(t) || /\.(xlsx?|csv)$/.test(n)) return "sheet";
  if (/word|msword|text\//.test(t) || /\.(docx?|txt)$/.test(n)) return "doc";
  return "file";
}
