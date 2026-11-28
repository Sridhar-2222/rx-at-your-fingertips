// Business vault → Catalog (owner, 9 Nov 2026: "catalog upload ... video upload ... for business exposure to
// customer"). Items with price, photo and a short video (or a YouTube / Instagram link). Seen only by the business
// and the customers who joined it (database rules, migration 20261128170630). Files: private bucket catalog-media at
// <business>/<uuid>.<ext>; photos are shrunk on the phone first; videos up to 20 MB (longer ones: share a link).
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { compressImage, PHOTO } from "@/lib/image-compress";
import type { Line } from "@/lib/biz-orders";

export type CatalogItem = {
  id: string; business_id: string; name: string; price_paise: number | null; unit: string | null; description: string | null;
  photo_path: string | null; video_path: string | null; video_url: string | null; in_stock: boolean; updated_at: string;
};
export type ItemInput = { name: string; price_paise: number | null; unit: string; description: string; photo_path: string | null; video_path: string | null; video_url: string; in_stock: boolean };

export const BUCKET = "catalog-media";
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_ITEMS = 500;
const db = () => (supabase as unknown as SupabaseClient).schema("customer_vault");

export async function listCatalog(businessId: string): Promise<CatalogItem[]> {
  const { data, error } = await db().from("catalog_items")
    .select("id, business_id, name, price_paise, unit, description, photo_path, video_path, video_url, in_stock, updated_at")
    .eq("business_id", businessId).order("updated_at", { ascending: false }).limit(MAX_ITEMS);
  if (error) throw new Error(error.message);
  return (data ?? []) as CatalogItem[];
}
export async function saveItem(businessId: string, id: string | null, x: ItemInput): Promise<string> {
  const { data, error } = await db().rpc("save_catalog_item", {
    p_business: businessId, p_id: id, p_name: x.name.trim(), p_price_paise: x.price_paise, p_unit: x.unit.trim() || null,
    p_description: x.description.trim() || null, p_photo_path: x.photo_path, p_video_path: x.video_path, p_video_url: x.video_url.trim() || null, p_in_stock: x.in_stock,
  });
  if (error) throw new Error(error.message);
  return data as string;
}
/** Owner/admin: deletes the item and then its files. */
export async function deleteItem(id: string): Promise<void> {
  const { data, error } = await db().rpc("delete_catalog_item", { p_id: id });
  if (error) throw new Error(error.message);
  const paths = (data ?? []) as string[];
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
}
export async function removeFile(path: string | null) { if (path) await supabase.storage.from(BUCKET).remove([path]); }

