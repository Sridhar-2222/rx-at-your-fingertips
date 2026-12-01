// Circle page (owner, 1 Dec 2026: "creating screens, applying screens to the WhatsApp bot"). Bharose AI Store → Circles as a full screen.
// A person who uses Circles in the bot taps "స్క్రీన్", gets a one-time link (/circle?c=…); this page keeps a device key on that phone.
// Every action goes through ONE checked database function (ic_web_do) that calls the chat's own ic_*_svc functions,
// so page and chat never disagree. Migration 20261201130000_circle_page. Text only here; voice notes and photos stay in the chat.
// Playful (emoji allowed), Telugu first. Nothing medicine-related, no phone numbers shown.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type CircleInfo = { id?: string; code?: string; name_en?: string; name_te?: string; jobs?: boolean };
export type Me = { known: boolean; nickname?: string; circle?: CircleInfo | null; picking?: boolean; naming?: boolean; posting?: boolean };
export type CircleRow = { n: number; code: string; name_en: string; name_te: string; members: number };
export type Post = {
  n: number; kind: string; name: string; me: boolean; body: string | null; link: string | null; at: string;
  reacts: Record<string, number>; mine: string | null;
};
export type Wall = { ok: boolean; reason?: string; circle?: CircleInfo; posts?: Post[] };
export type Reply = { ok?: boolean; reason?: string; nickname?: string; circle?: CircleInfo };

/** Reaction buttons: the page's one-letter codes ↔ the chat's names. */
export const REACTS = [
  { code: "h", name: "heart", icon: "❤️" },
  { code: "f", name: "fire", icon: "🔥" },
  { code: "l", name: "lol", icon: "😂" },
  { code: "c", name: "clap", icon: "👏" },
] as const;

export const cleanNick = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 20);
export const validNick = (s: string) => {
  const n = cleanNick(s);
  return n.length >= 2 && /\p{L}/u.test(n);
};
export const validPost = (s: string) => s.trim().length >= 1 && s.trim().length <= 400;
/** Only photos and voice need the chat; the page shows them as a hint, never plays them. */
export const needsChat = (p: Post) => p.kind === "voice" || p.kind === "photo" || p.kind === "video";
export const safeLink = (u: string | null) => (u && /^https:\/\//i.test(u) ? u : null);

export const ct = {
  title: "సర్కిల్స్",
  hello: "నమస్తే",
  pickTitle: "మీ సర్కిల్ ఎంచుకోండి",
  members: "మంది",
  nameAsk: "మీ ముద్దు పేరు ఏమిటి?",
  nameHint: "2–20 అక్షరాలు. ఫోన్ నంబర్ వద్దు.",
  save: "సేవ్",
  wall: "గోడ",
  top: "టాప్ 5",
  post: "పోస్ట్ చేయి",
  postHint: "మీ మాట రాయండి…",
  send: "పంపు",
  empty: "ఇంకా పోస్టులు లేవు. మొదటిది మీదే కావచ్చు!",
  inChat: "ఇది WhatsApp లో వినండి / చూడండి",
  leaveChat: "WhatsApp కి వెళ్ళు",
  changeCircle: "సర్కిల్ మార్చు",
  signOut: "బయటకు వెళ్ళు",
  loading: "ఒక్క నిమిషం…",
  retry: "మళ్ళీ ప్రయత్నించండి",
  needLink: "WhatsApp లో సర్కిల్స్ లో 'స్క్రీన్' నొక్కండి. ఇక్కడ తెరుచుకుంటుంది.",
  badLink: "ఈ లింక్ పనిచేయదు. WhatsApp లో మళ్ళీ 'స్క్రీన్' నొక్కండి.",
  signedOut: "మళ్ళీ లాగిన్ అవ్వండి. WhatsApp లో 'స్క్రీన్' నొక్కండి.",
  offline: "ఇంటర్నెట్ లేదు. మళ్ళీ ప్రయత్నించండి.",
  failed: "కుదరలేదు. మళ్ళీ ప్రయత్నించండి.",
  badName: "పేరు 2–20 అక్షరాలు ఉండాలి, నంబర్లు వద్దు.",
  slow: "కొంచెం నెమ్మదిగా. కాసేపు ఆగి మళ్ళీ పంపండి.",
  bad: "ఈ మాట పోస్ట్ చేయలేం. నంబర్లు, లింకులు లేకుండా రాయండి.",
  noCircle: "ముందు ఒక సర్కిల్ ఎంచుకోండి.",
  youWord: "మీరు",
} as const;

export function allWords(): string[] {
  return Object.values(ct) as string[];
}
export function reasonText(reason?: string): string {
  switch (reason) {
    case "bad_name": return ct.badName;
    case "no_circle": return ct.noCircle;
    case "rate": case "too_fast": case "limit": return ct.slow;
    case undefined: return ct.failed;
    default: return /phone|link|fee|number/.test(reason) ? ct.bad : ct.failed;
  }
}
export function errorText(message: string): string {
  if (/not_signed_in/.test(message)) return ct.signedOut;
  if (/bad_code/.test(message)) return ct.badLink;
  if (/fetch|network|Failed to fetch|load failed/i.test(message)) return ct.offline;
  return ct.failed;
}

// ---------- device key ----------
const KEY = "rxf-circle-key";
export function readKey(): string | null {
  try {
    const k = localStorage.getItem(KEY);
    return k && /^[0-9a-f]{64}$/.test(k) ? k : null;
  } catch { return null; }
}
export function keepKey(k: string | null) {
  try { if (k) localStorage.setItem(KEY, k); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}

// ---------- data ----------
const db = () => supabase as unknown as SupabaseClient;
async function call<R>(fn: string, args: Record<string, unknown> = {}): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
const act = <R,>(key: string, action: string, extra: Record<string, unknown> = {}) =>
  call<R>("ic_web_do", { p_token: key, p_action: action, ...extra });

export const claim = (code: string) => call<{ token: string }>("ic_web_claim", { p_code: code });
export const signOut = (key: string) => call<boolean>("ic_web_signout", { p_token: key });
export const loadMe = (key: string) => act<Me>(key, "me");
export const loadList = (key: string) => act<CircleRow[]>(key, "list");
export const pickCircle = (key: string, n: number) => act<Reply>(key, "pick", { p_n: n });
export const setName = (key: string, name: string) => act<Reply>(key, "name", { p_text: cleanNick(name) });
export const loadWall = (key: string) => act<Wall>(key, "wall");
export const loadTop = (key: string) => act<Record<string, unknown>>(key, "top");
export const addPost = (key: string, text: string) => act<Reply>(key, "post", { p_text: text.trim() });
export const react = (key: string, n: number, code: string) => act<Reply>(key, "react", { p_n: n, p_code: code });
