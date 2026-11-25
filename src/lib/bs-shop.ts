// BharoSearch Shop (owner, 25 Nov 2026): one generic shop app; the business type (template) decides the
// sections and product fields. Tables bs_shops / bs_products / bs_requests (see supabase/AGENTS.md).
export type Kind = "matching" | "sarees" | "kirana" | "furniture" | "hotel" | "tailor" | "other";
type P = { en: string; te: string };
export type Field = "colour" | "fabric" | "note";
export type Template = { kind: Kind; icon: string; name: P; sections: P[]; fields: Field[]; welcome: P };

const p = (en: string, te: string): P => ({ en, te });
export const TEMPLATES: Template[] = [
  { kind: "matching", icon: "🧵", name: p("Matching centre", "మ్యాచింగ్ సెంటర్"),
    sections: [p("Blouse pieces", "బ్లౌజ్ పీసులు"), p("Falls", "ఫాల్స్"), p("Linings", "లైనింగ్స్"), p("Sarees", "చీరలు"), p("Laces & borders", "లేసులు, బార్డర్లు")],
    fields: ["colour", "fabric", "note"], welcome: p("Find the perfect match for your saree.", "మీ చీరకు సరిపోయే మ్యాచింగ్ చూడండి.") },
  { kind: "sarees", icon: "🥻", name: p("Sarees", "చీరలు"),
    sections: [p("Silk", "పట్టు"), p("Cotton", "కాటన్"), p("Bridal", "పెళ్లి"), p("Party wear", "పార్టీ వేర్"), p("Kids", "పిల్లలు")],
    fields: ["colour", "fabric", "note"], welcome: p("Pick a section to see our sarees.", "చీరలు చూడటానికి ఒక విభాగం ఎంచుకోండి.") },
  { kind: "kirana", icon: "🛒", name: p("Kirana", "కిరాణా"),
    sections: [p("Rice & atta", "బియ్యం, పిండి"), p("Oil", "నూనె"), p("Pulses", "పప్పులు"), p("Snacks", "స్నాక్స్"), p("Household", "ఇంటి సామాన్లు")],
    fields: ["note"], welcome: p("Daily needs at fair prices.", "రోజువారీ సామాన్లు, సరైన ధరలు.") },
  { kind: "furniture", icon: "🪑", name: p("Furniture", "ఫర్నిచర్"),
    sections: [p("Beds", "మంచాలు"), p("Sofas", "సోఫాలు"), p("Tables", "టేబుళ్లు"), p("Chairs", "కుర్చీలు"), p("Cupboards", "బీరువాలు")],
    fields: ["colour", "note"], welcome: p("Furniture for every home.", "ప్రతి ఇంటికి ఫర్నిచర్.") },
  { kind: "hotel", icon: "🏨", name: p("Hotel", "హోటల్"),
    sections: [p("Rooms", "గదులు"), p("Menu", "మెనూ")], fields: ["note"], welcome: p("Rooms and food, book in one tap.", "గదులు, భోజనం — ఒక్క తాకుతో.") },
  { kind: "tailor", icon: "✂️", name: p("Tailor", "టైలర్"),
    sections: [p("Blouses", "బ్లౌజులు"), p("Dresses", "డ్రెస్‌లు"), p("Alterations", "ఆల్టరేషన్లు")], fields: ["note"], welcome: p("Stitching with care.", "జాగ్రత్తగా కుట్టు.") },
  { kind: "other", icon: "🏪", name: p("Other shop", "ఇతర షాప్"),
    sections: [p("Products", "వస్తువులు"), p("Services", "సేవలు")], fields: ["note"], welcome: p("Welcome to our shop.", "మా షాప్‌కు స్వాగతం.") },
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
  if (msg.includes("too_many_products")) return te ? "300 వస్తువుల పరిమితి దాటింది." : "This shop already has 300 products.";
  if (msg.includes("too_many_requests")) return te ? "చాలా అభ్యర్థనలు ఉన్నాయి. షాప్ కాల్ కోసం వేచి ఉండండి." : "You have many open requests. Wait for the shop to call.";
  if (msg.includes("duplicate key") || msg.includes("bs_shops_word_key")) return te ? "ఈ షాప్ పదం ఇప్పటికే ఉంది." : "That shop word is already taken.";
  if (msg.includes("admin_only")) return te ? "ఇది అడ్మిన్ మాత్రమే చేయగలరు." : "Only the admin can do this.";
  return te ? "పని కాలేదు. మళ్ళీ ప్రయత్నించండి." : "That didn't work. Please try again.";
}

export const waShop = (word: string) => `https://wa.me/917842449808?text=${encodeURIComponent(word)}`;
export const shopUrl = (origin: string, word: string) => `${origin.replace(/\/$/, "")}/shop/${word}`;
