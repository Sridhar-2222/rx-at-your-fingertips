// Typed intent routing for Chemist AI (issue #847). Telugu and English. Pure rules, no model call:
// routing never depends on retrieved content, and the shop is never taken from the person's words.
import { isEmergencyText } from "../ai-core/safety";
import type { BusinessTool, Intent, Jurisdiction, PatientTool, Period, WriteAction } from "./contract";

// English words match whole words only ("act" must not match "contact"); Telugu matches as a substring
// (Telugu words take suffixes such as "లో").
const ascii = /^[\x20-\x7e]+$/;
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = (s: string, words: readonly string[]) =>
  words.some((w) => (ascii.test(w) ? new RegExp(`(?<![a-z0-9])${esc(w.trim())}(?![a-z0-9])`).test(s) : s.includes(w)));

// A change = a change verb AND its object, in any order ("Add Dolo 650 to shortage", "షార్టేజ్‌లో డోలో చేర్చు").
const WRITE: { action: WriteAction; verbs: string[]; objects: string[] }[] = [
  { action: "add_shortage", verbs: ["add", "put", "include", "చేర్చు", "పెట్టు", "రాయి"], objects: ["shortage", "short list", "షార్టేజ్", "కొరత జాబితా"] },
  { action: "record_sale", verbs: ["create", "make", "record", "cheyyi", "చేయి", "వేయి", "కొట్టు"], objects: ["bill", "sale", "బిల్", "బిల్లు"] },
  { action: "record_payment", verbs: ["record", "add", "mark", "enter", "నమోదు"], objects: ["payment", "paid", "చెల్లింపు", "పేమెంట్"] },
  { action: "change_stock", verbs: ["update", "change", "reduce", "increase", "delete", "remove", "మార్చు", "తగ్గించు", "పెంచు", "తీసేయ్"], objects: ["stock", "స్టాక్"] },
];

const BUSINESS: { tool: BusinessTool; words: string[] }[] = [
  { tool: "shortage", words: ["shortage", "short list", "out of stock list", "షార్టేజ్", "కొరత"] },
  { tool: "expiry", words: ["expiry", "expiring", "expire", "near expiry", "ఎక్స్‌పైరీ", "ఎక్స్పైరీ", "గడువు"] },
  { tool: "accounts", words: ["profit", "expense", "expenses", "accounts", "salary", "salaries", "income", "లాభం", "ఖర్చు", "ఖర్చులు", "ఆదాయం", "జీతాలు", "లెక్కలు"] },
  { tool: "sales_totals", words: ["sales", "sold", "billing", "bill", "bills", "bill total", "purchases total", "అమ్మకాలు", "అమ్మిన", "బిల్లులు", "కొనుగోళ్లు"] },
  { tool: "stock", words: ["in stock", "stock of", "stock", "do we have", "how many", "available in shop", "rack", "స్టాక్", "ఉందా", "ఉన్నాయా", "ఎన్ని ఉన్నాయి", "ర్యాక్"] },
];

const PATIENT_WORDS = ["patient", "customer", "రోగి", "పేషెంట్", "కస్టమర్"];
const ORDER_WORDS = ["order", "preorder", "pre-order", "booking", "ఆర్డర్", "బుకింగ్"];

const DRUG_BANK_WORDS = ["substitute", "alternative", "same composition", "same salt", "cheaper", "low mrp", "lower mrp", "low price brand", "generic of",
  "price compare", "compare price", "mrp of", "ప్రత్యామ్నాయ", "అదే కూర్పు", "అదే సాల్ట్", "తక్కువ ధర", "తక్కువ mrp", "బదులు"];

const REGULATION_WORDS = ["schedule h", "schedule h1", "schedule x", "schedule g", "schedule k", "schedule m", "licence", "license", "cdsco", "dpco", "nppa", "regulation",
  "rule", "rules", "law", "drugs act", "pharmacy act", "cosmetics act", "drugs and cosmetics", "gazette", "banned", "ban", "notification", "ceiling price", "prescription required",
  "నిబంధన", "నియమం", "లైసెన్స్", "చట్టం", "నిషేధ", "గెజిట్", "షెడ్యూల్"];

