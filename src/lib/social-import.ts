// Instagram and YouTube bulk import (owner, 9 Nov 2026: "Build the Instagram and YouTube bulk import next").
// Instagram "Download your information" (JSON or HTML) and Google Takeout (YouTube) are read ON THE PHONE.
// Only the small list files inside the zip are read (saved/liked posts, collections, playlists, subscriptions,
// watch history); photos and videos in the zip are streamed past and never unpacked, so a 2 GB download is fine.
// The links found go to the person's own Bharose AI Store → Saved (customer_vault.saved_items, text only).
import { Unzip, UnzipInflate, UnzipPassThrough } from "fflate";

export type SocialSource = "Instagram" | "YouTube";
export type SocialItem = { url: string; title: string; group: string; source: SocialSource; at: number | null };
export type TextEntry = { path: string; text: string };

/** Per list file and in all; media files are never read. */
export const READ_LIMITS = { entryBytes: 150 * 1024 * 1024, totalBytes: 400 * 1024 * 1024 };

// ---- Which files matter -------------------------------------------------------------------------------------------
const IG_FILE = /(^|\/)(saved_posts|saved_collections|liked_posts)\.(json|html?)$/i;
const YT_PLAYLIST = /(^|\/)playlists\/[^/]+\.csv$/i;
const YT_SUBS = /(^|\/)subscriptions\/[^/]*\.csv$/i;
const YT_HISTORY = /(^|\/)history\/watch-history\.(json|html?)$/i;
/** True for the list files this import reads (everything else in an export is skipped unread). */
export const wanted = (path: string) => IG_FILE.test(path) || YT_PLAYLIST.test(path) || YT_SUBS.test(path) || YT_HISTORY.test(path);

// ---- Reading files and zips (streaming) ---------------------------------------------------------------------------
const decoder = () => new TextDecoder("utf-8");
const join = (parts: Uint8Array[], n: number) => { const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

/** Streams a zip and returns only the wanted list files as text. Media entries are skipped without unpacking. */
export async function readZipLists(file: Blob, limits = READ_LIMITS): Promise<{ entries: TextEntry[]; skippedBig: number }> {
  const entries: TextEntry[] = [];
  let total = 0, skippedBig = 0;
  const pending: Promise<void>[] = [];
  const unzip = new Unzip();
  unzip.register(UnzipInflate);
  unzip.register(UnzipPassThrough);
  unzip.onfile = (f) => {
    const path = f.name.replace(/\\/g, "/");
    if (path.endsWith("/") || /(^|\/)__MACOSX\//.test(path) || !wanted(path)) return;
    if ((f.originalSize ?? 0) > limits.entryBytes || total + (f.originalSize ?? 0) > limits.totalBytes) { skippedBig++; return; }
    const parts: Uint8Array[] = [];
    let n = 0, dead = false;
    pending.push(new Promise<void>((resolve) => {
      f.ondata = (err, data, final) => {
        if (dead) return;
        if (err) { dead = true; resolve(); return; }
        n += data.length;
        if (n > limits.entryBytes || total + n > limits.totalBytes) { dead = true; skippedBig++; try { f.terminate(); } catch { /* ignore */ } resolve(); return; }
        parts.push(data);
        if (final) { total += n; entries.push({ path, text: decoder().decode(join(parts, n)) }); resolve(); }
      };
      try { f.start(); } catch { dead = true; resolve(); }
    }));
  };
  const reader = file.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) { unzip.push(new Uint8Array(0), true); break; }
    unzip.push(value, false);
  }
  await Promise.all(pending);
  return { entries, skippedBig };
}

