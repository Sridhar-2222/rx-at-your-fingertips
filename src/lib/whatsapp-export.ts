// WhatsApp "Export chat" import (owner, 9 Nov 2026: "build the WhatsApp export chat import"). In WhatsApp:
// chat → ⋮ → More → Export chat → (Include media) → Share → Bharose AI Store. WhatsApp hands over either one .zip
// (chat text + media) or the chat .txt plus the media files separately; both are read here, ON THE PHONE.
// Links become the person's own Vault items (text only, owner only); photos, videos, PDFs and the chat text stay
// on the phone (lib/phone-papers.ts). Nothing is sent to any server.
import { unzipSync } from "fflate";
import { sourceOf } from "@/lib/vault-save";

export type ChatMessage = { date: string; time: string; sender: string; text: string };
export type WhatsAppExport = { chatName: string; messages: ChatMessage[]; media: File[]; chatFile: File; dropped: number };
export type NewSaved = { url: string; title: string | null; note: string; category: string; source: string | null };
export type ImportPlan = { links: NewSaved[]; media: { file: File; note: string }[]; duplicates: number };

// Limits that keep a phone safe from huge or hostile zips.
export const ZIP_LIMITS = { entries: 2000, entryBytes: 200 * 1024 * 1024, totalBytes: 1024 * 1024 * 1024 };

