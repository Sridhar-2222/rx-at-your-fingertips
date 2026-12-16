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
export function pharmaOut(screen: PharmaScreen, lang: Lang): Out {
  const url = pharmaUrl(screen);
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
