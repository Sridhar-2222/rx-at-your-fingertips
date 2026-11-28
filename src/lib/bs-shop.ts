// BharoSearch Shop (owner, 25 Nov 2026): one generic shop app; the business type (template) decides the
// sections and product fields. Tables bs_shops / bs_products / bs_requests (see supabase/AGENTS.md).
export type Kind = "matching" | "sarees" | "kirana" | "furniture" | "hotel" | "tailor" | "other";
type P = { en: string; te: string };
export type Field = "colour" | "fabric" | "size" | "brand" | "unit" | "note";
export type Template = { kind: Kind; icon: string; name: P; sections: P[]; fields: Field[]; welcome: P };

const p = (en: string, te: string): P => ({ en, te });
export const TEMPLATES: Template[] = [
  { kind: "matching", icon: "🧵", name: p("Matching centre", "మ్యాచింగ్ సెంటర్"),
    sections: [p("Blouse pieces", "బ్లౌజ్ పీసులు"), p("Falls", "ఫాల్స్"), p("Linings", "లైనింగ్స్"), p("Sarees", "చీరలు"), p("Laces & borders", "లేసులు, బార్డర్లు")],
    fields: ["colour", "fabric", "size", "note"], welcome: p("Find the perfect match for your saree.", "మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.") },
  { kind: "sarees", icon: "🥻", name: p("Sarees", "చీరలు"),
    sections: [p("Silk", "పట్టు"), p("Cotton", "కాటన్"), p("Bridal", "పెళ్లి"), p("Party wear", "పార్టీ వేర్"), p("Kids", "పిల్లలు")],
    fields: ["colour", "fabric", "size", "brand", "note"], welcome: p("Pick a section to see our sarees.", "చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.") },
  { kind: "kirana", icon: "🛒", name: p("Kirana", "కిరాణా"),
    sections: [p("Rice & atta", "బియ్యం, పిండి"), p("Oil", "నూనె"), p("Pulses", "పప్పులు"), p("Snacks", "స్నాక్స్"), p("Household", "ఇంటి సామాన్లు")],
    fields: ["brand", "unit", "note"], welcome: p("Daily needs at fair prices.", "రోజువారీ సామాన్లు, సరైన ధరలు.") },
  { kind: "furniture", icon: "🪑", name: p("Furniture", "ఫర్నిచర్"),
    sections: [p("Beds", "మంచాలు"), p("Sofas", "సోఫాలు"), p("Tables", "టేబుళ్లు"), p("Chairs", "కుర్చీలు"), p("Cupboards", "బీరువాలు")],
    fields: ["colour", "size", "brand", "note"], welcome: p("Furniture for every home.", "ప్రతి ఇంటికి ఫర్నిచర్.") },
  { kind: "hotel", icon: "🏨", name: p("Hotel", "హోటల్"),
    sections: [p("Rooms", "గదులు"), p("Menu", "మెనూ")], fields: ["unit", "note"], welcome: p("Rooms and food, book in one tap.", "గదులు, భోజనం — ఒక్క తాకుతో.") },
  { kind: "tailor", icon: "✂️", name: p("Tailor", "టైలర్"),
    sections: [p("Blouses", "బ్లౌజులు"), p("Dresses", "డ్రెస్‌లు"), p("Alterations", "ఆల్టరేషన్లు")], fields: ["size", "note"], welcome: p("Stitching with care.", "జాగ్రత్తగా కుట్టు.") },
  { kind: "other", icon: "🏪", name: p("Other shop", "ఇతర షాప్"),
    sections: [p("Products", "వస్తువులు"), p("Services", "సేవలు")], fields: ["brand", "size", "unit", "note"], welcome: p("Welcome to our shop.", "మా షాప్‌కు స్వాగతం.") },
];
export const template = (k: string): Template => TEMPLATES.find((t) => t.kind === k) ?? TEMPLATES[TEMPLATES.length - 1]!;

/** Same words the database refuses (bs_no_medicine); checked first so the person gets a clear message. */
const MED = /(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\b\d+ ?mg\b|\bmg\b|prescription|\brx\b|drug)|(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)/i;
export const looksLikeMedicine = (...parts: (string | null | undefined)[]) => MED.test(parts.filter(Boolean).join(" "));

export const cleanWord = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
export const validWord = (s: string) => /^[A-Z0-9]{3,12}$/.test(s);