const INVISIBLE = /^[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/;
const DATE = String.raw`(\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4})`;
const TIME = String.raw`(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:[\s\u202f\u00a0]?[AaPp]\.?\s?[Mm]\.?)?)`;
// Android: "09/11/2026, 20:15 - Ravi: hi"   iOS: "[09/11/2026, 8:15:33 PM] Ravi: hi"
const ANDROID = new RegExp(String.raw`^${DATE},?\s${TIME}\s[-–]\s(.*)$`);
const IOS = new RegExp(String.raw`^\[${DATE},?\s${TIME}\]\s(.*)$`);
const URL_RE = /https?:\/\/[^\s<>"'`]+/gi;

function header(line: string): { date: string; time: string; rest: string } | null {
  const m = ANDROID.exec(line) ?? IOS.exec(line);
  return m ? { date: m[1]!, time: m[2]!.replace(/[\u202f\u00a0]/g, " "), rest: m[3]! } : null;
}

/** Every message with a sender (system lines such as "Messages are end-to-end encrypted" are left out). */
export function parseChat(text: string): ChatMessage[] {
  const out: ChatMessage[] = [];
  let cur: ChatMessage | null = null;
  let inSystem = false;
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.replace(INVISIBLE, "");
    const h = header(line);
    if (h) {
      const colon = h.rest.indexOf(": ");
      if (colon > 0 && colon <= 80) {
        cur = { date: h.date, time: h.time, sender: h.rest.slice(0, colon).replace(INVISIBLE, "").trim(), text: h.rest.slice(colon + 2) };
        out.push(cur);
        inSystem = false;
      } else { cur = null; inSystem = true; }
    } else if (cur && !inSystem) {
      cur.text += `\n${line}`;
    }
  }
  return out;
}

/** Looks like a WhatsApp chat text: at least one of its first non-empty lines starts with a WhatsApp date. */
export function looksLikeChat(text: string): boolean {
  return text.replace(/\r/g, "").split("\n").map((l) => l.replace(INVISIBLE, "")).filter((l) => l.trim()).slice(0, 8).some((l) => header(l) !== null);
}

/** "WhatsApp Chat with Ravi.zip" → "Ravi"; "WhatsApp Chat - Family.zip" → "Family". */
export function chatNameFrom(fileName: string): string {
  const base = fileName.replace(/^.*[\\/]/, "").replace(/\.(zip|txt)$/i, "").trim();
  const m = /whatsapp\s+chat\s*(?:with|-|–)?\s*(.+)$/i.exec(base);
  const name = (m ? m[1]! : base === "_chat" ? "" : base).trim();
  return name.slice(0, 80) || "WhatsApp chat";
}

const MIME: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic",
  mp4: "video/mp4", "3gp": "video/3gpp", mov: "video/quicktime", m4v: "video/mp4", webm: "video/webm",
  opus: "audio/ogg", ogg: "audio/ogg", m4a: "audio/mp4", mp3: "audio/mpeg", aac: "audio/aac", amr: "audio/amr",
  pdf: "application/pdf", txt: "text/plain", vcf: "text/vcard", csv: "text/csv",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
export function mimeFromName(name: string): string {
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "";
  return MIME[ext] ?? "application/octet-stream";
}
const isZip = (f: File) => /\.zip$/i.test(f.name) || /zip/i.test(f.type);
const isChatName = (n: string) => /(^|[\\/])_chat\.txt$/i.test(n) || /whatsapp\s+chat/i.test(n);

/** Unzips on the phone with size limits; entry names are reduced to their last part (no folders, no "../"). */
export function unzipExport(bytes: Uint8Array): { files: File[]; dropped: number } {
  let count = 0, total = 0, dropped = 0;
  const entries = unzipSync(bytes, {
    filter: (f) => {
      if (f.name.endsWith("/") || /(^|\/)__MACOSX\//.test(f.name)) return false;
      if (count >= ZIP_LIMITS.entries || f.originalSize > ZIP_LIMITS.entryBytes || total + f.originalSize > ZIP_LIMITS.totalBytes) { dropped++; return false; }
      count++; total += f.originalSize;
      return true;
    },
  });
  const files = Object.entries(entries).map(([name, data]) => {
    const base = name.replace(/^.*[\\/]/, "") || "file";
    return new File([data as BlobPart], base, { type: mimeFromName(base) });
  });
  return { files, dropped };
}

/** Finds a WhatsApp export among shared or chosen files; null when there is none. */
export async function readWhatsAppExport(files: File[]): Promise<WhatsAppExport | null> {
  let pool = files;
  let dropped = 0;
  let zipName: string | null = null;
  const zip = files.find(isZip);
  if (zip) {
    try {
      const out = unzipExport(new Uint8Array(await zip.arrayBuffer()));
      if (out.files.some((f) => /\.txt$/i.test(f.name))) {
        pool = [...files.filter((f) => f !== zip), ...out.files];
        dropped = out.dropped;
        zipName = zip.name;
      }
    } catch { /* not a readable zip: treat as an ordinary file */ }
  }
  const texts = pool.filter((f) => /\.txt$/i.test(f.name) || f.type === "text/plain");
  let chatFile: File | null = texts.find((f) => isChatName(f.name)) ?? null;
  let text = chatFile ? await chatFile.text() : "";
  if (!chatFile || !looksLikeChat(text)) {
    chatFile = null;
    for (const f of texts) {
      if (f.size > 50 * 1024 * 1024) continue;
      const t = await f.text();
      if (looksLikeChat(t)) { chatFile = f; text = t; break; }
    }
  }
  if (!chatFile) return null;
  const messages = parseChat(text);
  if (!messages.length) return null;
  const chatName = chatNameFrom(zipName ?? chatFile.name);
  return { chatName, messages, media: pool.filter((f) => f !== chatFile && !isZip(f)), chatFile, dropped };
}

const stamp = (m: ChatMessage) => `${m.sender} · ${m.date} ${m.time}`;

/** What will be saved: each new link once (with who sent it and when), and each media file with its message. */
export function planImport(exp: Pick<WhatsAppExport, "chatName" | "messages" | "media">, category: string, existingUrls: Iterable<string> = []): ImportPlan {
  const seen = new Set(existingUrls);
  const links: NewSaved[] = [];
  let duplicates = 0;
  const names = exp.media.map((f) => f.name).filter(Boolean);
  const noteFor = new Map<string, string>();
  for (const m of exp.messages) {
    const attached = names.filter((n) => m.text.includes(n));
    let words = m.text;
    for (const n of attached) words = words.split(n).join(" ");
    words = words.replace(URL_RE, " ").replace(/<attached:\s*>|\(file attached\)|<Media omitted>/gi, " ").replace(/\s+/g, " ").trim();
    for (const n of attached) if (!noteFor.has(n)) noteFor.set(n, [stamp(m), words].filter(Boolean).join(" · ").slice(0, 2000));
    for (const raw of m.text.match(URL_RE) ?? []) {
      const url = raw.replace(/[).,!?;:*_~]+$/, "");
      if (url.length > 2000) continue;
      if (seen.has(url)) { duplicates++; continue; }
      seen.add(url);
      links.push({ url, title: (words || sourceOf(url) || "").slice(0, 200) || null, note: `${stamp(m)} · WhatsApp: ${exp.chatName}`.slice(0, 2000), category, source: sourceOf(url) });
    }
  }
  const media = exp.media.map((file) => ({ file, note: (noteFor.get(file.name) ?? `WhatsApp: ${exp.chatName}`).slice(0, 2000) }));
  return { links, media, duplicates };
}

/** Counts for the preview line ("7 links, 12 photos, 2 videos, 3 other files"). */
export function mediaCounts(files: File[]): { photos: number; videos: number; others: number } {
  let photos = 0, videos = 0, others = 0;
  for (const f of files) {
    const t = f.type || mimeFromName(f.name);
    if (t.startsWith("image/")) photos++; else if (t.startsWith("video/")) videos++; else others++;
  }
  return { photos, videos, others };
}

const p = (en: string, te: string) => ({ en, te });
export const waImportUi = {
  title: p("WhatsApp chat", "WhatsApp చాట్"),
  found: p("messages", "సందేశాలు"),
  links: p("links", "లింకులు"),
  photos: p("photos", "ఫోటోలు"),
  videos: p("videos", "వీడియోలు"),
  others: p("other files", "ఇతర ఫైల్స్"),
  keepLinks: p("Save the links to my Bharose Store", "లింకులను నా భరోసే స్టోర్‌లో సేవ్ చేయండి"),
  keepMedia: p("Keep photos, videos and files on this phone", "ఫోటోలు, వీడియోలు, ఫైల్స్ ఈ ఫోన్‌లో ఉంచండి"),
  keepChat: p("Keep the chat text on this phone", "చాట్ టెక్స్ట్ ఈ ఫోన్‌లో ఉంచండి"),
  import: p("Import", "దిగుమతి చేయండి"),
  working: p("Importing…", "దిగుమతి అవుతోంది…"),
  already: p("already saved, skipped", "ఇప్పటికే ఉన్నాయి, వదిలేశాం"),
  done: p("Imported", "దిగుమతి అయింది"),
  refused: p("Not kept (programs or web pages)", "ఉంచలేదు (ప్రోగ్రామ్‌లు లేదా వెబ్ పేజీలు)"),
  tooBig: p("files were too big or too many and were left out", "ఫైల్స్ చాలా పెద్దవి లేదా చాలా ఎక్కువ, వదిలేశాం"),
  notChat: p("This is not a WhatsApp chat export. In WhatsApp: open the chat → ⋮ → More → Export chat.", "ఇది WhatsApp చాట్ ఎక్స్‌పోర్ట్ కాదు. WhatsApp లో: చాట్ తెరవండి → ⋮ → More → Export chat."),
  how: p("Import a WhatsApp chat", "WhatsApp చాట్ దిగుమతి చేయండి"),
  steps: p(
    "In WhatsApp: open the chat → ⋮ → More → Export chat → Include media → choose Bharose Store. Or save the export and choose it here.",
    "WhatsApp లో: చాట్ తెరవండి → ⋮ → More → Export chat → Include media → భరోసే స్టోర్ ఎంచుకోండి. లేదా ఎక్స్‌పోర్ట్‌ను సేవ్ చేసి ఇక్కడ ఎంచుకోండి.",
  ),
  choose: p("Choose the export (.zip or .txt + files)", "ఎక్స్‌పోర్ట్ ఎంచుకోండి (.zip లేదా .txt + ఫైల్స్)"),
  reading: p("Reading the chat on this phone…", "చాట్‌ను ఈ ఫోన్‌లో చదువుతోంది…"),
  privacy: p("Read on this phone only. Links go to your private Bharose Store; files stay on this phone.", "ఈ ఫోన్‌లోనే చదువుతుంది. లింకులు మీ ప్రైవేట్ భరోసే స్టోర్‌కు; ఫైల్స్ ఈ ఫోన్‌లోనే."),
};
