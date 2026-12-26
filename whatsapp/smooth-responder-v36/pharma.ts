// v133 (owner FINAL DECISION 14 Dec 2026, items 4, 5, 11) — Bharose Pharma direct entry links.
// CHEMIST (the chemist words and the 💊 row) answers with ONE message: the "Open Bharose Pharma" button (chemai.ts
// CHEMIST_OPENS = "pharma"; "rxdesk" rolls back). RX / RX DESK keep Rx Desk.
// STOCK and BILLING (whole message, typed or spoken, Telugu too) send ONE button that opens that screen in Bharose Pharma.
// The person signs in there (the shop picker comes first when they have several shops; account isolation is that sign-in).
// Rule 00 (AGENTS.md, 21 Nov 2026): no medicine, patient, stock line or bill line in these replies — only the button.
import type { Lang, Out } from "./bot.ts";

export const PHARMA_BASE = "https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/";
export type PharmaScreen = "home" | "stock" | "billing";

export function pharmaUrl(screen: PharmaScreen): string {
  return screen === "home" ? PHARMA_BASE : `${PHARMA_BASE}?open=${screen}`;
}

// A Map, not a plain object: "constructor", "__proto__", "toString" etc. must never look like a screen (review 7690476574).
const WORDS: ReadonlyMap<string, Exclude<PharmaScreen, "home">> = new Map([
  ["stock", "stock"], ["my stock", "stock"], ["open stock", "stock"], ["స్టాక్", "stock"], ["నా స్టాక్", "stock"],
  ["billing", "billing"], ["open billing", "billing"], ["బిల్లింగ్", "billing"],
]);

/** STOCK / BILLING as the whole message (any case, end marks and a polite word ignored), else null. */
export function pharmaWord(text: string | undefined | null): Exclude<PharmaScreen, "home"> | null {
  const s = (text ?? "").trim().toLowerCase().replace(/[.!?।,]+$/u, "").replace(/\s+/g, " ").trim();
  if (!s || s.length > 30) return null;
  const hit = WORDS.get(s);
  if (hit) return hit;
  const core = s.replace(/\s+(please|plz|కావాలి|తెరవండి|ఓపెన్)$/u, "").trim();
  return WORDS.get(core) ?? null;
}

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);

/** One message with one button (WhatsApp button text ≤ 20 characters). */
export function pharmaOut(screen: PharmaScreen, lang: Lang, signedUrl?: string): Out {
  const url = signedUrl ?? pharmaUrl(screen);
  if (screen === "stock") {
    return { text: T(lang, "📦 స్టాక్ — భరోసే ఫార్మా\nకింద నొక్కండి. అడిగితే సైన్ ఇన్ చేయండి; ఒకటి కంటే ఎక్కువ షాపులు ఉంటే ముందు షాప్ ఎంచుకోండి.",
      "📦 Stock — Bharose Pharma\nTap below. Sign in if asked; with more than one shop, pick the shop first."),
      cta: { button: T(lang, "స్టాక్ తెరవండి", "Open Stock"), url } };
  }
  if (screen === "billing") {
    return { text: T(lang, "🧾 బిల్లింగ్ — భరోసే ఫార్మా\nకింద నొక్కండి. అడిగితే సైన్ ఇన్ చేయండి; ఒకటి కంటే ఎక్కువ షాపులు ఉంటే ముందు షాప్ ఎంచుకోండి.",
      "🧾 Billing — Bharose Pharma\nTap below. Sign in if asked; with more than one shop, pick the shop first."),
      cta: { button: T(lang, "బిల్లింగ్ తెరవండి", "Open Billing"), url } };
  }
  // Shown inside the Chemist AI reply, so it keeps that reply's rule-00 word list (chemai_test: no "bill" word at all).
  return { text: T(lang, "💊 భరోసే ఫార్మా — మీ షాప్ డెస్క్. కింద నొక్కండి; నేరుగా స్టాక్‌కు: STOCK అని పంపండి.",
    "💊 Bharose Pharma — your shop desk. Tap below, or send STOCK to go straight to stock."),
    cta: { button: T(lang, "భరోసే ఫార్మా", "Open Bharose Pharma"), url } };
}

