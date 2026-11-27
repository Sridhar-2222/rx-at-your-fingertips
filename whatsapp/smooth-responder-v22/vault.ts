// v22: business licences / certificates allowed even with drug or pharmacy words (see PAPER_OK below).
// v21 (owner, 27 Nov 2026: "WhatsApp-only part 1: auto account from WhatsApp number + save photos/PDFs to Vault
// (health papers blocked)"). Everything happens in the chat; no app, email or password is needed.
//
// A photo or PDF sent to the bot → "Save to your free Fingertip Vault? 1 – Yes · 2 – No" (more files sent within
// 15 minutes join the same question, up to 10). "1" makes the account for this WhatsApp number the first time (the
// number is the sign-in; numbers already linked from the app use that account) and stores each file in the cloud
// Vault (customer_vault.vault_documents + storage customer-vault/<user>/wa-<id>.<ext>). MY PAPERS lists the latest 10;
// a number reply sends a private link that works for 10 minutes.
//
// Rule 00 (nothing medicine-related on WhatsApp): health papers are never taken. A caption or file name with health
// words is refused before anything is downloaded, and the Yes button itself says health papers are not saved here.
// Files are never sent to any AI. Pure logic: every database / Meta / storage call goes through VaultOps (handler.ts).
import type { Inbound, Lang } from "./bot.ts";

export type Held = { id: string; mime: string; name: string | null; caption: string | null };
export type Paper = { id: string; title: string; mime: string; created_at: string };
export type SaveOne = "saved" | "too_big" | "bad_type" | "limit";
export type VaultState = { step: "hold"; files: Held[] } | { step: "pick"; ids: string[] };
export type VaultOps = {
  /** The vault step waiting for this number (wa_pending 'vault_hold' / 'vault_pick'); other = another step is waiting. */
  state(n: string): Promise<{ vault: VaultState | null; other: boolean }>;
  /** Adds one file to the waiting question (atomic, max 10); returns how many are waiting, or 0 when full. */
  hold(n: string, f: Held): Promise<number>;
  setPick(n: string, ids: string[]): Promise<void>;
  clear(n: string): Promise<void>;
  /** The Vault account for this number: the linked app account, else the WhatsApp account (made now if needed). */
  account(n: string, name: string | null): Promise<{ created: boolean }>;
  /** Downloads one file from Meta, stores it in the person's Vault and records it. */
  save(n: string, f: Held, title: string): Promise<SaveOne>;
  papers(n: string): Promise<Paper[]>;
  /** A 10-minute private link to one of the person's own papers (null when it is not theirs). */
  link(n: string, id: string): Promise<string | null>;
};

export const VAULT_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
export const HOLD_MAX = 10;
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);