function jurisdictionOf(s: string): Jurisdiction {
  if (has(s, ["telangana", "తెలంగాణ"])) return "telangana";
  if (has(s, ["andhra", "ఆంధ్ర"])) return "andhra_pradesh";
  if (has(s, ["india", "central", "cdsco", "nppa", "dpco", "gazette", "భారత", "కేంద్ర"])) return "india";
  return "unknown";
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
/** India calendar date for `now`. */
export const indiaDay = (now: Date) => iso(new Date(now.getTime() + 5.5 * 3600_000));

export function periodOf(s: string, now: Date): Period {
  const today = indiaDay(now);
  const d = new Date(today + "T00:00:00Z");
  if (has(s, ["yesterday", "నిన్న"])) { d.setUTCDate(d.getUTCDate() - 1); const y = iso(d); return { from: y, to: y, name: "yesterday" }; }
  if (has(s, ["last month", "పోయిన నెల", "గత నెల"])) {
    const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0));
    return { from: iso(first), to: iso(last), name: "last_month" };
  }
  if (has(s, ["this month", "month", "ఈ నెల", "నెల"])) return { from: today.slice(0, 8) + "01", to: today, name: "this_month" };
  return { from: today, to: today, name: "today" };
}

const FILLER = new Set(["what", "is", "the", "of", "for", "in", "my", "our", "shop", "please", "a", "an", "we", "do", "have", "how", "many", "any", "show", "tell",
  "me", "stock", "available", "rack", "where", "patient", "customer", "find", "details", "today", "yesterday", "this", "month", "add", "to", "shortage", "list",
  "ఉందా", "ఉన్నాయా", "ఎన్ని", "స్టాక్", "నా", "మా", "షాప్", "లో", "చూపించు", "చెప్పు", "రోగి", "పేషెంట్", "కస్టమర్", "షార్టేజ్‌లో", "చేర్చు", "ఈరోజు", "నిన్న"]);

/** The product or person named in the question, with the intent words removed. */
export function subjectOf(text: string): string {
  return text.replace(/[?.,!]/g, " ").split(/\s+/).filter((w) => w && !FILLER.has(w.toLowerCase())).join(" ").trim().slice(0, 80);
}

/**
 * Picks ONE source for the question. Priority: emergency > proposed change > patient/customer > official rules >
 * shop records > Drug Bank > general web (rule words are specific; "my shop" keeps a question on shop records). Anything that names the shop's own data never goes to the web.
 */
export function routeIntent(raw: string, now: Date = new Date()): Intent {
  const text = raw.replace(/\s+/g, " ").trim().slice(0, 500);
  if (!text) return { kind: "empty" };
  if (isEmergencyText(text)) return { kind: "emergency" };
  const s = text.toLowerCase();
  for (const w of WRITE) if (has(s, w.verbs) && has(s, w.objects)) return { kind: "write", action: w.action, subject: subjectOf(text) };
  if (has(s, PATIENT_WORDS)) {
    const tool: PatientTool = has(s, ORDER_WORDS) ? "customer_orders" : "patient_lookup";
    return { kind: "patient_service", tool, subject: subjectOf(text) };
  }
  if (has(s, REGULATION_WORDS) && !has(s, ["my shop", "నా షాప్", "మా షాప్"])) return { kind: "regulation", query: text, jurisdiction: jurisdictionOf(s) };
  for (const b of BUSINESS) if (has(s, b.words)) return { kind: "business", tool: b.tool, subject: subjectOf(text), period: periodOf(s, now) };
  if (has(s, DRUG_BANK_WORDS)) return { kind: "drug_bank", query: text };
  return { kind: "general_web", query: text };
}
