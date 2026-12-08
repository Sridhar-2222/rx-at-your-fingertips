// Business Executive — negotiation within the owner's limits (job card §8). Pure rules, whole rupees.
// Never says the lowest price, the discount percent or that a limit exists; never confirms a sale — an agreed price is
// only a REQUEST that the business confirms. Below the limit it asks the owner (if allowed) and promises nothing.
import type { Lang3 } from "./industries";

export type PriceRule = {
  item: string;
  standard: number; //   list price
  maxDiscountPct: number; // 0–90
  floor: number; //      minimum authorised price (private)
  ownerCanApproveLower: boolean;
};

export type RuleProblem = "standard" | "pct" | "floor";
export function checkRule(r: PriceRule): RuleProblem | null {
  if (!Number.isInteger(r.standard) || r.standard <= 0) return "standard";
  if (!(r.maxDiscountPct >= 0 && r.maxDiscountPct <= 90)) return "pct";
  if (!Number.isInteger(r.floor) || r.floor <= 0 || r.floor > r.standard) return "floor";
  return null;
}

/** Lowest price the AI itself may agree to: the higher of the floor and the permitted discount. */
export function lowestAllowed(r: PriceRule): number {
  return Math.max(r.floor, Math.ceil((r.standard * (100 - r.maxDiscountPct)) / 100));
}

const up10 = (n: number) => Math.ceil(n / 10) * 10;
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export type Decision =
  | { action: "accept"; price: number; say: string }
  | { action: "counter"; price: number; final: boolean; say: string }
  | { action: "owner"; price: number; say: string }
  | { action: "invalid"; say: string };

const T = (l: Lang3, te: string, hi: string, en: string) => (l === "te" ? te : l === "hi" ? hi : en);

/** One negotiation step. `round` starts at 1 for the customer's first offer on this item. */
export function decide(r: PriceRule, offer: number, round: number, l: Lang3): Decision {
  if (checkRule(r) || !Number.isFinite(offer) || offer <= 0) {
    return { action: "invalid", say: T(l, "క్షమించండి, ఈ ధర గురించి మా టీమ్ మీకు చెబుతుంది.", "माफ़ कीजिए, इस दाम के बारे में हमारी टीम आपको बताएगी।", "Sorry, our team will tell you about this price.") };
  }
  const low = lowestAllowed(r);
  const item = r.item;
  const accept = (p: number): Decision => ({
    action: "accept", price: p,
    say: T(l, `సరే, ${item} ${inr(p)}. ఇది మీ రిక్వెస్ట్‌గా పంపుతున్నాను, మా టీమ్ నిర్ధారిస్తుంది.`,
      `ठीक है, ${item} ${inr(p)}। इसे आपकी रिक्वेस्ट के रूप में भेज रहा हूँ, हमारी टीम पक्का करेगी।`,
      `Okay, ${item} at ${inr(p)}. I am sending this as your request; our team will confirm it.`),
  });
  if (offer >= r.standard) return accept(r.standard);
  if (offer >= low) {
    if (round <= 1) {
      const mid = Math.min(r.standard, up10((r.standard + low) / 2));
      if (mid > offer) {
        return { action: "counter", price: mid, final: false,
          say: T(l, `${item} కోసం ${inr(mid)} కి చేయగలను. సరేనా?`, `${item} के लिए ${inr(mid)} में कर सकता हूँ। ठीक है?`, `I can do ${item} for ${inr(mid)}. Is that okay?`) };
      }
    }
    return accept(offer);
  }
  if (r.ownerCanApproveLower) {
    return { action: "owner", price: low,
      say: T(l, `${inr(offer)} గురించి యజమానిని అడిగి చెబుతాను, ఇప్పుడే మాట ఇవ్వలేను. ఇప్పుడైతే ${inr(low)} కి చేయగలను.`,
        `${inr(offer)} के बारे में मालिक से पूछकर बताऊँगा, अभी वादा नहीं कर सकता। अभी ${inr(low)} में कर सकता हूँ।`,
        `I will ask the owner about ${inr(offer)} and cannot promise it now. Right now I can do ${inr(low)}.`) };
  }
  return { action: "counter", price: low, final: true,
    say: T(l, `${item} కోసం నేను చేయగలిగిన మంచి ధర ${inr(low)}.`, `${item} के लिए मेरा सबसे अच्छा दाम ${inr(low)} है।`, `The best I can do for ${item} is ${inr(low)}.`) };
}

/** Words that would reveal an internal limit; used by tests and by any AI-written reply before it is sent. */
export const LIMIT_WORDS = /minimum|floor|lowest|limit|discount\s*%|\d+\s*%|కనీస|పరిమితి|न्यूनतम|सीमा/i;
export function leaksLimit(reply: string, r: PriceRule, customerOffer?: number): boolean {
  if (LIMIT_WORDS.test(reply)) return true;
  // The floor may appear only as the customer's own number, or when it is the price actually offered.
  let digits = reply.replace(/[,\s]/g, "");
  if (customerOffer !== undefined) digits = digits.split("₹" + customerOffer).join("");
  return r.floor < lowestAllowed(r) && digits.includes(String(r.floor));
}
