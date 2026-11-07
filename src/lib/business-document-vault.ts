export type BusinessDocumentKind = "purchase" | "sale" | "bank" | "other";

export type BusinessDocument = {
  id: string;
  ownerId: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  documentDate: string;
  kind: BusinessDocumentKind;
  party: string;
  category: string;
  amount: number | null;
  amountConfirmed: boolean;
  extractedText: string;
  file: Blob;
};

export type DocumentQueryResult = {
  answer: string;
  records: BusinessDocument[];
  total: number | null;
  unconfirmedAmounts: number;
};

export const MAX_BATCH_FILES = 20;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
const DB_NAME = "rx-fingertip-business-documents";
const DB_VERSION = 1;
const STORE = "documents";

export function validateBusinessDocument(file: Pick<File, "type" | "size">): boolean {
  return file.size > 0 && file.size <= MAX_FILE_BYTES &&
    (file.type === "application/pdf" || file.type.startsWith("image/"));
}

export function createBusinessDocument(ownerId: string, file: File, now = Date.now()): BusinessDocument {
  if (!ownerId.trim() || !validateBusinessDocument(file)) throw new Error("document_invalid");
  return {
    id: crypto.randomUUID(), ownerId, fileName: file.name.slice(0, 240), mimeType: file.type,
    size: file.size, uploadedAt: new Date(now).toISOString(), documentDate: "",
    kind: "other", party: "", category: "", amount: null, amountConfirmed: false,
    extractedText: "", file,
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("local_storage_unavailable")); return; }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("ownerId", "ownerId", { unique: false });
        store.createIndex("uploadedAt", "uploadedAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("local_storage_unavailable"));
    request.onblocked = () => reject(new Error("local_storage_busy"));
  });
}

export async function listBusinessDocuments(ownerId: string): Promise<BusinessDocument[]> {
  const db = await openDb();
  try {
    const rows = await new Promise<BusinessDocument[]>((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).index("ownerId").getAll(ownerId);
      request.onsuccess = () => resolve(request.result as BusinessDocument[]);
      request.onerror = () => reject(request.error ?? new Error("local_read_failed"));
    });
    return rows.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  } finally { db.close(); }
}

export async function saveBusinessDocument(document: BusinessDocument): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const request = tx.objectStore(STORE).put(document);
      request.onerror = () => reject(request.error ?? new Error("local_save_failed"));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("local_save_failed"));
      tx.onabort = () => reject(new Error("local_save_failed"));
    });
  } finally { db.close(); }
}

export async function deleteBusinessDocument(ownerId: string, id: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite"), store = tx.objectStore(STORE), get = store.get(id);
      get.onsuccess = () => {
        const found = get.result as BusinessDocument | undefined;
        if (found?.ownerId === ownerId) store.delete(id);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("local_delete_failed"));
      tx.onabort = () => reject(new Error("local_delete_failed"));
    });
  } finally { db.close(); }
}

export function suggestTotalFromOcr(text: string): number | null {
  for (const line of text.split(/\r?\n/)) {
    if (!/\b(grand\s+total|invoice\s+total|net\s+amount|amount\s+payable|total\s+payable|total)\b/i.test(line)) continue;
    const matches = line.match(/(?:₹|rs\.?\s*)?\s*\d[\d,]*(?:\.\d{1,2})?/gi) ?? [];
    const candidate = matches.map(x => Number(x.replace(/[^\d.]/g, ""))).filter(Number.isFinite).at(-1);
    if (candidate !== undefined && candidate >= 0 && candidate < 1_000_000_000) return Math.round(candidate * 100) / 100;
  }
  return null;
}

function istMonth(iso: string): string {
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(d) : "";
}

function isCurrentIstMonth(iso: string, now: number): boolean {
  const current = istMonth(new Date(now).toISOString());
  return istMonth(iso) === current;
}

function searchable(document: BusinessDocument): string {
  return `${document.fileName} ${document.party} ${document.category} ${document.extractedText}`.toLocaleLowerCase();
}

/** Deterministic retrieval: amounts are summed only after a person confirms them. */
export function answerDocumentQuestion(
  documents: BusinessDocument[], question: string, now = Date.now(),
): DocumentQueryResult {
  const q = question.trim().toLocaleLowerCase();
  if (!q) return { answer: "Type a question or search word.", records: [], total: null, unconfirmedAmounts: 0 };
  const asksTotal = /\b(total|totals|sum|how much|amount)\b/.test(q);
  const asksPurchase = /\b(purchase|purchases|bought|buying)\b/.test(q);
  const asksSale = /\b(sale|sales|sold)\b/.test(q);
  const asksBank = /\b(bank|deposit|deposits|withdrawal|transaction|transactions)\b/.test(q);
  const thisMonth = /\b(this month|current month)\b/.test(q);
  const partyMatch = q.match(/\b(?:from|by|supplier|vendor|party)\s+(.+?)(?=\s+(?:this month|current month|this year|last month)\b|$)/);
  const party = partyMatch?.[1]?.replace(/[?.!,]+$/g, "").replace(/\s+party$/i, "").trim() ?? "";
  const words = q.replace(/\b(total|totals|sum|how much|amount|show|find|list|details|all|my|the|from|by|supplier|vendor|party|purchase|purchases|bought|buying|sale|sales|sold|bank|deposit|deposits|withdrawal|transaction|transactions|this month|current month|this year|last month)\b/g, " ")
    .replace(/[?.,]/g, " ").split(/\s+/).filter(x => x.length > 1);

  let selected = documents.filter(d => {
    if (asksPurchase && d.kind !== "purchase") return false;
    if (asksSale && d.kind !== "sale") return false;
    if (asksBank && d.kind !== "bank") return false;
    if (party && !d.party.toLocaleLowerCase().includes(party)) return false;
    if (thisMonth && (!d.documentDate || !isCurrentIstMonth(d.documentDate, now))) return false;
    if (words.length && !words.every(w => searchable(d).includes(w))) return false;
    return true;
  });
  selected = selected.sort((a, b) => (b.documentDate || b.uploadedAt).localeCompare(a.documentDate || a.uploadedAt));
  if (!selected.length) return { answer: "No matching saved documents found. Try the supplier name, category, or month.", records: [], total: asksTotal ? 0 : null, unconfirmedAmounts: 0 };
  if (!asksTotal) return { answer: `${selected.length} matching document${selected.length === 1 ? "" : "s"}. Open each original to check its details.`, records: selected, total: null, unconfirmedAmounts: 0 };
  const confirmed = selected.filter(d => d.amountConfirmed && d.amount !== null && Number.isFinite(d.amount));
  const unconfirmedAmounts = selected.length - confirmed.length;
  const total = Math.round(confirmed.reduce((sum, d) => sum + (d.amount ?? 0), 0) * 100) / 100;
  const caveat = unconfirmedAmounts ? ` ${unconfirmedAmounts} matching document${unconfirmedAmounts === 1 ? "" : "s"} need amount confirmation and are not included.` : "";
  return { answer: `Confirmed total: ₹${total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.${caveat}`, records: selected, total, unconfirmedAmounts };
}