/** "4,800" / "4800" / "₹ 4800.50" → paise; empty → null; nonsense → NaN. */
export function rupeesToPaise(s: string): number | null {
  const t = s.replace(/[₹,\s]/g, "");
  if (!t) return null;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return NaN;
  return Math.round(Number(t) * 100);
}
export const rupees = (paise: number | null) => paise == null ? "" : "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function errorText(msg: string, te: boolean): string {
  if (msg.includes("medicine_not_allowed")) return te ? "మందులు ఇక్కడ చేర్చలేము. వేరే వస్తువు చేర్చండి." : "Medicines can't be added here. Please add another product.";
  if (msg.includes("too_many_customers")) return te ? "5000 కస్టమర్ల పరిమితి దాటింది." : "This shop already has 5000 customers.";
  if (msg.includes("too_many_products")) return te ? "300 వస్తువుల పరిమితి దాటింది." : "This shop already has 300 products.";
  if (msg.includes("too_many_requests")) return te ? "చాలా అభ్యర్థనలు ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి." : "You have many open requests. Wait for the shop to call.";
  if (msg.includes("duplicate key") || msg.includes("bs_shops_word_key")) return te ? "ఈ షాప్ పదం ఇప్పటికే ఉంది." : "That shop word is already taken.";
  if (msg.includes("admin_only")) return te ? "ఇది అడ్మిన్ మాత్రమే చేయగలరు." : "Only the admin can do this.";
  return te ? "పని కాలేదు. మళ్ళీ ప్రయత్నించండి." : "That didn't work. Please try again.";
}

export const waShop = (word: string) => `https://wa.me/917842449808?text=${encodeURIComponent(word)}`;
export const shopUrl = (origin: string, word: string) => `${origin.replace(/\/$/, "")}/shop/${word}`;

const RUPEE_WORDS = /\b(rs\.?|rupees?|రూపాయలు|రూపాయి)\b/gi;
/** Spoken product: "red silk blouse piece 350 rupees" → { name: "red silk blouse piece", price: "350" }.
 *  The last number (or the number next to rupees/₹) is the price; everything else is the name. */
export function parseProductSpeech(s: string): { name: string; price: string } {
  const text = s.replace(/₹\s*/g, " ₹").replace(/\s+/g, " ").trim();
  const withRupee = /₹(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|రూపాయలు|రూపాయి)/i.exec(text);
  const nums = [...text.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)];
  const priceMatch: string = withRupee ? (withRupee[1] ?? withRupee[2] ?? "") : nums.length ? nums[nums.length - 1]![0] : "";
  let name = text;
  if (withRupee) name = name.replace(withRupee[0], " ");
  else if (priceMatch) name = name.replace(new RegExp(`${priceMatch.replace(/[.,]/g, "\\$&")}(?!.*\\d)`), " ");
  name = name.replace(RUPEE_WORDS, " ").replace(/₹/g, " ").replace(/\b(price|ధర)\b/gi, " ").replace(/\s+/g, " ").trim();
  return { name, price: priceMatch.replace(/,/g, "") };
}

/** Spoken customer: "Sridhar 55 Karimnagar 98765 43210" → name, age (1–120), place, phone (10 digits, spaces allowed). */
export function parseCustomerSpeech(s: string): { name: string; age: string; place: string; phone: string } {
  let text = s.replace(/[,.]/g, " ").replace(/\s+/g, " ").trim();
  let phone = "";
  const ph = /(?:\+?91[\s-]?)?((?:\d[\s-]?){10})(?!\d)/.exec(text);
  if (ph) { const digits = ph[1]!.replace(/\D/g, ""); if (/^[6-9]\d{9}$/.test(digits)) { phone = digits; text = text.replace(ph[0], " "); } }
  let age = "";
  const ag = /\b(\d{1,3})\s*(?:years?|yrs?|ఏళ్ళు|సంవత్సరాలు)?\b/i.exec(text);
  if (ag && Number(ag[1]) >= 1 && Number(ag[1]) <= 120) { age = ag[1]!; text = text.replace(ag[0], " "); }
  text = text.replace(/\b(age|phone|number|ఫోన్|నంబర్|వయసు)\b/gi, " ").replace(/\s+/g, " ").trim();
  const words = text.split(" ").filter(Boolean);
  const name = words.length > 1 ? words.slice(0, -1).join(" ") : (words[0] ?? "");
  const place = words.length > 1 ? words[words.length - 1]! : "";
  return { name, age, place, phone };
}

