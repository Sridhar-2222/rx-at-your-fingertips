// Temple Circles entry rules (supervisor round #2, PR #743; entry audit comment 7532448219). Pure, tested in
// temple-entry.test.ts. Three jobs:
//  1. legacyTempleTarget: old Temple Doorway addresses (/temple?p=1, /temple?tab=nitya, bare /temple) forward to the
//     right Temple Circles screen; event, card, temple, store and share links stay on /temple. ?legacy=1 keeps the old
//     screen (rollback / coordinator check). A one-time sign-in code (?c=) is carried along so it is never lost.
//  2. Resume after sign-in: before a person leaves for WhatsApp to sign in, the screen and temple are kept on the phone
//     for 30 minutes; after the sign-in code is claimed the person lands back there once.
//  3. Entry trace: a redacted record of each step (where from, where to, why, sign-in state, build, service worker),
//     kept only on this phone (sessionStorage) and only when tracing is switched on. Nothing is sent anywhere.

import type { Post } from "./temple-space";

export const SPACE_PATH = "/temple/space";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE = /^[0-9a-f]{24}$/i;

export const validTemple = (t: string | null | undefined): string | null => (t && UUID.test(t) ? t.toLowerCase() : null);
export const validCode = (c: string | null | undefined): string | null => (c && CODE.test(c) ? c : null);

/** Why an old address was forwarded (shown in the trace as the redirect reason). */
export type LegacyReason = "legacy-pujari" | "legacy-nitya" | "legacy-home";

/** The Temple Circles address for a screen, a temple and (optionally) a sign-in code and a redirect reason. */
export function spaceUrl(o: { v?: string | null; t?: string | null; c?: string | null; r?: LegacyReason | null } = {}): string {
  const q = new URLSearchParams();
  const t = validTemple(o.t ?? null);
  if (t) q.set("t", t);
  if (o.v && o.v !== "home") q.set("v", o.v);
  const c = validCode(o.c ?? null);
  if (c) q.set("c", c);
  if (o.r) q.set("r", o.r);
  const s = q.toString();
  return s ? `${SPACE_PATH}?${s}` : SPACE_PATH;
}

/** Where an old /temple address should go now, or null to stay on the old screen. */
export function legacyTempleTarget(search: string): string | null {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (q.get("legacy") === "1") return null;
  // Links that only the old screen can open: a shared decorated card, a family-pooja / live event, a temple page.
  if (/^[0-9a-f]{32,64}$/i.test(q.get("d") ?? "")) return null;
  if ((q.get("e") ?? "").trim()) return null;
  if (validTemple(q.get("t"))) return null;
  const c = validCode(q.get("c"));
  if (q.get("p") === "1") return spaceUrl({ v: "pujari", c, r: "legacy-pujari" });
  const tab = q.get("tab");
  if (tab === "nitya") return spaceUrl({ v: "jeevana", c, r: "legacy-nitya" });
  // My Temple Store, sharing and the temple list still live only on the old screen.
  if (tab === "store" || tab === "share" || tab === "temples") return null;
  // The bot's "Temple screen" sign-in (/temple?c=…) lands on My Temple Store; keep that.
  if (c) return null;
  return spaceUrl({ r: "legacy-home" });
}

// ---------- resume after sign-in ----------
export const NEXT_KEY = "rxf-temple-next";
export const NEXT_TTL_MS = 30 * 60 * 1000;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type Next = { v: string; t: string | null };

/** Remember where the person was before going to WhatsApp to sign in. */
export function saveNext(store: Store, next: { v: string | null; t: string | null }, now: number = Date.now()): void {
  const v = next.v && /^[a-z]{2,20}$/.test(next.v) ? next.v : "home";
  try {
    store.setItem(NEXT_KEY, JSON.stringify({ v, t: validTemple(next.t), at: now }));
  } catch {
    /* private mode: no resume, nothing breaks */
  }
}

/** Take (and clear) the remembered place, if it is not older than 30 minutes. */
export function takeNext(store: Store, now: number = Date.now()): Next | null {
  let raw: string | null = null;
  try {
    raw = store.getItem(NEXT_KEY);
    store.removeItem(NEXT_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as { v?: unknown; t?: unknown; at?: unknown };
    if (typeof o.at !== "number" || now - o.at > NEXT_TTL_MS || now < o.at) return null;
    const v = typeof o.v === "string" && /^[a-z]{2,20}$/.test(o.v) ? o.v : "home";
    return { v, t: validTemple(typeof o.t === "string" ? o.t : null) };
  } catch {
    return null;
  }
}

// ---------- entry trace (redacted, on this phone only) ----------
export const TRACE_KEY = "rxf-temple-trace";
export const TRACE_ON_KEY = "rxf-temple-trace-on";
export const TRACE_MAX = 60;
export type AuthState = "none" | "saved" | "claiming" | "claimed" | "expired";
export type TraceStep = {
  id: string; // correlation id for one visit
  at: string; // ISO time
  ms: number; // elapsed since the visit started
  step: string; // open | redirect | claim | resume | view | temple
  from: string; // source route (redacted)
  to: string; // intended target (redacted)
  actual: string; // actual route after the step (redacted)
  reason: string | null;
  auth: AuthState;
  build: string;
  sw: "none" | "controlled" | "unsupported";
};

/** Remove anything personal or secret from an address: sign-in codes, tokens, PINs, phone numbers. */
export function redact(url: string): string {
  return url
    .replace(/([?&](?:c|code|token|key|pin|d)=)[^&#]*/gi, "$1•")
    .replace(/\+?\d[\d -]{8,}\d/g, "•phone•")
    .replace(/[0-9a-f]{32,}/gi, "•hex•");
}

export function traceEnabled(search: string, store: Store | null, host: string): boolean {
  if (new URLSearchParams(search).get("trace") === "1") {
    try {
      store?.setItem(TRACE_ON_KEY, "1");
    } catch {
      /* ignore */
    }
    return true;
  }
  try {
    if (store?.getItem(TRACE_ON_KEY) === "1") return true;
  } catch {
    /* ignore */
  }
  // Previews and local runs trace by default; the published site only when asked (?trace=1).
  return host === "localhost" || host === "127.0.0.1" || host.startsWith("id-preview--") || host.includes("lovableproject.com");
}

/** Append one step to the ring buffer (newest last, at most TRACE_MAX). */
export function pushTrace(store: Store, s: TraceStep): TraceStep[] {
  let list: TraceStep[] = [];
  try {
    list = JSON.parse(store.getItem(TRACE_KEY) ?? "[]") as TraceStep[];
    if (!Array.isArray(list)) list = [];
  } catch {
    list = [];
  }
  const clean: TraceStep = { ...s, from: redact(s.from), to: redact(s.to), actual: redact(s.actual) };
  list = [...list, clean].slice(-TRACE_MAX);
  try {
    store.setItem(TRACE_KEY, JSON.stringify(list));
  } catch {
    /* full: drop */
  }
  return list;
}

// ---------- Home: special events (W4) ----------
/** Upcoming special events, soonest first (posts without a date go last). */
export function upcomingSpecial<T extends Pick<Post, "kind" | "starts_at">>(posts: T[], now: number = Date.now()): T[] {
  const day = 24 * 60 * 60 * 1000;
  return posts
    .filter((p) => p.kind === "special" && (!p.starts_at || Date.parse(p.starts_at) >= now - day))
    .sort((a, b) => (a.starts_at ? Date.parse(a.starts_at) : Infinity) - (b.starts_at ? Date.parse(b.starts_at) : Infinity))
    .slice(0, 3);
}