const isZip = (f: File) => /\.zip$/i.test(f.name) || /zip/i.test(f.type);
/** Zips are streamed; loose .json/.csv/.html files (an unzipped export) are read directly by their names. */
export async function readExportFiles(files: File[]): Promise<{ entries: TextEntry[]; skippedBig: number }> {
  const entries: TextEntry[] = [];
  let skippedBig = 0;
  for (const f of files) {
    if (isZip(f)) {
      try { const r = await readZipLists(f); entries.push(...r.entries); skippedBig += r.skippedBig; } catch { /* not a readable zip */ }
      continue;
    }
    const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    // A loose file chosen on its own has no folder: recognise it by its own name.
    const guess = wanted(path) ? path : /\.csv$/i.test(f.name) && !/subscriptions/i.test(f.name) ? `playlists/${f.name}` : /^subscriptions\.csv$/i.test(f.name) ? `subscriptions/${f.name}` : /^watch-history\.(json|html?)$/i.test(f.name) ? `history/${f.name}` : path;
    if (!wanted(guess)) continue;
    if (f.size > READ_LIMITS.entryBytes) { skippedBig++; continue; }
    entries.push({ path: guess, text: await f.text() });
  }
  return { entries, skippedBig };
}

// ---- Instagram ----------------------------------------------------------------------------------------------------
const IG_URL = /^https?:\/\/(www\.)?instagram\.com\/[^\s"'<>]+$/i;
// Meta writes text as Latin-1 bytes of UTF-8 ("cafÃ©" for "café"); undo that when it is clearly the case.
export function fixMetaText(s: string): string {
  if (!/[À-ÿ][\u0080-¿]/.test(s)) return s;
  try { const b = Uint8Array.from([...s].map((c) => c.charCodeAt(0) & 0xff)); return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return s; }
}
function igTitle(url: string, owner: string | null): string {
  const what = /\/reels?\//i.test(url) ? "Reel" : /\/tv\//i.test(url) ? "Video" : "Post";
  return owner ? `${what} by @${owner.replace(/^@/, "")}` : `Instagram ${what.toLowerCase()}`;
}
function igGroup(path: string): string | null {
  if (/saved_posts/i.test(path)) return "Instagram saved";
  if (/saved_collections/i.test(path)) return "Instagram collection";
  if (/liked_posts/i.test(path)) return "Instagram liked";
  return null;
}
type Ctx = { owner: string | null; at: number | null; collection: string | null };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type J = any;
/** Walks any Instagram JSON layout (string_map_data, string_list_data, label_values…) and collects post links. */
export function parseInstagramJson(path: string, json: J): SocialItem[] {
  const base = igGroup(path);
  if (!base) return [];
  const out: SocialItem[] = [];
  const ts = (v: J) => (typeof v === "number" && v > 1e9 ? (v < 1e12 ? v * 1000 : v) : null);
  const walk = (node: J, ctx: Ctx) => {
    if (Array.isArray(node)) {
      const shared = { ...ctx };
      for (const item of node) {
        // saved_collections: an item without a link that has a Name starts a new collection.
        const name = item?.string_map_data?.Name?.value ?? item?.string_map_data?.name?.value;
        const hasLink = JSON.stringify(item ?? null).includes("instagram.com");
        if (base === "Instagram collection" && typeof name === "string" && !hasLink) { shared.collection = fixMetaText(name); continue; }
        walk(item, shared);
      }
      return;
    }
    if (!node || typeof node !== "object") return;
    const here: Ctx = {
      owner: typeof node.title === "string" && node.title && !/^collection$/i.test(node.title) ? fixMetaText(node.title) : ctx.owner,
      at: ts(node.timestamp) ?? ctx.at,
      collection: ctx.collection,
    };
    const urls = new Set<string>();
    for (const key of ["href", "value"]) {
      const v = node[key];
      if (typeof v === "string" && IG_URL.test(v.trim())) urls.add(v.trim());
    }
    for (const url of urls) {
      const group = base === "Instagram collection" ? (here.collection ? `Instagram collection: ${here.collection}` : "Instagram collections") : base;
      out.push({ url, title: igTitle(url, here.owner), group, source: "Instagram", at: here.at });
    }
    for (const [k, v] of Object.entries(node)) if (k !== "href" && v && typeof v === "object") walk(v, here);
  };
  walk(json, { owner: null, at: null, collection: null });
  return out;
}
/** Instagram HTML export: every post link on the page. */
export function parseInstagramHtml(path: string, html: string): SocialItem[] {
  const base = igGroup(path);
  if (!base) return [];
  const out: SocialItem[] = [];
  for (const m of html.matchAll(/href="(https?:\/\/(?:www\.)?instagram\.com\/[^"]+)"/gi)) {
    const url = m[1]!.replace(/&amp;/g, "&");
    out.push({ url, title: igTitle(url, null), group: base === "Instagram collection" ? "Instagram collections" : base, source: "Instagram", at: null });
  }
  return out;
}

