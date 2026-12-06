// v23 (owner, 27-28 Nov 2026: "a simple forward with save"; "if so much formalities ... not going to be valued"):
// forward or send a photo / PDF → it is saved at once ("✅ Saved"), no question, no "1". Many files in a row get one
// reply (then a count every 5th). The caption, else the file name, is its name. UNDO removes the last paper the bot
// saved (within an hour). A word from a paper's name (PAN, GST …) or MY PAPERS + a number sends the FILE ITSELF back
// in this chat (no 10-minute link to open).
// v22: business licences / certificates allowed even with drug or pharmacy words (see PAPER_OK below).
// v21: the WhatsApp number is the account (made the first time a paper is saved; numbers already linked from the app
// use that account). Files: customer_vault.vault_documents + storage customer-vault/<user>/wa-<id>.<ext>.
//
// Rule 00 (nothing medicine-related on WhatsApp): health papers are never taken. A caption or file name with health
// words is refused before anything is downloaded. Files are never sent to any AI. Pure logic: every database / Meta /
// storage call goes through VaultOps (handler.ts).
import type { Inbound, Lang, Out } from "./bot.ts";

export type Held = { id: string; mime: string; name: string | null; caption: string | null };
export type Paper = { id: string; title: string; mime: string; created_at: string };
export type SaveOne = "saved" | "too_big" | "bad_type" | "limit";
/** "hold" is only left over from v22 (files waiting for "1"); v23 never makes it. */
export type VaultState = { step: "hold"; files: Held[] } | { step: "pick"; ids: string[]; items?: Paper[] };
export type VaultOps = {
  /** The vault step waiting for this number (wa_pending 'vault_hold' / 'vault_pick'); other = another step is waiting. */
  state(n: string): Promise<{ vault: VaultState | null; other: boolean }>;
  setPick(n: string, items: Paper[]): Promise<void>;
  clear(n: string): Promise<void>;
  /** The Vault account for this number: the linked app account, else the WhatsApp account (made now if needed). */
  account(n: string, name: string | null): Promise<{ created: boolean }>;
  /** Downloads one file from Meta, stores it in the person's Vault and records it. */
  save(n: string, f: Held, title: string): Promise<SaveOne>;
  /** Latest 10 papers, newest first. */
  papers(n: string): Promise<Paper[]>;
  /** Own papers whose name has every word (latest 10). */
  find(n: string, words: string[]): Promise<Paper[]>;
  /** A short-lived private link to one of the person's own papers (null when it is not theirs). */
  link(n: string, id: string): Promise<string | null>;
  /** Deletes one of the person's own WhatsApp-saved papers from the last hour (false = not allowed / not found). */
  remove(n: string, id: string): Promise<boolean>;
};

export const VAULT_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);

// Health words in a caption or file name (en / te / hi). Broad on purpose: a refused bill can be re-sent without the
// word; a saved prescription should not be kept here.
const HEALTH = /(prescri|\brx\b|medic|tablet|capsule|syrup|injection|\bdrug|pharma|chemist|hospital|clinic|doctor|\bdr\.?\s|patient|diagnos|\blab\b|laborator|report|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|opd|\bipd\b|vaccin|insurance claim|health)|(ప్రిస్క్రిప్షన్|మందు|మాత్ర|సిరప్|ఇంజెక్షన్|ఆసుపత్రి|హాస్పిటల్|డాక్టర్|రిపోర్ట్|స్కాన్|ఎక్స్‌రే|రక్త|షుగర్|పరీక్ష|రోగి|వైద్య)|(दवा|डॉक्टर|अस्पताल|रिपोर्ट|पर्चा)/i;
// v22: a business licence or certificate (drug licence, pharmacy registration, GST certificate) may be saved even when
// its caption names drugs / pharmacy — unless it also names a personal health paper (prescription, report, test, bill).
const PAPER_OK = /(licen[cs]e|certificate|registration|\bform\s?\d+|లైసెన్స్|సర్టిఫికెట్|రిజిస్ట్రేషన్|लाइसेंस|प्रमाण)/i;
const PERSONAL_HEALTH = /(prescri|\brx\b|report|\blab\b|laborator|scan\b|x-?ray|\bmri\b|\bct\b|ultrasound|ecg|blood|sugar|thyroid|discharge|patient|diagnos|vaccin|insurance claim|\bbill\b|receipt|invoice)|(ప్రిస్క్రిప్షన్|రిపోర్ట్|స్కాన్|ఎక్స్‌రే|రక్త|షుగర్|పరీక్ష|రోగి|బిల్లు)|(रिपोर्ट|पर्चा)/i;
export const looksHealth = (s: string | null | undefined) =>
  !!s && HEALTH.test(s) && !(PAPER_OK.test(s) && !PERSONAL_HEALTH.test(s));

