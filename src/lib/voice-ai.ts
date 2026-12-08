// Voice AI (owner, 20 Nov 2026: "Start voice AI"; free Gemini Flash, no card). When the fixed-rule parser does not
// understand a spoken/typed question, the free Google model ONLY turns the words into one of the known read-only
// questions (kind + product/party + period). It never sees shop data; answers still come from the same checked
// voice_* RPCs under RLS. Anything outside the list is refused, so the AI cannot invent an action.
import { indiaToday, type Period, type VoiceQuestion } from "./voice-answers";

export const VOICE_AI_MAX = 300;

export function voiceAiPrompt(text: string): string {
  return [
    "A pharmacy owner in India asked this (Telugu, Hindi, English or mixed; it may be a speech-to-text transcript):",
    JSON.stringify(text.slice(0, VOICE_AI_MAX)),
    "Map it to exactly ONE of these questions and reply with JSON only, no other text:",
    '{"kind":"expiry"} — what is expiring / expired stock',
    '{"kind":"stock","product":"<medicine name>"} — how much of a product is in stock / where it is',
    '{"kind":"totals","period":"today"|"yesterday"|"month"} — sales and purchases totals',
    '{"kind":"balance","party":"<person or business name>"} — how much someone owes / dues',
    '{"kind":"last_payment","party":"<name>"} — when someone last paid',
    '{"kind":"last_order","party":"<name>"} — someone\'s last order',
    '{"kind":"find_photo","what":"product"|"bill"|"any","words":"<names to look for>"} — show saved PHOTOS: a product photo (medicine name, batch) or a purchase bill photo (supplier / agency name, bill number). words = only the names/numbers, in English letters.',
    '{"kind":"open","page":"<page id>"} — the person wants to OPEN / GO TO a screen. Page ids:',
    ...VOICE_PAGES.map((p) => `  ${p.id}: ${p.about}`),
    '{"kind":"none"} — anything else (greetings, other actions, medical advice, unclear).',
    "Write product and party names in English letters as spoken, without words like stock, dues, how much.",
  ].join("\n");
}

/** Screens the voice AI may open (owner, 20 Nov 2026: "open page for uploading photos"). Opening a page changes
 *  nothing by itself; every page keeps its own sign-in, role checks and confirm buttons. */
export const VOICE_PAGES = [
  { id: "quick_photos", path: "/photo-pilot", en: "Quick photos", te: "త్వరిత ఫోటోలు", about: "take / upload product photos quickly (stock photos)" },
  { id: "batch_photos", path: "/photo-batch", en: "Batch photos", te: "ఎక్కువ ఫోటోలు", about: "upload many product photos at once from gallery / WhatsApp" },
  { id: "check_photos", path: "/photo-check", en: "Check & confirm", te: "చూసి నిర్ధారించండి", about: "check and confirm products read from photos" },
  { id: "purchase_bill", path: "/purchase-invoice", en: "Purchase bill", te: "కొనుగోలు బిల్లు", about: "enter or photograph a purchase bill / invoice from a supplier" },
  { id: "photo_bills", path: "/gst-purchase", en: "Photo bills", te: "బిల్లుల ఫోటోలు", about: "take live camera photos or pick gallery photos of supplier bills, see totals and which bills to check" },
  { id: "sales_slip", path: "/sales-bill", en: "Sales slip", te: "అమ్మకం స్లిప్", about: "enter a sale / handwritten sales slip" },
  { id: "shop_stock", path: "/shop-stock", en: "Shop stock", te: "షాప్ స్టాక్", about: "see or count stock, opening stock" },
  { id: "stock_book", path: "/stock-book", en: "Daily stock book", te: "రోజువారీ స్టాక్ పుస్తకం", about: "daily stock statement opening/closing" },
  { id: "orders", path: "/orders", en: "Orders", te: "ఆర్డర్లు", about: "orders to distributors / from chemists, dues, returns" },
  { id: "shortages", path: "/shortages", en: "Shortage list", te: "కొరత జాబితా", about: "shortage book / items to order" },
  { id: "today", path: "/today", en: "Today's list", te: "ఈరోజు జాబితా", about: "today's to-do list, expiries, reminders" },
  { id: "gst_invoice", path: "/gst-invoice", en: "GST invoice", te: "GST ఇన్వాయిస్", about: "make a GST sales invoice / bill" },
  { id: "gst_books", path: "/gst-books", en: "Profit & GST books", te: "లాభం & GST పుస్తకాలు", about: "profit, GST accounts and reports" },
  { id: "vault", path: "/vault", en: "Bharose Store", te: "భరోసే స్టోర్", about: "vault: saved documents, links, bills, photos" },
  { id: "saved", path: "/vault/saved", en: "Saved links & files", te: "సేవ్ చేసినవి", about: "saved links, notes, WhatsApp imports" },
  { id: "patient_register", path: "/patient-register", en: "Patient register", te: "రోగుల రిజిస్టర్", about: "add or find a patient" },
  { id: "my_records", path: "/my-records", en: "My records", te: "నా రికార్డులు", about: "patient's own health records, prescriptions, reports" },
  { id: "medicine_times", path: "/medicine-times", en: "Medicine times", te: "మందుల సమయాలు", about: "patient's medicine times and today's doses" },
  { id: "readings", path: "/my-readings", en: "Sugar & BP", te: "షుగర్ & BP", about: "record sugar or blood pressure" },
  { id: "appointments", path: "/appointments", en: "Appointments", te: "అపాయింట్‌మెంట్లు", about: "doctor visits and tests" },
  { id: "business_analytics", path: "/business-analytics", en: "Business analytics", te: "వ్యాపార విశ్లేషణ", about: "sales/profit analysis from Excel" },
  { id: "help", path: "/help", en: "Help", te: "సహాయం", about: "help / how to use" },
] as const;
export type VoicePage = (typeof VOICE_PAGES)[number];
export type PhotoFind = { what: "product" | "bill" | "any"; words: string };
export type VoiceIntent = { type: "question"; question: VoiceQuestion } | { type: "open"; page: VoicePage } | { type: "find"; find: PhotoFind };