/** Shrinks a photo on the phone and stores it in the business's catalog folder. */
export async function uploadPhoto(businessId: string, file: File): Promise<string> {
  const small = await compressImage(file, PHOTO);
  const ext = photoExt(small);
  if (!ext) throw new Error("bad_photo");
  const path = `${businessId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, small, { contentType: small.type || `image/${ext === "jpg" ? "jpeg" : ext}`, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
/** Stores a short video (checked first: type and 20 MB). */
export async function uploadVideo(businessId: string, file: File): Promise<string> {
  const problem = videoProblem(file);
  if (problem) throw new Error(problem);
  const ext = videoExt(file)!;
  const path = `${businessId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: VIDEO_TYPE[ext] ?? "video/mp4", upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
/** Short-lived links to show photos and play videos (only for people allowed by the storage rules). */
export async function mediaLinks(paths: string[]): Promise<Map<string, string>> {
  const list = [...new Set(paths.filter(Boolean))];
  if (!list.length) return new Map();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(list, 3600);
  if (error) throw new Error(error.message);
  const out = new Map<string, string>();
  for (const d of data ?? []) if (d.path && d.signedUrl) out.set(d.path, d.signedUrl);
  return out;
}

// ---- Pure helpers (tested) ----
const VIDEO_TYPE: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", "3gp": "video/3gpp" };
export function photoExt(f: { name: string; type: string }): "jpg" | "png" | "webp" | null {
  const t = f.type.toLowerCase(), n = f.name.toLowerCase();
  if (t === "image/jpeg" || /\.jpe?g$/.test(n)) return "jpg";
  if (t === "image/png" || n.endsWith(".png")) return "png";
  if (t === "image/webp" || n.endsWith(".webp")) return "webp";
  return null;
}
export function videoExt(f: { name: string; type: string }): "mp4" | "webm" | "mov" | "3gp" | null {
  const t = f.type.toLowerCase(), n = f.name.toLowerCase();
  if (t === "video/mp4" || /\.(mp4|m4v)$/.test(n)) return "mp4";
  if (t === "video/webm" || n.endsWith(".webm")) return "webm";
  if (t === "video/quicktime" || n.endsWith(".mov")) return "mov";
  if (t === "video/3gpp" || n.endsWith(".3gp")) return "3gp";
  return null;
}
export function videoProblem(f: { name: string; type: string; size: number }): "bad_video" | "video_too_big" | null {
  if (!videoExt(f)) return "bad_video";
  if (f.size > MAX_VIDEO_BYTES) return "video_too_big";
  return null;
}
/** A YouTube / Instagram / any https link people can open. */
export function cleanLink(s: string): string | null {
  const t = s.trim();
  if (!t) return "";
  return /^https:\/\/[^\s]+$/i.test(t) && t.length <= 500 ? t : null;
}
export function linkSource(url: string | null): "YouTube" | "Instagram" | "Link" | null {
  if (!url) return null;
  if (/(^|\.)(youtube\.com|youtu\.be)\//i.test(url.replace(/^https:\/\//i, ""))) return "YouTube";
  if (/(^|\.)instagram\.com\//i.test(url.replace(/^https:\/\//i, ""))) return "Instagram";
  return "Link";
}
export const priceText = (i: Pick<CatalogItem, "price_paise" | "unit">) =>
  i.price_paise == null ? null : `₹${(i.price_paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}${i.unit ? ` / ${i.unit}` : ""}`;

/** Order lines from the catalog basket (prices are not sent: the shop confirms them in its quote). */
export function basketLines(items: CatalogItem[], qty: Record<string, number>): Line[] {
  return items.filter((i) => (qty[i.id] ?? 0) > 0).map((i) => ({ name: i.name, qty: qty[i.id]!, ...(i.unit ? { unit: i.unit } : {}) }));
}
/** When the shop prices an order, catalog prices fill the lines that have none (matched by name, any case). */
export function withCatalogPrices(lines: Line[], items: CatalogItem[]): Line[] {
  const byName = new Map(items.filter((i) => i.price_paise != null).map((i) => [i.name.trim().toLowerCase(), i.price_paise!]));
  return lines.map((l) => (l.price_paise == null && byName.has(l.name.trim().toLowerCase()) ? { ...l, price_paise: byName.get(l.name.trim().toLowerCase())! } : l));
}
/** Text to share the catalog from the business's own WhatsApp / Instagram (join link opens it for new customers). */
export function catalogText(bizName: string, items: CatalogItem[], joinUrl: string | null, lang: "en" | "te"): string {
  const list = items.filter((i) => i.in_stock).slice(0, 40).map((i) => `• ${i.name}${priceText(i) ? ` — ${priceText(i)}` : ""}`).join("\n");
  const more = items.filter((i) => i.in_stock).length > 40 ? (lang === "te" ? "\n…ఇంకా ఉన్నాయి" : "\n…and more") : "";
  const join = joinUrl ? (lang === "te" ? `\nఫోటోలు, వీడియోలు చూసి ఆర్డర్ చేయడానికి: ${joinUrl}` : `\nSee photos and videos and order: ${joinUrl}`) : "";
  return `${bizName}${lang === "te" ? " — మా వస్తువులు" : " — our items"}\n${list}${more}${join}`;
}
export function itemText(bizName: string, i: CatalogItem, joinUrl: string | null, lang: "en" | "te"): string {
  const price = priceText(i);
  const video = i.video_url ? `\n${i.video_url}` : "";
  const join = joinUrl ? (lang === "te" ? `\nఆర్డర్ చేయడానికి: ${joinUrl}` : `\nOrder: ${joinUrl}`) : "";
  return `${i.name}${price ? ` — ${price}` : ""}${i.description ? `\n${i.description}` : ""}\n${bizName}${video}${join}`;
}

const p = (en: string, te: string) => ({ en, te });
export const catUi = {
  title: p("Price list", "ధరల పట్టిక"),
  add: p("+ Add item", "+ వస్తువు చేర్చండి"),
  edit: p("Edit", "మార్చండి"),
  name: p("Item name", "వస్తువు పేరు"),
  price: p("Price ₹ (optional)", "ధర ₹ (ఐచ్ఛికం)"),
  unit: p("Per (kg, piece, plate…)", "ఒక్కో (కిలో, పీస్, ప్లేట్…)"),
  description: p("About it (optional)", "వివరాలు (ఐచ్ఛికం)"),
  photo: p("Photo", "ఫోటో"),
  takePhoto: p("Take photo", "ఫోటో తీయండి"),
  pickPhoto: p("Gallery", "గ్యాలరీ"),
  video: p("Short video (up to 20 MB)", "చిన్న వీడియో (20 MB వరకు)"),
  recordVideo: p("Record video", "వీడియో తీయండి"),
  pickVideo: p("Pick video", "వీడియో ఎంచుకోండి"),
  videoLink: p("Or a YouTube / Instagram link", "లేదా YouTube / Instagram లింక్"),
  remove: p("Remove", "తీసివేయండి"),
  inStock: p("Available now", "ఇప్పుడు అందుబాటులో ఉంది"),
  outOfStock: p("Not available", "అందుబాటులో లేదు"),
  save: p("Save item", "వస్తువు సేవ్ చేయండి"),
  saving: p("Saving…", "సేవ్ అవుతోంది…"),
  uploading: p("Uploading…", "అప్‌లోడ్ అవుతోంది…"),
  delete: p("Delete item", "వస్తువు తొలగించండి"),
  deleteAsk: p("Delete this item and its photo and video?", "ఈ వస్తువు, దాని ఫోటో, వీడియో తొలగించాలా?"),
  yes: p("Yes, delete", "అవును, తొలగించండి"),
  no: p("No", "వద్దు"),
  empty: p("No items yet. Add your first item with a photo — customers who joined will see it.", "ఇంకా వస్తువులు లేవు. ఫోటోతో మొదటి వస్తువు చేర్చండి — చేరిన కస్టమర్లు చూస్తారు."),
  shareAll: p("Share catalog on WhatsApp", "కేటలాగ్‌ను WhatsApp లో పంపండి"),
  share: p("Share", "షేర్"),
  who: p("Only you and customers who joined your business can see these photos and videos.", "మీరు, మీ వ్యాపారంలో చేరిన కస్టమర్లు మాత్రమే ఈ ఫోటోలు, వీడియోలు చూడగలరు."),
  customerEmpty: p("This business has not added items yet.", "ఈ వ్యాపారం ఇంకా వస్తువులు చేర్చలేదు."),
  orderThese: p("Order these", "ఇవి ఆర్డర్ చేయండి"),
  inBasket: p("in your order", "మీ ఆర్డర్‌లో"),
  less: p("One less", "ఒకటి తగ్గించండి"),
  more: p("One more", "ఒకటి పెంచండి"),
  watch: p("Watch video", "వీడియో చూడండి"),
  openLink: p("Open", "తెరవండి"),
  limit: p("You have 500 items, the most allowed. Delete old ones to add more.", "మీకు 500 వస్తువులు ఉన్నాయి, గరిష్ఠం. మరిన్ని చేర్చడానికి పాతవి తొలగించండి."),
};
export function catalogError(message: string): { en: string; te: string } {
  if (message.includes("video_too_big")) return p("This video is over 20 MB. Send a shorter clip, or paste its YouTube / Instagram link instead.", "ఈ వీడియో 20 MB కంటే పెద్దది. చిన్న క్లిప్ పంపండి, లేదా దాని YouTube / Instagram లింక్ పెట్టండి.");
  if (message.includes("bad_video")) return p("Choose an MP4, WebM, MOV or 3GP video.", "MP4, WebM, MOV లేదా 3GP వీడియో ఎంచుకోండి.");
  if (message.includes("bad_photo")) return p("Choose a JPG, PNG or WebP photo.", "JPG, PNG లేదా WebP ఫోటో ఎంచుకోండి.");
  if (message.includes("bad_link")) return p("The video link must start with https://", "వీడియో లింక్ https:// తో మొదలవ్వాలి.");
  if (message.includes("bad_price")) return p("Check the price.", "ధర సరిచూడండి.");
  if (message.includes("bad_name")) return p("Write the item name.", "వస్తువు పేరు రాయండి.");
  if (message.includes("too_many_items")) return catUi.limit;
  if (message.includes("not_allowed")) return p("Only the owner or an admin can do this.", "యజమాని లేదా అడ్మిన్ మాత్రమే ఇది చేయగలరు.");
  return p("Could not save. Check the internet and try again.", "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.");
}
