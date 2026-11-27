// v25 (28 Nov 2026, owner: "Start building Tier 1 changes with the menu fixes"): find a hospital, lab, clinic or
// ambulance INSIDE the chat instead of only sending an app link.
//   2 (menu) / FIND / HOSPITAL / LAB / AMBULANCE / 108 / ఆసుపత్రి …  → 108 line first, then "what and where?"
//   HOSPITAL eye Karimnagar (keyword + words)                         → results straight away
//   while asked: typed words, or a 📍 location pin (nearby)           → top 3: name, rating, open now, phone, map link
// Results come from Google Places (Text Search, GOOGLE_PLACES_API_KEY — the same Edge secret the app's
// google-places-search function uses). Without the key, or when Google fails, the reply is a Google Maps search link,
// so the person always gets something they can tap.
// Rule 00 (no medicines on WhatsApp): medicine / pharmacy words are not searched here (→ app link), and pharmacies
// in the results are dropped. Nothing personal is sent to Google: only the words typed (or the pin) and the language.
// State: wa_pending action 'find' (15 minutes), cleared after one search; menu words leave it.
import type { Inbound, Lang, Out } from "./bot.ts";

export type FindKind = "hospital" | "lab" | "clinic" | "ambulance";
export type Place = { name: string; address: string; phone: string | null; rating: number | null; ratingCount: number | null;
  openNow: boolean | null; mapsUrl: string | null; type: string | null };
export type FindOps = {
  /** Is a find question waiting for this number? other = some other step is waiting. */
  state(n: string): Promise<{ asked: boolean; other: boolean }>;
  ask(n: string): Promise<void>;
  clear(n: string): Promise<void>;
  /** Google Places text search. null = not set up or Google failed (the caller falls back to a Maps link). */
  places(q: { text: string; near?: { lat: number; lng: number }; lang: Lang }): Promise<Place[] | null>;
};

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);

/** A trigger word alone (ask), or a trigger word followed by what to find (search now). */
const TRIGGER = /^(find|search|hospital|hospitals|lab|labs|clinic|ambulance|108|వెతకండి|వెతుకు|ఆసుపత్రి|హాస్పిటల్|ల్యాబ్|అంబులెన్స్|క్లినిక్)(?:\s+([\s\S]{2,100}))?$/i;
/** Words that leave a waiting find question (another service, the menu, or a menu number). */
const LEAVE = /^(\d{1,2}|hi|hello|hey|menu|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|cancel|రద్దు|auto|ఆటో|🛺|later|seva|సేవ|🤝|shop|my ?shop|jobs?|vault|my papers|papers|demo|hdemo|hotel|register|more|undo|తీసేయి|resume|health jobs)$/i;
/** Rule 00: no medicine or pharmacy search on WhatsApp. */
const MEDICINE = /(medicine|medical shop|medical store|pharma|chemist|drug|tablet|capsule|syrup|injection|మందు|మాత్ర|మెడికల్ షాప్|ఫార్మసీ)/i;
const SKIP_TYPES = /pharmacy|drugstore|store/i;

export function kindOf(words: string): FindKind {
  if (/ambulance|108|అంబులెన్స్/i.test(words)) return "ambulance";
  if (/\blab\b|labs|test|scan|x-?ray|diagnos|ల్యాబ్|పరీక్ష|స్కాన్/i.test(words)) return "lab";
  if (/clinic|doctor|క్లినిక్|డాక్టర్/i.test(words)) return "clinic";
  return "hospital";
}

/** What goes to Google: the person's words plus the kind (when they did not say it). Max 120 characters. */
export function queryOf(words: string): string {
  const w = words.replace(/\s+/g, " ").trim().slice(0, 100);
  const k = kindOf(w);
  const said = k === "ambulance" ? /ambulance|అంబులెన్స్/i : k === "lab" ? /\blab\b|labs|diagnos|ల్యాబ్/i : k === "clinic" ? /clinic|క్లినిక్/i : /hospital|ఆసుపత్రి|హాస్పిటల్/i;
  const add = { hospital: "hospital", lab: "diagnostic lab", clinic: "clinic", ambulance: "ambulance service" }[k];
  return (said.test(w) ? w : `${w} ${add}`).slice(0, 120);
}

