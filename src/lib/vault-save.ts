// Save to Vault (owner, 9 Nov 2026: "Create save to vault from WhatsApp and any app"). The phone's Share menu sends
// links, text and files to the Bharose AI Store app (manifest share_target -> service worker POST /vault-save ->
// /vault/save). Links and notes are kept as small text in the cloud (customer_vault.saved_items, owner only);
// files stay on the phone (lib/phone-papers.ts) with the same category and note. Everything is searchable.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type SavedItem = { id: string; kind: "link" | "note"; url: string | null; title: string | null; note: string | null; category: string; source: string | null; created_at: string };

export const CATEGORIES = ["Medicine information", "Bills & receipts", "Warranty", "Offers", "Recipes", "Learning", "Family", "Travel", "Work", "Home", "Other"] as const;

// ---- Pure helpers (tested) ----
/** The first web link in a piece of shared text ("Check this https://… ok"). */
export function extractUrl(text: string | null | undefined): string | null {
  const m = String(text ?? "").match(/https?:\/\/[^\s<>"']+/i);
  if (!m) return null;
  const u = m[0].replace(/[).,!?;:]+$/, "");
  return u.length <= 2000 ? u : null;
}
/** Which app or site a link came from, in plain words. */
export function sourceOf(url: string | null | undefined): string | null {
  if (!url) return null;
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\.|^m\./, "").toLowerCase(); } catch { return null; }
  const map: [RegExp, string][] = [
    [/(^|\.)instagram\.com$/, "Instagram"], [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"], [/(^|\.)(facebook\.com|fb\.watch)$/, "Facebook"],
    [/(^|\.)(wa\.me|whatsapp\.com)$/, "WhatsApp"], [/(^|\.)(x\.com|twitter\.com)$/, "X"], [/(^|\.)(maps\.app\.goo\.gl|maps\.google\.com)$/, "Google Maps"],
    [/(^|\.)sharechat\.com$/, "ShareChat"], [/(^|\.)linkedin\.com$/, "LinkedIn"], [/(^|\.)amazon\.(in|com)$/, "Amazon"], [/(^|\.)flipkart\.com$/, "Flipkart"],
  ];
  for (const [re, name] of map) if (re.test(host)) return name;
  return host.slice(0, 40) || null;
}
/** A short title from what was shared: the shared title, else the text without its link, else the site. */
export function titleFrom(share: { title?: string | null; text?: string | null; url?: string | null }): string | null {
  const url = share.url || extractUrl(share.text);
  const clean = (s: string | null | undefined) => String(s ?? "").replace(/https?:\/\/[^\s]+/gi, "").replace(/\s+/g, " ").trim();
  const t = clean(share.title) || clean(share.text) || sourceOf(url) || "";
  return t ? t.slice(0, 200) : null;
}
/** Search: every word typed must appear in the title, note, link, category or source (any order, any case). */
export function matches(item: { title?: string | null; note?: string | null; url?: string | null; category?: string | null; source?: string | null; name?: string | null }, q: string): boolean {
  const hay = [item.title, item.note, item.url, item.category, item.source, item.name].filter(Boolean).join(" ").toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

// ---- Cloud (text only, owner only) ----
const db = () => (supabase as unknown as SupabaseClient).schema("customer_vault");
/** Everything the person saved (up to the 10 000 limit), newest first, read 1000 at a time. */
export async function listSaved(): Promise<SavedItem[]> {
  const out: SavedItem[] = [];
  for (let from = 0; from < SAVED_LIMIT; from += 1000) {
    const { data, error } = await db().from("saved_items").select("id, kind, url, title, note, category, source, created_at").order("created_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as SavedItem[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}
/** Same limit as the database trigger (customer_vault.saved_items_limit). */
export const SAVED_LIMIT = 10000;
export async function addSaved(x: { url: string | null; title: string | null; note: string | null; category: string; source: string | null }) {
  const kind = x.url ? "link" : "note";
  const { error } = await db().from("saved_items").insert({ kind, url: x.url, title: x.title, note: x.note?.trim() || null, category: x.category, source: x.source });
  if (error) throw new Error(error.message.includes("saved_limit") ? "saved_limit" : error.message);
}
/** Many links at once (WhatsApp chat, Instagram, YouTube imports), 200 per request. Returns how many were saved. */
export async function addSavedMany(items: { url: string; title: string | null; note: string | null; category: string; source: string | null }[], onProgress?: (saved: number) => void): Promise<number> {
  let saved = 0;
  for (let i = 0; i < items.length; i += 200) {
    const rows = items.slice(i, i + 200).map((x) => ({ kind: "link", url: x.url, title: x.title, note: x.note?.trim() || null, category: x.category, source: x.source }));
    const { error } = await db().from("saved_items").insert(rows);
    if (error) throw new Error(error.message.includes("saved_limit") ? "saved_limit" : error.message);
    saved += rows.length;
    onProgress?.(saved);
  }
  return saved;
}
export async function removeSaved(id: string) {
  const { error } = await db().from("saved_items").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ---- What the phone's Share menu handed over (kept by the service worker for one hour) ----
export type PendingShare = { title: string; text: string; url: string; files: File[]; at: number; dropped?: number };
const PENDING_DB = "rxf-vault-save";
export const PENDING_TTL_MS = 60 * 60 * 1000;
function openPending(): Promise<IDBDatabase> {
  return new Promise((ok, bad) => {
    const r = indexedDB.open(PENDING_DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("shares")) r.result.createObjectStore("shares", { keyPath: "id", autoIncrement: true }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
}
// A share that reached the SERVER (the phone's service worker was not running yet, e.g. the first open after
// install, or right after an update) is sent on to /vault/save with its words in the address (routes/vault-save.ts),
// so nothing is lost and nobody sees "page not found". Files cannot travel that way: they are counted as dropped.
export type ShareQuery = { t?: string | undefined; x?: string | undefined; u?: string | undefined; f?: number | undefined };
const cut = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
export function shareQueryFrom(form: { title?: unknown; text?: unknown; url?: unknown; files?: number }): ShareQuery {
  const q: ShareQuery = {};
  const t = cut(form.title, 300), x = cut(form.text, 2000), u = cut(form.url, 1000);
  if (t) q.t = t; if (x) q.x = x; if (u) q.u = u; if (form.files) q.f = form.files;
  return q;
}
export function shareFromQuery(q: ShareQuery | null | undefined, now = Date.now()): PendingShare | null {
  if (!q) return null;
  const title = cut(q.t, 300), text = cut(q.x, 2000), url = cut(q.u, 1000);
  const dropped = Number.isFinite(q.f) && (q.f ?? 0) > 0 ? Math.min(100, Math.floor(q.f!)) : 0;
  if (!title && !text && !url && !dropped) return null;
  return { title, text, url, files: [], at: now, dropped };
}

/** The newest fresh share, or null. */
export async function readPendingShare(now = Date.now()): Promise<PendingShare | null> {
  const d = await openPending();
  const all = await new Promise<{ at: number; dropped?: number; title?: string; text?: string; url?: string; files?: { name: string; type: string; blob: Blob }[] }[]>((ok, bad) => {
    const r = d.transaction("shares", "readonly").objectStore("shares").getAll();
    r.onsuccess = () => ok(r.result ?? []); r.onerror = () => bad(r.error);
  });
  d.close();
  const fresh = all.filter((s) => now - s.at >= 0 && now - s.at < PENDING_TTL_MS).sort((a, b) => b.at - a.at)[0];
  if (!fresh) return null;
  return { at: fresh.at, dropped: fresh.dropped ?? 0, title: fresh.title ?? "", text: fresh.text ?? "", url: fresh.url ?? "",
    files: (fresh.files ?? []).map((f) => new File([f.blob], f.name || "file", { type: f.type || f.blob.type })) };
}
export async function clearPendingShares(): Promise<void> {
  const d = await openPending();
  await new Promise<void>((ok) => { const t = d.transaction("shares", "readwrite"); t.objectStore("shares").clear(); t.oncomplete = () => ok(); t.onerror = () => ok(); });
  d.close();
}

const p = (en: string, te: string) => ({ en, te });
export const saveUi = {
  title: p("Save to Bharose Store", "భరోసే స్టోర్‌లో సేవ్ చేయండి"),
  saved: p("Saved", "సేవ్ చేసినవి"),
  category: p("Category", "విభాగం"),
  note: p("Note (optional)", "నోట్ (ఐచ్ఛికం)"),
  save: p("Save", "సేవ్ చేయండి"),
  done: p("Saved to your Bharose Store.", "మీ భరోసే స్టోర్‌లో సేవ్ అయింది."),
  nothing: p("Nothing was shared, or it is older than an hour. Share it again from WhatsApp or any app.", "ఏమీ షేర్ కాలేదు, లేదా గంట దాటింది. WhatsApp లేదా ఏ యాప్ నుండైనా మళ్లీ షేర్ చేయండి."),
  link: p("Link", "లింక్"),
  files: p("Files (kept on this phone)", "ఫైల్స్ (ఈ ఫోన్‌లో ఉంటాయి)"),
  search: p("Search saved things", "సేవ్ చేసినవి వెతకండి"),
  all: p("All", "అన్నీ"),
  emptySaved: p("Nothing saved yet. In WhatsApp or Instagram tap Share → Bharose Store, or paste a link below.", "ఇంకా ఏమీ సేవ్ కాలేదు. WhatsApp లేదా Instagram లో Share → భరోసే స్టోర్ నొక్కండి, లేదా కింద లింక్ పేస్ట్ చేయండి."),
  pasteLink: p("Paste a link or write a note", "లింక్ పేస్ట్ చేయండి లేదా నోట్ రాయండి"),
  add: p("Save", "సేవ్"),
  remove: p("Remove", "తీసివేయండి"),
  failed: p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి."),
  limit: p("Your Bharose Store has 10 000 saved items. Remove old ones to save more.", "మీ భరోసే స్టోర్‌లో 10 000 అంశాలు ఉన్నాయి. మరిన్ని సేవ్ చేయడానికి పాతవి తీసివేయండి."),
  onPhone: p("on this phone", "ఈ ఫోన్‌లో"),
  howTo: p("Tip: install Bharose Store (Add to home screen), then it appears in the Share menu of WhatsApp, Instagram, YouTube and Gallery.", "చిట్కా: భరోసే స్టోర్ ని ఇన్‌స్టాల్ చేయండి (హోమ్ స్క్రీన్‌కు చేర్చండి), అప్పుడు WhatsApp, Instagram, YouTube, గ్యాలరీ Share మెనూలో కనిపిస్తుంది."),
};