// ---- YouTube (Google Takeout) ---------------------------------------------------------------------------------------
/** A small RFC 4180 CSV reader (quotes, commas and line breaks inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const s = text.replace(/^\ufeff/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const ytWatch = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
const fileName = (path: string) => path.replace(/^.*\//, "");
/** Playlist name from "Liked videos-videos.csv" / "Cooking.csv". */
export const playlistName = (path: string) => fileName(path).replace(/\.csv$/i, "").replace(/-videos$/i, "").trim();
const likedName = /^(liked videos|likes|liked music|liked)$/i;
const tsOf = (s: string | undefined) => { const t = s ? Date.parse(s.trim()) : NaN; return Number.isFinite(t) ? t : null; };

/** Playlist CSV (old and new Takeout layouts): the rows under the "Video ID" header. */
export function parseYoutubePlaylist(path: string, text: string, titles: Map<string, string> = new Map()): SocialItem[] {
  const name = playlistName(path);
  if (/^playlists$/i.test(name)) return []; // the list of playlists itself has no videos
  const rows = parseCsv(text);
  const h = rows.findIndex((r) => r.some((c) => /^video\s*id$/i.test(c.trim())));
  if (h < 0) return [];
  const idCol = rows[h]!.findIndex((c) => /^video\s*id$/i.test(c.trim()));
  const timeCol = rows[h]!.findIndex((c) => /time|timestamp|added/i.test(c));
  const group = likedName.test(name) ? "YouTube liked" : `YouTube playlist: ${name}`;
  const out: SocialItem[] = [];
  for (const r of rows.slice(h + 1)) {
    const id = (r[idCol] ?? "").trim();
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) continue;
    out.push({ url: ytWatch(id), title: titles.get(id) ?? `YouTube video (${likedName.test(name) ? "liked" : name})`, group, source: "YouTube", at: timeCol >= 0 ? tsOf(r[timeCol]) : null });
  }
  return out;
}
/** subscriptions.csv: channel link and title. */
export function parseYoutubeSubscriptions(text: string): SocialItem[] {
  const rows = parseCsv(text);
  const h = rows.findIndex((r) => r.some((c) => /^channel\s*url$/i.test(c.trim())));
  if (h < 0) return [];
  const urlCol = rows[h]!.findIndex((c) => /^channel\s*url$/i.test(c.trim()));
  const titleCol = rows[h]!.findIndex((c) => /^channel\s*title$/i.test(c.trim()));
  const out: SocialItem[] = [];
  for (const r of rows.slice(h + 1)) {
    const url = (r[urlCol] ?? "").trim().replace(/^http:/, "https:");
    if (!/^https:\/\/(www\.)?youtube\.com\//i.test(url)) continue;
    out.push({ url, title: (r[titleCol] ?? "").trim().slice(0, 200) || "YouTube channel", group: "YouTube subscriptions", source: "YouTube", at: null });
  }
  return out;
}
/** watch-history.json (ads and removed videos left out) or watch-history.html. */
export function parseYoutubeHistory(path: string, text: string): SocialItem[] {
  const out: SocialItem[] = [];
  if (/\.json$/i.test(path)) {
    let arr: J;
    try { arr = JSON.parse(text); } catch { return []; }
    if (!Array.isArray(arr)) return [];
    for (const x of arr) {
      const url = typeof x?.titleUrl === "string" ? x.titleUrl : "";
      if (!/^https:\/\/(www\.|music\.)?youtube\.com\/watch\?v=/i.test(url)) continue;
      if (Array.isArray(x.details) && x.details.length) continue; // "From Google Ads"
      const title = String(x.title ?? "").replace(/^Watched\s+/i, "").trim();
      const channel = Array.isArray(x.subtitles) && typeof x.subtitles[0]?.name === "string" ? x.subtitles[0].name : "";
      out.push({ url, title: (title + (channel ? ` · ${channel}` : "")).slice(0, 200) || "YouTube video", group: "YouTube watch history", source: "YouTube", at: tsOf(x.time) });
    }
    return out;
  }
  for (const m of text.matchAll(/<a href="(https:\/\/(?:www\.|music\.)?youtube\.com\/watch\?v=[^"]+)">([^<]*)<\/a>/gi)) {
    out.push({ url: m[1]!.replace(/&amp;/g, "&"), title: m[2]!.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim().slice(0, 200) || "YouTube video", group: "YouTube watch history", source: "YouTube", at: null });
  }
  return out;
}
const videoId = (url: string) => /[?&]v=([A-Za-z0-9_-]{6,20})/.exec(url)?.[1] ?? null;