// Health words in a caption or file name (en / te / hi). Broad on purpose: a refused bill can be re-sent without the
// word; a saved prescription cannot be unsent.
const HEALTH = /(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్‌రే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i;
// v22 (owner, 27 Nov 2026: "this is about WhatsApp, not transactions, so medicine-related certificates are OK"):
// a business licence or certificate (drug licence, pharmacy registration, GST certificate) may be saved even when its
// caption names drugs / pharmacy — unless it also names a personal health paper (prescription, report, test, bill).
const PAPER_OK = /(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i;
const PERSONAL_HEALTH = /(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్‌రే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i;
export const looksHealth = (s: string | null | undefined) =>
  !!s && HEALTH.test(s) && !(PAPER_OK.test(s) && !PERSONAL_HEALTH.test(s));

const MY_PAPERS = /^(my papers|my files|papers|files|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i;
const YES = /^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i;
const NO = /^(2|no|n|cancel|వద్దు|రద్దు)$/i;
const LEAVE = /^(0|menu|hi|hello|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు)$/i;

export function heldFrom(m: Inbound): Held | null {
  if (!m.media || (m.kind !== "image" && m.kind !== "document")) return null;
  return { id: m.media.id, mime: m.media.mime, name: m.media.filename, caption: m.media.caption?.trim() || null };
}

/** Title shown in MY PAPERS: the caption, else the file name, else "Photo / PDF · date" (India time). */
export function titleOf(f: Held, now: number): string {
  const d = new Date(now + 330 * 60_000);
  const day = `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const base = (f.caption ?? f.name ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  return base || `${f.mime === "application/pdf" ? "PDF" : "Photo"} · ${day}`;
}

const healthNo = (l: Lang) => T(l,
  "🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్‌లో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ పదం లేకుండా మళ్ళీ పంపండి.",
  "🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");

function askText(l: Lang, count: number): string {
  const head = count > 1
    ? T(l, `📁 ${count} ఫైల్స్ మీ ఉచిత *Fingertip Vault* లో సేవ్ చేయాలా?`, `📁 Save these ${count} files to your free *Fingertip Vault*?`)
    : T(l, "📁 దీన్ని మీ ఉచిత *Fingertip Vault* లో సేవ్ చేయాలా?", "📁 Save this to your free *Fingertip Vault*?");
  return [head,
    T(l, "1 – అవును, సేవ్ చేయండి (ఇది ఆరోగ్య పత్రం కాదు)", "1 – Yes, save (it is not a health paper)"),
    T(l, "2 – వద్దు", "2 – No"),
    T(l, `ఇంకా ఫైల్స్ ఉంటే ఇప్పుడే పంపండి (${HOLD_MAX} వరకు), తర్వాత 1.`, `More files? Send them now (up to ${HOLD_MAX}), then 1.`),
    T(l, "మీ వాట్సాప్ నంబరే మీ ఖాతా — పాస్‌వర్డ్ అవసరం లేదు. ఆరోగ్య పత్రాలు ఇక్కడ సేవ్ కావు.",
      "Your WhatsApp number is your account — no password needed. Health papers are not saved here."),
  ].join("\n");
}

function papersText(l: Lang, ps: Paper[]): string {
  if (!ps.length) return T(l, "📁 మీ Vault లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి.", "📁 No papers in your Vault yet. Send a photo or PDF here.");
  const lines = ps.map((p, i) => `${i + 1}. ${p.mime === "application/pdf" ? "📄" : "🖼️"} ${p.title}`);
  return [T(l, "📁 మీ పత్రాలు (తాజా 10):", "📁 Your papers (latest 10):"), ...lines,
    T(l, "చూడడానికి ఆ సంఖ్య పంపండి (లింక్ 10 నిమిషాలు పనిచేస్తుంది).", "Reply a number to open it (the link works for 10 minutes).")].join("\n");
}

export async function handleVault(m: Inbound, lang: Lang, ops: VaultOps): Promise<string | null | undefined> {
  const n = m.from;
  const f = heldFrom(m);
  if (f) {
    if (!VAULT_MIME.includes(f.mime)) {
      return T(lang, "ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.", "Only photos (JPG, PNG) and PDFs can be saved.");
    }
    if (looksHealth(f.caption) || looksHealth(f.name)) return healthNo(lang);
    const { vault, other } = await ops.state(n);
    if (other) return undefined; // another step (shop, Seva …) is waiting: leave the file to it
    const count = await ops.hold(n, f);
    if (count === 0) return T(lang, `ఒకేసారి ${HOLD_MAX} ఫైల్స్ వరకు. ముందు 1 పంపి ఇవి సేవ్ చేయండి.`, `Up to ${HOLD_MAX} files at a time. Send 1 to save these first.`);
    // First file: ask. Later files join quietly; every 5th file reminds once.
    if (count === 1 || vault?.step !== "hold") return askText(lang, count);
    return count % 5 === 0 ? T(lang, `➕ ${count} ఫైల్స్ వేచి ఉన్నాయి. సేవ్ చేయడానికి 1.`, `➕ ${count} files waiting. Send 1 to save.`) : null;
  }
  if (m.kind !== "text") return undefined;
  const t = m.text.trim();
  if (MY_PAPERS.test(t)) {
    const { other } = await ops.state(n);
    if (other) await ops.clear(n);
    const ps = await ops.papers(n);
    if (ps.length) await ops.setPick(n, ps.map((p) => p.id)); else await ops.clear(n);
    return papersText(lang, ps);
  }
  const { vault } = await ops.state(n);
  if (!vault) return undefined;
  if (LEAVE.test(t) || m.forwarded || /https?:\/\//i.test(t)) { await ops.clear(n); return undefined; }

  if (vault.step === "pick") {
    const k = /^\d{1,2}$/.test(t) ? Number(t) : 0;
    const id = k ? vault.ids[k - 1] : undefined;
    if (!id) { await ops.clear(n); return undefined; }
    const url = await ops.link(n, id);
    return url ? T(lang, `🔐 మీ పత్రం (10 నిమిషాలు): ${url}`, `🔐 Your paper (10 minutes): ${url}`)
      : T(lang, "ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.", "That paper was not found. Send MY PAPERS again.");
  }

  // step "hold"
  if (NO.test(t)) { await ops.clear(n); return T(lang, "సరే, సేవ్ చేయలేదు.", "OK, nothing saved."); }
  if (!YES.test(t)) return askText(lang, vault.files.length);
  await ops.clear(n);
  const acc = await ops.account(n, m.name ?? null);
  let saved = 0, big = 0, bad = 0, full = false;
  for (const file of vault.files) {
    const r = await ops.save(n, file, titleOf(file, Date.now()));
    if (r === "saved") saved++; else if (r === "too_big") big++; else if (r === "bad_type") bad++; else { full = true; break; }
  }
  const out: string[] = [];
  if (acc.created) out.push(T(lang, "🎉 మీ ఉచిత Fingertip Vault సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా.", "🎉 Your free Fingertip Vault is ready — this WhatsApp number is your account."));
  if (saved) out.push(T(lang, `✅ ${saved} పత్రం(లు) Vault లో సేవ్ అయ్యాయి.`, `✅ Saved ${saved} paper${saved === 1 ? "" : "s"} to your Vault.`));
  if (big) out.push(T(lang, `⚠️ ${big} ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.`, `⚠️ ${big} file(s) over 10 MB — send a smaller one.`));
  if (bad) out.push(T(lang, `⚠️ ${bad} ఫైల్ ఫోటో/PDF కాదు.`, `⚠️ ${bad} file(s) were not a photo or PDF.`));
  if (full) out.push(T(lang, "⚠️ Vault నిండింది (500 పత్రాలు).", "⚠️ Your Vault is full (500 papers)."));
  out.push(T(lang, "చూడడానికి MY PAPERS పంపండి.", "To see them, send MY PAPERS."));
  return out.join("\n");
}