export const mapsSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const mapsNear = (p: { lat: number; lng: number }) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`hospital near ${p.lat.toFixed(4)},${p.lng.toFixed(4)}`)}`;

const EMERGENCY = (lang: Lang) => T(lang, "🚨 ఎమర్జెన్సీ అయితే వెంటనే 108 కి కాల్ చేయండి (అంబులెన్స్ ఉచితం).", "🚨 Emergency? Call 108 now (free ambulance).");

export function askText(lang: Lang): string {
  return `${EMERGENCY(lang)}\n\n` + T(lang,
    "🏥 ఏమి, ఎక్కడ కావాలి? ఒక లైన్ పంపండి, ఉదా:\n• కంటి ఆసుపత్రి కరీంనగర్\n• బ్లడ్ టెస్ట్ ల్యాబ్ హుజూరాబాద్\n• పిల్లల డాక్టర్ జగిత్యాల\nలేదా 📍 మీ లొకేషన్ పంపండి (దగ్గరలోని ఆసుపత్రులు).\n0 – మెనూ",
    "🏥 What do you need, and where? Send one line, e.g.:\n• eye hospital Karimnagar\n• blood test lab Huzurabad\n• child doctor Jagtial\nOr send your 📍 location (hospitals nearby).\n0 – Menu");
}

/** One place, a few short lines. Nothing is invented: missing details are left out. */
export function placeText(p: Place, i: number, lang: Lang): string {
  const head = `${i}. ${p.name.slice(0, 80)}` +
    (p.rating != null ? ` ⭐${p.rating.toFixed(1)}${p.ratingCount ? ` (${p.ratingCount})` : ""}` : "") +
    (p.openNow === true ? T(lang, " · 🟢 ఇప్పుడు తెరిచి ఉంది", " · 🟢 open now") : p.openNow === false ? T(lang, " · 🔴 ఇప్పుడు మూసి ఉంది", " · 🔴 closed now") : "");
  return [head, p.phone ? `📞 ${p.phone}` : "", p.address ? `📍 ${p.address.slice(0, 90)}` : "", p.mapsUrl ? `🗺️ ${p.mapsUrl}` : ""].filter(Boolean).join("\n");
}

export function resultsText(lang: Lang, found: Place[] | null, more: string, appUrl: string): string {
  const list = (found ?? []).filter((p) => p.name && !SKIP_TYPES.test(p.type ?? "")).slice(0, 3);
  const tail = T(lang, `\n\nఇంకా చూడండి: ${more}\nమళ్ళీ వెతకడానికి 2 · మెనూ 0`, `\n\nSee more: ${more}\nSearch again: 2 · Menu: 0`);
  if (found === null) return T(lang, `🗺️ Google Maps లో చూడండి: ${more}\nయాప్‌లో: ${appUrl}/directory\nమళ్ళీ వెతకడానికి 2 · మెనూ 0`, `🗺️ See them on Google Maps: ${more}\nIn the app: ${appUrl}/directory\nSearch again: 2 · Menu: 0`);
  if (!list.length) return T(lang, `ఏమీ దొరకలేదు. ఊరి పేరుతో మళ్ళీ ప్రయత్నించండి (2).\n🗺️ ${more}`, `Nothing found. Try again with the town name (2).\n🗺️ ${more}`);
  return list.map((p, i) => placeText(p, i + 1, lang)).join("\n\n") + tail;
}

/** Returns the reply, or undefined when this message is not a find (other steps and the menu handle it). */
export async function handleFind(m: Inbound, lang: Lang, appUrl: string, ops: FindOps): Promise<Out[] | undefined> {
  const n = m.from;
  const base = appUrl.replace(/\/$/, "");
  const text = m.text.trim();
  const trig = m.media ? null : TRIGGER.exec(text);
  const { asked, other } = await ops.state(n);

  // HOSPITAL APP / HOSPITAL STAFF = the hospital team's own app page (bot.ts), not a search.
  if (trig && /^(app|staff|యాప్)$/i.test(trig[2]?.trim() ?? "")) return undefined;
  if (!asked && !trig) return undefined;
  // A trigger word alone while another step waits for its own answer (e.g. "108" is not a place number): still
  // answer — the 108 line must never be held back — but do not take over that step's state.
  if (asked && !trig) {
    if (m.kind === "location" && m.loc) {
      await ops.clear(n);
      const found = await ops.places({ text: "hospital", near: m.loc, lang }).catch(() => null);
      return [{ text: resultsText(lang, found, mapsNear(m.loc), base) }];
    }
    if (m.media || !text) return undefined;
    if (LEAVE.test(text) || m.forwarded || /https?:\/\//i.test(text)) { await ops.clear(n); return undefined; }
    return search(text);
  }
  const words = trig![2]?.trim();
  if (!words) {
    if (!other) await ops.ask(n);
    return [{ text: askText(lang) }];
  }
  return search(`${trig![1]} ${words}`);

  async function search(words: string): Promise<Out[]> {
    await ops.clear(n);
    if (MEDICINE.test(words)) return [{ text: T(lang, `మందుల షాపులు యాప్‌లో చూడండి: ${base}/directory`, `Medical shops are in the app: ${base}/directory`) }];
    const q = queryOf(words);
    const found = await ops.places({ text: q, lang }).catch(() => null);
    const head = kindOf(words) === "ambulance" ? `${EMERGENCY(lang)}\n\n` : "";
    return [{ text: head + resultsText(lang, found, mapsSearch(q), base) }];
  }
}