// ---- Everything together --------------------------------------------------------------------------------------------
export type Found = { groups: { group: string; source: SocialSource; count: number }[]; items: SocialItem[] };
/** All links in an export, each once (the first group wins; titles from watch history fill in playlist videos). */
export function collect(entries: TextEntry[]): Found {
  const history = entries.filter((e) => YT_HISTORY.test(e.path)).flatMap((e) => parseYoutubeHistory(e.path, e.text));
  const titles = new Map<string, string>();
  for (const h of history) { const id = videoId(h.url); if (id && !titles.has(id)) titles.set(id, h.title); }
  const all: SocialItem[] = [];
  for (const e of entries) {
    if (IG_FILE.test(e.path)) {
      if (/\.json$/i.test(e.path)) { try { all.push(...parseInstagramJson(e.path, JSON.parse(e.text))); } catch { /* not JSON */ } }
      else all.push(...parseInstagramHtml(e.path, e.text));
    } else if (YT_PLAYLIST.test(e.path)) all.push(...parseYoutubePlaylist(e.path, e.text, titles));
    else if (YT_SUBS.test(e.path)) all.push(...parseYoutubeSubscriptions(e.text));
  }
  all.push(...history);
  const seen = new Set<string>();
  const items = all.filter((x) => x.url.length <= 2000 && !seen.has(x.url) && (seen.add(x.url), true));
  const counts = new Map<string, { group: string; source: SocialSource; count: number }>();
  for (const x of items) { const c = counts.get(x.group) ?? { group: x.group, source: x.source, count: 0 }; c.count++; counts.set(x.group, c); }
  const order = (g: string) => (/watch history/.test(g) ? 3 : /subscriptions/.test(g) ? 2 : /liked/.test(g) ? 1 : 0);
  return { items, groups: [...counts.values()].sort((a, b) => a.source.localeCompare(b.source) || order(a.group) - order(b.group) || a.group.localeCompare(b.group)) };
}
/** Watch history is usually huge and mostly noise: off unless the person ticks it. */
export const onByDefault = (group: string) => !/watch history/i.test(group);