// ---- Catalogue details, both-language names, sharing and credit (owner, 25 Nov 2026) ----------------------------
/** Field labels and hints (the template decides which fields a shop's products show). */
export const FIELD_LABEL: Record<Field, { en: string; te: string; hint: { en: string; te: string }; max: number }> = {
  colour: { en: "Colour", te: "రంగు", hint: { en: "Colour, e.g. Maroon", te: "రంగు, ఉదా: మెరూన్" }, max: 30 },
  fabric: { en: "Fabric", te: "బట్ట", hint: { en: "Fabric, e.g. Pure silk", te: "బట్ట, ఉదా: ప్యూర్ సిల్క్" }, max: 40 },
  size: { en: "Size", te: "సైజు", hint: { en: "Size / length, e.g. 6.3 m, XL, 6×4 ft", te: "సైజు / పొడవు, ఉదా: 6.3 మీ, XL" }, max: 30 },
  brand: { en: "Brand", te: "బ్రాండ్", hint: { en: "Brand or maker", te: "బ్రాండ్ / తయారీదారు" }, max: 40 },
  unit: { en: "Per", te: "ఒక్కో", hint: { en: "Price per, e.g. 1 kg, metre, night", te: "ధర దేనికి, ఉదా: 1 కిలో, మీటర్, రాత్రి" }, max: 20 },
  note: { en: "Note", te: "గమనిక", hint: { en: "Note (anything else)", te: "గమనిక (ఇంకేమైనా)" }, max: 200 },
};
export type Details = Partial<Record<Field, string | null>> & { name: string; name_te?: string | null; price_paise: number | null };

/** The product's name in the reader's language first, the other language underneath (when both are given). */
export function names(p: { name: string; name_te?: string | null }, te: boolean): { main: string; other: string | null } {
  const tel = p.name_te?.trim() || null;
  if (!tel || tel === p.name.trim()) return { main: tel ?? p.name, other: null };
  return te ? { main: tel, other: p.name } : { main: p.name, other: tel };
}

/** Filled details only, in the template's order, as "Label: value" (note last, without a label). */
export function detailLines(p: Details, fields: Field[], te: boolean): string[] {
  const out: string[] = [];
  for (const f of fields) {
    const v = (p[f] ?? "").toString().trim();
    if (!v || f === "note") continue;
    out.push(f === "unit" ? `${te ? "ఒక్కో" : "Per"} ${v}` : `${te ? FIELD_LABEL[f].te : FIELD_LABEL[f].en}: ${v}`);
  }
  const note = (p.note ?? "").trim();
  if (fields.includes("note") && note) out.push(note);
  return out;
}

/** Price with its unit: ₹480 / 1 kg. */
export const priceText = (paise: number | null, unit?: string | null) => (paise == null ? "" : rupees(paise) + (unit?.trim() ? ` / ${unit.trim()}` : ""));

export const CREDIT = { en: "Made with Fingertip · BharoSearch", te: "Fingertip · భరోసెర్చ్ తో తయారైంది" };

/** Text for forwarding a shop or one product (WhatsApp / phone Share). Names the shop, never medicines. */
export function shareText(shop: { name: string; name_te?: string | null; area?: string | null; word: string },
  url: string, te: boolean, product?: Details): string {
  const shopName = names(shop, te);
  const head = `🛍️ ${shopName.main}${shopName.other ? ` (${shopName.other})` : ""}${shop.area ? ` · ${shop.area}` : ""}`;
  if (!product) {
    return `${head}\n${te ? "మా కేటలాగ్ చూడండి" : "See our catalogue"}: ${url}\n${te ? "వాట్సాప్‌లో" : "On WhatsApp send"} ${shop.word}: ${waShop(shop.word)}\n— ${te ? CREDIT.te : CREDIT.en}`;
  }
  const n = names(product, te);
  const price = priceText(product.price_paise, product.unit);
  return `${head}\n${n.main}${n.other ? ` (${n.other})` : ""}${price ? ` · ${price}` : ""}\n${url}\n— ${te ? CREDIT.te : CREDIT.en}`;
}
export const productUrl = (origin: string, word: string, id: string) => `${shopUrl(origin, word)}?p=${id}`;

/** Phone Share list, else WhatsApp with the text filled in. Returns how it was sent. */
export async function forward(text: string, title: string): Promise<"shared" | "whatsapp" | "cancelled"> {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }) : null;
  if (nav?.share) {
    try { await nav.share({ title, text }); return "shared"; } catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; }
  }
  if (typeof window !== "undefined") window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  return "whatsapp";
}