/** Question or page; null for anything else. */
export function toVoiceIntent(o: unknown, now = new Date()): VoiceIntent | null {
  if (o && typeof o === "object" && (o as Record<string, unknown>)["kind"] === "find_photo") {
    const r = o as Record<string, unknown>;
    const what = r["what"] === "product" || r["what"] === "bill" ? r["what"] : "any";
    const words = name(r["words"]);
    return words.length >= 2 ? { type: "find", find: { what, words } } : null;
  }
  if (o && typeof o === "object" && (o as Record<string, unknown>)["kind"] === "open") {
    const page = VOICE_PAGES.find((p) => p.id === (o as Record<string, unknown>)["page"]);
    return page ? { type: "open", page } : null;
  }
  const question = toVoiceQuestion(o, now);
  return question ? { type: "question", question } : null;
}

const KINDS = new Set(["expiry", "stock", "totals", "balance", "last_payment", "last_order"]);
const name = (v: unknown) => (typeof v === "string" ? v.normalize("NFC").replace(/[^\p{L}\p{N} .&'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "");

export function periodNamed(p: unknown, now = new Date()): Period | null {
  const today = indiaToday(now);
  if (p === "today") return { from: today, to: today, label: { en: "today", te: "ఈ రోజు" } };
  if (p === "yesterday") {
    const y = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
    return { from: y, to: y, label: { en: "yesterday", te: "నిన్న" } };
  }
  if (p === "month") return { from: today.slice(0, 8) + "01", to: today, label: { en: "this month", te: "ఈ నెల" } };
  return null;
}

/** Strictly checks the model's JSON; null for "none" or anything unexpected. */
export function toVoiceQuestion(o: unknown, now = new Date()): VoiceQuestion | null {
  if (!o || typeof o !== "object") return null;
  const r = o as Record<string, unknown>;
  const kind = r["kind"];
  if (typeof kind !== "string" || !KINDS.has(kind)) return null;
  if (kind === "expiry") return { kind };
  if (kind === "totals") { const period = periodNamed(r["period"] ?? "today", now); return period ? { kind, period } : null; }
  if (kind === "stock") { const product = name(r["product"]); return product.length >= 2 ? { kind, product } : null; }
  const party = name(r["party"]);
  if (party.length < 2) return null;
  return { kind: kind as "balance" | "last_payment" | "last_order", party };
}