/** Rows for the Vault: links not already saved, newest first, at most `room`. */
export function toSaved(items: SocialItem[], groups: Set<string>, existing: Set<string>, category: string, room: number) {
  const pick = items.filter((x) => groups.has(x.group) && !existing.has(x.url));
  pick.sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  const rows = pick.slice(0, Math.max(0, room)).map((x) => ({
    url: x.url, title: x.title.slice(0, 200),
    note: `${x.group}${x.at ? ` · ${new Date(x.at).toISOString().slice(0, 10)}` : ""}`.slice(0, 2000),
    category, source: x.source,
  }));
  return { rows, duplicates: items.filter((x) => groups.has(x.group) && existing.has(x.url)).length, overLimit: Math.max(0, pick.length - Math.max(0, room)) };
}

const p = (en: string, te: string) => ({ en, te });
export const socialUi = {
  title: p("Import from Instagram or YouTube", "Instagram లేదా YouTube నుండి దిగుమతి"),
  igHow: p(
    "Instagram: Settings → Accounts Center → Your information and permissions → Download your information → Some of your information → tick Saved and Likes → Download to device → Format JSON → Create files. When the email comes, download the zip.",
    "Instagram: Settings → Accounts Center → Your information and permissions → Download your information → Some of your information → Saved, Likes టిక్ చేయండి → Download to device → Format JSON → Create files. ఇమెయిల్ వచ్చాక zip డౌన్‌లోడ్ చేయండి.",
  ),
  ytHow: p(
    "YouTube: open Google Takeout → Deselect all → tick YouTube and YouTube Music → Next step → Create export. When the email comes, download the zip.",
    "YouTube: Google Takeout తెరవండి → Deselect all → YouTube and YouTube Music టిక్ చేయండి → Next step → Create export. ఇమెయిల్ వచ్చాక zip డౌన్‌లోడ్ చేయండి.",
  ),
  openIg: p("Open Instagram download page", "Instagram డౌన్‌లోడ్ పేజీ తెరవండి"),
  openYt: p("Open Google Takeout", "Google Takeout తెరవండి"),
  choose: p("Choose the downloaded zip (or its .json / .csv files)", "డౌన్‌లోడ్ చేసిన zip ఎంచుకోండి (లేదా .json / .csv ఫైల్స్)"),
  reading: p("Reading on this phone… photos and videos in the zip are skipped.", "ఈ ఫోన్‌లో చదువుతోంది… zip లోని ఫోటోలు, వీడియోలు వదిలేస్తాం."),
  none: p("No saved posts, likes, playlists or subscriptions were found in this file.", "ఈ ఫైల్‌లో సేవ్ చేసిన పోస్టులు, లైక్‌లు, ప్లేలిస్టులు లేదా సబ్‌స్క్రిప్షన్లు కనబడలేదు."),
  found: p("Found", "కనబడినవి"),
  links: p("links", "లింకులు"),
  room: p("You can save", "మీరు ఇంకా సేవ్ చేయగలరు"),
  more: p("more (10 000 in all)", "ఇంకా (మొత్తం 10 000)"),
  already: p("already saved, skipped", "ఇప్పటికే ఉన్నాయి, వదిలేశాం"),
  over: p("left out: your Bharose Store would pass 10 000", "వదిలేశాం: మీ భరోసే స్టోర్ 10 000 దాటుతుంది"),
  import: p("Import", "దిగుమతి చేయండి"),
  working: p("Saving…", "సేవ్ అవుతోంది…"),
  done: p("Imported", "దిగుమతి అయింది"),
  tooBig: p("very large files were left out", "చాలా పెద్ద ఫైల్స్ వదిలేశాం"),
  privacy: p("Read on this phone only. Only the links go to your private Bharose Store; nothing is posted or shared.", "ఈ ఫోన్‌లోనే చదువుతుంది. లింకులు మాత్రమే మీ ప్రైవేట్ భరోసే స్టోర్‌కు; ఏదీ పోస్ట్ లేదా షేర్ కాదు."),
};
export const IG_DOWNLOAD_URL = "https://accountscenter.instagram.com/info_and_permissions/dyi/";
export const TAKEOUT_URL = "https://takeout.google.com/";