// v134 (owner, 14 Dec 2026, via the Pharma session: "When a user types PIN … reply with the 6-digit PIN"; sign-in
// buttons use the gateway's "signin-link" (v137)). The Pharma bot-gateway is called ONLY with the SENDER's own WhatsApp number
// (WhatsApp proves the number), never a number typed in a message. No medicine, stock or bill data in any reply.
export const PHARMA_GATEWAY_URL = "https://xeedfxkxecegmkxuqpti.supabase.co/functions/v1/bot-gateway";
export type PharmaGate = {
  /** A one-use 6-digit PIN (5 minutes), null = no single account / rate limit; throws on any other failure. */
  pin(n: string): Promise<string | null | PinMiss>;
  /** A one-time signed-in link for that screen (10 minutes) or the plain link; throws on failure. */
  link(n: string, open: "stock" | "billing"): Promise<{ url: string; signed_in: boolean }>;
};

const PIN_WORDS = new Set(["pin", "my pin", "pin please", "pharma pin", "పిన్", "నా పిన్", "పిన్ కావాలి", "pin కావాలి"]);
/** "PIN" as the whole message (any case, end marks ignored). */
export function pinWord(text: string | undefined | null): boolean {
  const s = (text ?? "").trim().toLowerCase().replace(/[.!?।,]+$/u, "").replace(/\s+/g, " ").trim();
  return PIN_WORDS.has(s);
}

/** v135: why the gateway gave no PIN (old gateway: no reason → null). */
export type PinMiss = "many" | "none" | "rate";
export function pinOut(lang: Lang, pin: string | null | "error" | PinMiss): Out {
  if (pin === "many") return { text: T(lang, "ఈ నంబర్‌కు ఒకటి కంటే ఎక్కువ ఖాతాలు ఉన్నాయి. భరోసే ఫార్మాలో Email ట్యాబ్ వాడండి.", "This number has more than one account. Use the Email tab in Bharose Pharma.") };
  if (pin === "none") return { text: T(lang, "ఈ నంబర్‌కు భరోసే ఫార్మా ఖాతా లేదు.", "There is no Bharose Pharma account on this number.") };
  if (pin === "rate") return { text: T(lang, "చాలాసార్లు అడిగారు. 10 నిమిషాల తర్వాత మళ్ళీ PIN అని పంపండి.", "Asked too many times. Send PIN again after 10 minutes.") };
  if (pin === "error") return { text: T(lang, "ఇప్పుడు PIN ఇవ్వలేకపోయాం. కొద్దిసేపట్లో మళ్ళీ PIN అని పంపండి.", "Could not get a PIN right now. Send PIN again in a little while.") };
  if (pin === null) return { text: T(lang, "ఈ నంబర్‌కు ఒక్క ఖాతా లేదు. భరోసే ఫార్మాలో Email ట్యాబ్ వాడండి.", "No single account on this number. Use the Email tab in Bharose Pharma.") };
  return { text: T(lang, `🔑 భరోసే ఫార్మా PIN: *${pin}*\n5 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది. ఎవరికీ చెప్పకండి.`,
    `🔑 Bharose Pharma PIN: *${pin}*\nWorks once, for 5 minutes. Do not share it.`) };
}

/** The live gateway client; undefined when the key is not set (then plain links, and PIN says it cannot right now). */
export function pharmaGate(key: string | undefined, fetchFn: typeof fetch = fetch, ms = 10000): PharmaGate | undefined {
  if (!key) return undefined;
  const call = async (body: Record<string, string>): Promise<Record<string, unknown>> => {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetchFn(PHARMA_GATEWAY_URL, { method: "POST", headers: { "Content-Type": "application/json", "x-region": "ap-south-1" }, body: JSON.stringify({ key, ...body }), signal: ctl.signal });
      if (!r.ok) throw new Error("gateway " + r.status);
      return await r.json() as Record<string, unknown>;
    } finally { clearTimeout(t); }
  };
  return {
    async pin(n) {
      const j = await call({ action: "pin", phone: n });
      if (j.pin === null) return j.reason === "many" || j.reason === "none" || j.reason === "rate" ? j.reason : null;
      if (typeof j.pin === "string" && /^\d{6}$/.test(j.pin)) return j.pin;
      throw new Error("gateway bad pin");
    },
    async link(n, open) {
      // v137 (owner "Go", 14 Dec 2026): Stock/Billing open the sign-in page with the number filled in; the chemist types the PIN there.
      const j = await call({ action: "signin-link", phone: n, open });
      const url = typeof j.url === "string" ? j.url : "";
      if (!url.startsWith(PHARMA_BASE)) throw new Error("gateway bad url");
      return { url, signed_in: j.signed_in === true };
    },
  };
}
