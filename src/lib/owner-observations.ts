import { featureFromPath } from "./features";
import { reachArea } from "./reach-home";
export const LOVABLE_OBSERVATIONS_URL = "https://lovable.dev/projects/f3e49536-7326-4203-921e-1eb222f08bb1";
export const CHATGPT_OBSERVATIONS_URL = "https://chatgpt.com/";
export const MAX_OBSERVATION_LENGTH = 20000;
export type Observation = { path: string; text: string; savedAt: string };
export type ObservationStore = Pick<Storage, "getItem" | "setItem">;
const tasks = new Set([
  "/stock-book", "/announcements", "/business-analytics", "/whatsapp-link", "/share-receive",
  "/pharmacy", "/my-health", "/my-shops", "/my-medicines", "/shop-stock", "/purchase-invoice", "/sales-bill",
  "/stock-records", "/stock-review", "/stock-report", "/stock-moves", "/stock-import", "/shortages",
  "/orders", "/patient-orders", "/rx-reading", "/directory", "/directory-admin", "/doctors", "/learn", "/welcome",
  "/stock", "/stock/checklist", "/stock/status", "/dashboards", "/demo", "/features",
]);
const rolePaths = /^\/(?:demo|roles|dashboards)\/(?:chemist|distributor|patient|hospital|doctor)$/;
/** One page per feature (see features.ts): each keeps its own notes. */
const featurePaths = /^\/feature\/(?:chemist|distributor|hospital|clinic|patient)\/[a-z0-9-]+$/;
/** Pathname only: query strings and fragments are never stored or exported. */
export function observationPath(value: string): string {
  const path = value.split(/[?#]/, 1)[0] ?? "";
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}
export function showsObservations(path: string): boolean {
  const clean = observationPath(path);
  return tasks.has(clean) || rolePaths.test(clean) || (featurePaths.test(clean) && !!featureFromPath(clean)) || (!!clean.match(/^\/reach\/([a-z0-9-]+)$/) && !!reachArea(clean.split("/")[2]));
}
export function observationsKey(userId: string | null): string {
  return userId ? `rxf-observations:v1:account:${encodeURIComponent(userId)}` : "rxf-observations:v1:guest";
}
export function readObservations(storage: ObservationStore, userId: string | null): Observation[] {
  const raw = storage.getItem(observationsKey(userId));
  if (!raw) return [];
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1 || !("notes" in data) || !Array.isArray(data.notes)) throw new Error("invalid_storage");
  const paths = new Set<string>();
  const notes: Observation[] = [];
  for (const item of data.notes) {
    if (!item || typeof item !== "object" || typeof item.path !== "string" || !showsObservations(item.path) || observationPath(item.path) !== item.path || typeof item.text !== "string" || item.text.length > MAX_OBSERVATION_LENGTH || typeof item.savedAt !== "string" || !Number.isFinite(Date.parse(item.savedAt)) || paths.has(item.path)) throw new Error("invalid_storage");
    paths.add(item.path);
    notes.push({ path: item.path, text: item.text, savedAt: item.savedAt });
  }
  return notes.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
/** Read-modify-write only this namespace; a denied write never returns success. */
export function saveObservation(storage: ObservationStore, userId: string | null, path: string, text: string, now: Date): Observation[] {
  const clean = observationPath(path);
  if (!showsObservations(clean) || text.length > MAX_OBSERVATION_LENGTH || !Number.isFinite(now.getTime())) throw new Error("invalid_note");
  const notes = readObservations(storage, userId).filter(note => note.path !== clean);
  if (text.trim()) notes.unshift({ path: clean, text, savedAt: now.toISOString() });
  const value = JSON.stringify({ version: 1, notes });
  storage.setItem(observationsKey(userId), value);
  if (storage.getItem(observationsKey(userId)) !== value) throw new Error("not_saved");
  return notes;
}
export function observationDate(iso: string, lang: "en" | "te"): string {
  return new Intl.DateTimeFormat(lang === "te" ? "te-IN" : "en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" }).format(new Date(iso)) + " IST";
}
export function formatObservations(notes: readonly Observation[], lang: "en" | "te"): string {
  return notes.filter(note => note.text.trim()).map(note => `${observationPath(note.path)}\n${observationDate(note.savedAt, lang)}\n${note.text}`).join("\n\n---\n\n");
}
export function isObservationShareCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}
