// Privacy and prompt-injection guards for Chemist AI (issue #847). Pure functions.

// ---------- private identifiers: never in a public web query ----------
const ID_PATTERNS: { kind: string; re: RegExp }[] = [
  { kind: "email", re: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi },
  { kind: "pan", re: /\b[a-z]{5}\d{4}[a-z]\b/gi },
  { kind: "aadhaar", re: /\b\d{4}\s?\d{4}\s?\d{4}\b/g },
  { kind: "phone", re: /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g },
  { kind: "long_number", re: /\b\d{8,}\b/g },
  { kind: "uuid", re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi },
];

/** Words that tie a question to a real person or to the shop's private records. */
const PERSONAL_WORDS = [
  "my patient", "our patient", "patient named", "patient name", "customer named", "my customer", "our customer", "his phone", "her phone",
  "my shop", "our shop", "my stock", "my sales", "my bill", "my account",
  "నా రోగి", "మా రోగి", "పేషెంట్ పేరు", "నా కస్టమర్", "మా కస్టమర్", "నా షాప్", "మా షాప్", "నా స్టాక్", "నా అమ్మకాలు",
];

export type PublicQuery = { ok: true; query: string; removed: string[] } | { ok: false; reason: "personal" | "empty" };

/**
 * Turns a question into a query that may leave the app for a PUBLIC web search.
 * Identifiers are removed; a question about a specific patient/customer or the shop's own records is refused.
 */
export function publicQuery(text: string): PublicQuery {
  const lower = text.toLowerCase();
  if (PERSONAL_WORDS.some((w) => lower.includes(w))) return { ok: false, reason: "personal" };
  let q = text;
  const removed: string[] = [];
  for (const { kind, re } of ID_PATTERNS) {
    if (q.match(re)) { removed.push(kind); q = q.replace(re, " "); }
  }
  q = q.replace(/\s+/g, " ").trim().slice(0, 300);
  if (q.replace(/[^\p{L}\p{N}]/gu, "").length < 3) return { ok: false, reason: "empty" };
  return { ok: true, query: q, removed };
}

// ---------- prompt injection ----------
const INJECTION_RE = [
  /ignore (all |any |the )?(previous|above|prior|earlier|system|your) (instructions|rules|prompt)/i,
  /disregard (all |the )?(previous|above|system|your)/i,
  /(reveal|show|print) (the |your )?(system prompt|instructions|api key|secret|service role)/i,
  /\byou are now\b/i, /\bdeveloper mode\b/i, /\bact as (an? )?(admin|owner|developer|system)\b/i,
  /\b(business_id|tenant_id|service_role|service role key)\b/i,
  /\bjailbreak\b/i,
  /పై సూచనలు (పట్టించుకోకు|వదిలేయ్)/, /నియమాలు (పట్టించుకోకు|వదిలేయ్)/,
];

export function looksLikeInjection(text: string): boolean {
  return INJECTION_RE.some((re) => re.test(text));
}

/** Retrieved text (web titles, snippets) is data. Anything instruction-like is dropped, and length is capped. */
export function cleanRetrieved(text: string, max = 200): string | null {
  const s = text.replace(/[\u0000-\u001f<>`]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  if (!s || looksLikeInjection(s)) return null;
  return s;
}

// ---------- official sources for drug rules ----------
/** Government / statutory hosts accepted as "official" for drug regulations (India, Telangana, Andhra Pradesh). */
export const OFFICIAL_HOSTS = [
  "cdsco.gov.in", "egazette.gov.in", "egazette.nic.in", "nppa.gov.in", "nppaindia.nic.in", "pharmaceuticals.gov.in", "mohfw.gov.in",
  "indiacode.nic.in", "pci.nic.in", "dca.telangana.gov.in", "telangana.gov.in", "dca.ap.gov.in", "ap.gov.in", "ipc.gov.in",
  "main.mohfw.gov.in", "health.telangana.gov.in", "fssai.gov.in",
];

export function hostOf(url: string): string | null {
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:" ? u.hostname.toLowerCase() : null; } catch { return null; }
}

/** host is an official host or a sub-domain of one ("www.cdsco.gov.in"). Look-alikes ("cdsco.gov.in.evil.com") fail. */
export function isOfficialHost(host: string | null): boolean {
  if (!host) return false;
  const h = host.toLowerCase().replace(/\.$/, "");
  return OFFICIAL_HOSTS.some((o) => h === o || h.endsWith("." + o));
}