const MY_PAPERS = /^(my[ _]papers|my files|papers|files|vault papers|file bank papers|bharose store papers|నా పత్రాలు|పత్రాలు|నా ఫైల్స్)$/i;
const UNDO = /^(undo|delete|remove|తీసేయి|తీసేయండి|తొలగించు|తొలగించండి|వద్దు అది)$/i;
const YES = /^(1|yes|y|ok|save|అవును|సరే|సేవ్)$/i;
const NO = /^(2|no|n|cancel|వద్దు|రద్దు)$/i;
const LEAVE = /^(0|menu|hi|hello|hai|namaste|నమస్తే|హాయ్|stop|start|english|telugu|తెలుగు|help|thanks|thank you|ok|okay|yes|no)$/i;
/** Papers saved this close together count as one batch (one reply). */
export const BATCH_MS = 45_000;

export function heldFrom(m: Inbound): Held | null {
  if (!m.media || (m.kind !== "image" && m.kind !== "document")) return null;
  return { id: m.media.id, mime: m.media.mime, name: m.media.filename, caption: m.media.caption?.trim() || null };
}

/** Name shown in MY PAPERS: the caption, else the file name, else "Photo / PDF · date" (India time). */
export function titleOf(f: Held, now: number): string {
  const d = new Date(now + 330 * 60_000);
  const day = `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const base = (f.caption ?? f.name ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  return base || `${f.mime === "application/pdf" ? "PDF" : "Photo"} · ${day}`;
}

/** Words to look a paper up by (1-3 words of 2-30 letters), or null when the text is not a lookup. */
export function lookupWords(t: string): string[] | null {
  const s = t.replace(/\s+/g, " ").trim();
  if (!s || s.length > 40 || LEAVE.test(s) || /^\d+$/.test(s) || /https?:\/\/|www\./i.test(s)) return null;
  const w = s.split(" ");
  if (w.length > 3 || w.some((x) => x.length < 2 || x.length > 30 || !/^[\p{L}\p{M}\p{N}.\-]+$/u.test(x))) return null;
  return w;
}

/** The file itself as a WhatsApp message (photos as photos; PDFs, HEIC and WebP as documents). */
export function fileOut(p: Paper, url: string): Out {
  if (p.mime === "image/jpeg" || p.mime === "image/png") return { image: { link: url, caption: p.title } };
  const ext = p.mime === "application/pdf" ? "pdf" : p.mime.split("/")[1] ?? "file";
  const base = p.title.replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "").trim().slice(0, 60) || "paper";
  return { document: { link: url, filename: base.toLowerCase().endsWith(`.${ext}`) ? base : `${base}.${ext}`, caption: p.title } };
}

const healthNo = (l: Lang) => T(l,
  "🚫 ఆరోగ్య పత్రాలు (ప్రిస్క్రిప్షన్, రిపోర్ట్, మెడికల్ బిల్లు) వాట్సాప్‌లో సేవ్ చేయలేము. ఇది ఆరోగ్య పత్రం కాకపోతే, ఆ పదం లేకుండా మళ్ళీ పంపండి.",
  "🚫 Health papers (prescriptions, reports, medical bills) can't be saved on WhatsApp. If this is not a health paper, send it again without that word.");

function listText(l: Lang, ps: Paper[], head: string): string {
  const lines = ps.map((p, i) => `${i + 1}. ${p.mime === "application/pdf" ? "📄" : "🖼️"} ${p.title}`);
  return [head, ...lines, T(l, "కావాల్సిన దాని సంఖ్య పంపండి — ఫైల్ ఇక్కడే వస్తుంది.", "Reply a number and the file comes right here.")].join("\n");
}

async function sendFile(n: string, p: Paper, lang: Lang, ops: VaultOps): Promise<string | Out[]> {
  const url = await ops.link(n, p.id);
  return url ? [fileOut(p, url)] : T(lang, "ఈ పత్రం దొరకలేదు. MY PAPERS పంపండి.", "That paper was not found. Send MY PAPERS.");
}

/** Saves files at once and says so (one reply per batch). */
async function saveNow(m: Inbound, lang: Lang, ops: VaultOps, files: Held[]): Promise<string | null> {
  const n = m.from;
  const acc = await ops.account(n, m.name ?? null);
  // Papers saved just before this one = the same batch of forwards: stay quiet (a count every 5th). Counted BEFORE
  // saving, so two files handled at the same moment both answer rather than both staying silent.
  const t0 = Date.now();
  const before = (await ops.papers(n)).filter((p) => t0 - new Date(p.created_at).getTime() < BATCH_MS).length;
  let saved = 0, big = 0, bad = 0, full = false;
  for (const file of files) {
    const r = await ops.save(n, file, titleOf(file, Date.now()));
    if (r === "saved") saved++; else if (r === "too_big") big++; else if (r === "bad_type") bad++; else { full = true; break; }
  }
  const out: string[] = [];
  if (big) out.push(T(lang, "⚠️ ఫైల్ 10 MB కంటే పెద్దది — చిన్నది పంపండి.", "⚠️ That file is over 10 MB — send a smaller one."));
  if (bad) out.push(T(lang, "⚠️ ఇది ఫోటో/PDF కాదు.", "⚠️ That was not a photo or PDF."));
  if (full) out.push(T(lang, "⚠️ భరోసే స్టోర్ నిండింది (500 పత్రాలు).", "⚠️ Your Bharose Store is full (500 papers)."));
  if (!saved) return out.join("\n") || null;
  const now = Date.now();
  if (before > 0 && !acc.created && !out.length) {
    const total = before + saved;
    return total % 5 === 0 ? T(lang, `✅ ${total} పత్రాలు సేవ్ అయ్యాయి.`, `✅ ${total} papers saved.`) : null;
  }
  const f = files[0];
  const named = !!(f.caption || f.name);
  if (acc.created) out.unshift(T(lang, "🎉 మీ ఉచిత భరోసే స్టోర్ సిద్ధం — ఈ వాట్సాప్ నంబరే మీ ఖాతా, పాస్‌వర్డ్ అవసరం లేదు.",
    "🎉 Your free Bharose Store is ready — this WhatsApp number is your account, no password needed."));
  out.push(files.length === 1
    ? T(lang, `✅ సేవ్ అయింది: ${titleOf(f, now)}`, `✅ Saved: ${titleOf(f, now)}`)
    : T(lang, `✅ ${saved} పత్రాలు సేవ్ అయ్యాయి.`, `✅ ${saved} papers saved.`));
  out.push(named || files.length > 1
    ? T(lang, "తిరిగి కావాలంటే దాని పేరులోని పదం (ఉదా. PAN) లేదా MY PAPERS పంపండి. తప్పు ఫైల్ అయితే UNDO.",
      "To get it back, send a word from its name (e.g. PAN) or MY PAPERS. Wrong file? Send UNDO.")
    : T(lang, "చిట్కా: ఫోటోతో పాటు పేరు (ఉదా. PAN card) రాస్తే ఆ పదంతో వెతకవచ్చు. తిరిగి కావాలంటే MY PAPERS. తప్పు ఫైల్ అయితే UNDO.",
      "Tip: add a caption (e.g. PAN card) to find it by that word. To get it back, send MY PAPERS. Wrong file? Send UNDO."));
  return out.join("\n");
}

export async function handleVault(m: Inbound, lang: Lang, ops: VaultOps): Promise<string | Out[] | null | undefined> {
  const n = m.from;
  const f = heldFrom(m);
  if (f) {
    if (!VAULT_MIME.includes(f.mime)) {
      return T(lang, "ఫోటో (JPG, PNG) లేదా PDF మాత్రమే సేవ్ చేయగలము.", "Only photos (JPG, PNG) and PDFs can be saved.");
    }
    if (looksHealth(f.caption) || looksHealth(f.name)) return healthNo(lang);
    const { vault, other } = await ops.state(n);
    if (other) return undefined; // another step (shop, Seva …) is waiting: leave the file to it
    // A v22 question still waiting: save those files too.
    const files = vault?.step === "hold" ? [...vault.files.filter((x) => x.id !== f.id), f] : [f];
    if (vault) await ops.clear(n);
    return saveNow(m, lang, ops, files);
  }
  if (m.kind !== "text") return undefined;
  const t = m.text.trim();
  if (MY_PAPERS.test(t)) {
    const { other } = await ops.state(n);
    if (other) await ops.clear(n);
    const ps = await ops.papers(n);
    if (!ps.length) { await ops.clear(n); return T(lang, "📁 మీ భరోసే స్టోర్ లో ఇంకా పత్రాలు లేవు. ఫోటో లేదా PDF ఇక్కడ పంపండి లేదా ఫార్వర్డ్ చేయండి.", "📁 No papers in your Bharose Store yet. Send or forward a photo or PDF here."); }
    await ops.setPick(n, ps);
    return listText(lang, ps, T(lang, "📁 మీ పత్రాలు (తాజా 10):", "📁 Your papers (latest 10):"));
  }
  if (UNDO.test(t)) {
    const last = (await ops.papers(n))[0];
    if (last && await ops.remove(n, last.id)) {
      await ops.clear(n);
      return T(lang, `🗑️ తీసేశాం: ${last.title}`, `🗑️ Removed: ${last.title}`);
    }
    return T(lang, "గత గంటలో ఇక్కడ సేవ్ చేసిన పత్రం ఏదీ లేదు. పాతవి భరోసే స్టోర్ పేజీలో తీసేయవచ్చు.",
      "Nothing saved here in the last hour to remove. Older papers can be removed on the Bharose Store page.");
  }
  const { vault } = await ops.state(n);
  if (!vault) return undefined;
  if (LEAVE.test(t) && !YES.test(t) && !NO.test(t) || m.forwarded || /https?:\/\//i.test(t)) { await ops.clear(n); return undefined; }

  if (vault.step === "pick") {
    const k = /^\d{1,2}$/.test(t) ? Number(t) : 0;
    const id = k ? vault.ids[k - 1] : undefined;
    if (!id) { await ops.clear(n); return undefined; } // not a number: the lookup / other parts get it
    const p = vault.items?.find((x) => x.id === id) ?? (await ops.papers(n)).find((x) => x.id === id);
    if (!p) return T(lang, "ఈ పత్రం దొరకలేదు. MY PAPERS మళ్ళీ పంపండి.", "That paper was not found. Send MY PAPERS again.");
    return sendFile(n, p, lang, ops);
  }

  // step "hold" (left over from v22)
  if (NO.test(t)) { await ops.clear(n); return T(lang, "సరే, సేవ్ చేయలేదు.", "OK, nothing saved."); }
  if (!YES.test(t)) { await ops.clear(n); return undefined; }
  await ops.clear(n);
  return saveNow(m, lang, ops, vault.files);
}

/** v23: a word from a paper's name (PAN, GST, Aadhaar …) sends that paper. Runs after the other bot parts, so their
 *  words win; undefined = no paper has that name (the menu answers as before). */
export async function handleVaultFind(m: Inbound, lang: Lang, ops: VaultOps): Promise<string | Out[] | undefined> {
  if (m.kind !== "text" || m.media || m.forwarded) return undefined;
  const words = lookupWords(m.text);
  if (!words) return undefined;
  const { other } = await ops.state(m.from);
  if (other) return undefined;
  const ps = await ops.find(m.from, words);
  if (!ps.length) return undefined;
  if (ps.length === 1) return sendFile(m.from, ps[0], lang, ops);
  await ops.setPick(m.from, ps);
  return listText(lang, ps, T(lang, `📁 "${words.join(" ")}" ఉన్న పత్రాలు:`, `📁 Papers with "${words.join(" ")}":`));
}
