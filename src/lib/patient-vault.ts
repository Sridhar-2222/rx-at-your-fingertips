import { isIsoDate, istDay, todayIst } from "./iso-date";
import { vaultFileOk } from "./modules";

export type VaultRecord = { id: string; title: string; kind: string; record_date: string | null; file_path: string; created_at: string };
export const vaultConsentKey = (user: string) => `rxf-vault-private-consent:v1:${user}`;
export function readVaultConsent(storage: Pick<Storage, "getItem">, user: string): boolean {
  try { return storage.getItem(vaultConsentKey(user)) === "yes"; } catch { return false; }
}
export function writeVaultConsent(storage: Pick<Storage, "setItem" | "removeItem">, user: string, consent: boolean) {
  try { if (consent) storage.setItem(vaultConsentKey(user), "yes"); else storage.removeItem(vaultConsentKey(user)); } catch { /* consent still works for this visit */ }
}
export function validDocumentDate(date: string, now = Date.now()): boolean { return date === "" || (isIsoDate(date) && date <= todayIst(now)); }
export function recordMonth(r: Pick<VaultRecord, "record_date" | "created_at">) {
  const document = isIsoDate(r.record_date);
  const day = document ? r.record_date : istDay(r.created_at);
  return { key: day?.slice(0, 7) ?? "unknown", month: day ? Number(day.slice(5, 7)) : 0, document };
}
export function writtenMonth(key: string, lang: "en" | "te") {
  return /^\d{4}-\d{2}$/.test(key) ? new Intl.DateTimeFormat(lang === "te" ? "te-IN" : "en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`)) : "";
}
export const monthTone = (month: number) => month === 9 ? "september" : month === 10 ? "october" : month === 11 ? "november" : ["teal", "green", "plum", "teal"][Math.max(0, month - 1) % 4] ?? "teal";
export function automaticTitle(typeLabel: string, now: number): string {
  return `${typeLabel} · ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(now)}`.slice(0, 120);
}
/** Content-derived UUID prevents the same file from producing duplicate rows even on retry/reload. No hash is stored locally. */
export async function vaultIdentity(user: string, bytes: ArrayBuffer) {
  const prefix = new TextEncoder().encode(`patient-vault:v1:${user}:`);
  const input = new Uint8Array(prefix.length + bytes.byteLength); input.set(prefix); input.set(new Uint8Array(bytes), prefix.length);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
  hash[6] = ((hash[6] ?? 0) & 15) | 80; hash[8] = ((hash[8] ?? 0) & 63) | 128;
  const h = [...hash.slice(0, 16)].map(b => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
export type UploadStage = "preparing" | "uploading" | "recording";
export type UploadJob = { user: string; file: File; kind: "prescription" | "report"; title: string; date: string; consent: boolean; now: number };
export type VaultUploadDeps = {
  active: () => boolean;
  authorize: () => Promise<string | null>;
  prepare: (file: File) => Promise<File>;
  find: (id: string) => Promise<VaultRecord | null>;
  upload: (path: string, file: File) => Promise<void>;
  insert: (record: { id: string; user_id: string; title: string; kind: string; record_date: string | null; file_path: string; consent_at: string }) => Promise<void>;
  remove: (path: string) => Promise<void>;
  stage: (stage: UploadStage) => void;
};
export class VaultUploadError extends Error { constructor(readonly code: "consent" | "file" | "date" | "scope" | "cleanup" | "uncertain") { super(code); } }
export async function uploadVault(job: UploadJob, d: VaultUploadDeps): Promise<"saved" | "existing"> {
  const check = async () => { if (!d.active() || await d.authorize() !== job.user || !d.active()) throw new VaultUploadError("scope"); };
  if (!job.consent) throw new VaultUploadError("consent");
  if (!vaultFileOk(job.file)) throw new VaultUploadError("file");
  if (!validDocumentDate(job.date, job.now)) throw new VaultUploadError("date");
  await check(); d.stage("preparing");
  const id = await vaultIdentity(job.user, await job.file.arrayBuffer());
  await check();
  if (await d.find(id)) return "existing";
  const file = await d.prepare(job.file);
  await check();
  const ext = ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" } as Record<string, string>)[file.type];
  if (!ext || !vaultFileOk(file)) throw new VaultUploadError("file");
  const path = `${job.user}/${id}.${ext}`;
  d.stage("uploading"); await d.upload(path, file);
  try { await check(); } catch (error) { try { await d.remove(path); } catch { throw new VaultUploadError("cleanup"); } throw error; }
  d.stage("recording");
  try {
    await d.insert({ id, user_id: job.user, title: job.title, kind: job.kind, record_date: job.date || null, file_path: path, consent_at: new Date(job.now).toISOString() });
  } catch (error) {
    // A lost response can hide a committed insert. Reconcile before deleting any uploaded file.
    let found: VaultRecord | null;
    try { await check(); found = await d.find(id); } catch { throw new VaultUploadError("uncertain"); }
    if (found) return "existing";
    try { await d.remove(path); } catch { throw new VaultUploadError("cleanup"); }
    throw error;
  }
  return "saved";
}
/** Synchronous lock covers selection/consent double events; invalidate drops late UI results on unmount/scope changes. */
export function createVaultRun() {
  let token = 0, busy = false, alive = true;
  return {
    start: () => { if (busy || !alive) return null; busy = true; return ++token; },
    accepts: (run: number) => alive && run === token,
    finish: (run: number) => { if (run === token) busy = false; },
    invalidate: () => { alive = false; token++; busy = false; },
  };
}