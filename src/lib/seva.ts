// Fingertip Seva (owner, 23 Nov 2026): everyone gets a code (KNR-1234), offers and/or needs services, no sign-in.
// The phone keeps a random key (same idea as Karimnagar Auto); the database stores only its SHA-256 (ka_device).
// Services are a fixed, non-medical list (rule 00) and must match the CHECK in 20261123113814_seva_directory.sql.

export const SERVICES = [
  { id: "tailor", icon: "🧵", en: "Tailor", te: "దర్జీ" },
  { id: "auto", icon: "🛺", en: "Auto", te: "ఆటో" },
  { id: "labour", icon: "👷", en: "Labour", te: "కూలీ" },
  { id: "repair", icon: "🔧", en: "Repair", te: "రిపేర్" },
  { id: "cleaning", icon: "🧹", en: "Cleaning", te: "శుభ్రత" },
  { id: "electrician", icon: "💡", en: "Electrician", te: "ఎలక్ట్రీషియన్" },
  { id: "plumber", icon: "🚰", en: "Plumber", te: "ప్లంబర్" },
  { id: "cook", icon: "🍳", en: "Cook", te: "వంటవారు" },
  { id: "driver", icon: "🚗", en: "Driver", te: "డ్రైవర్" },
  { id: "other", icon: "➕", en: "Other", te: "ఇతర" },
] as const;
export type ServiceId = (typeof SERVICES)[number]["id"];
export const MAX_OFFERS = 6;
export const serviceById = (id: string) => SERVICES.find((s) => s.id === id);

const KEY = "rxf-seva-key";
/** This phone's secret key: 64 hex characters, made once and kept on the phone. */
export function deviceKey(storage: Pick<Storage, "getItem" | "setItem"> | null = safeStorage()): string {
  const old = storage?.getItem(KEY);
  if (old && /^[0-9a-f]{64}$/.test(old)) return old;
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  storage?.setItem(KEY, key);
  return key;
}
function safeStorage(): Storage | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

/** "knr 4821", "KNR4821", "4821" → "KNR-4821"; anything else → null. */
export function normalizeCode(raw: string): string | null {
  const digits = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^KNR/, "");
  return /^[0-9]{4}$/.test(digits) ? `KNR-${digits}` : null;
}

/** Indian mobile for calls: keeps digits and +, 10–13 digits; else null. */
export function cleanPhone(raw: string): string | null {
  const s = raw.replace(/[^0-9+]/g, "");
  const digits = s.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 12) return null;
  return s.slice(0, 16);
}

export function toggleOffer(list: string[], id: string): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length >= MAX_OFFERS ? list : [...list, id];
}

/** Can this profile be switched to available? */
export function readyToOffer(offers: string[], phone: string): boolean {
  return offers.length > 0 && cleanPhone(phone) !== null;
}

/** Error code from a Supabase/Postgres error message → short bilingual text. */
export function sevaError(message: string | undefined): { en: string; te: string } {
  const m = message ?? "";
  if (m.includes("bad_name")) return { en: "Type your name (2–40 letters).", te: "మీ పేరు రాయండి (2–40 అక్షరాలు)." };
  if (m.includes("busy")) return { en: "Busy. Try again in a minute.", te: "రద్దీగా ఉంది. ఒక నిమిషం తర్వాత ప్రయత్నించండి." };
  if (m.includes("not_joined")) return { en: "Tap ▶ Start first.", te: "ముందు ▶ ప్రారంభించండి నొక్కండి." };
  return { en: "Could not save. Check the internet and try again.", te: "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి." };
}

const p = (en: string, te: string) => ({ en, te });
export const sevaUi = {
  title: p("Fingertip Seva", "ఫింగర్‌టిప్ సేవ"),
  start: p("▶ Start", "▶ ప్రారంభించండి"),
  yourName: p("Your name", "మీ పేరు"),
  yourCode: p("Your code", "మీ కోడ్"),
  need: p("🙋 I need", "🙋 నాకు కావాలి"),
  offer: p("🛠 I offer", "🛠 నేను చేస్తాను"),
  findCode: p("🔎 Code", "🔎 కోడ్"),
  back: p("← Back", "← వెనక్కి"),
  call: p("📞 Call", "📞 కాల్"),
  none: p("Nobody available yet.", "ఇంకా ఎవరూ అందుబాటులో లేరు."),
  phone: p("Phone for calls", "కాల్ కోసం ఫోన్"),
  area: p("Area", "ప్రాంతం"),
  available: p("🟢 Available now", "🟢 ఇప్పుడు అందుబాటులో"),
  phoneShown: p("Your phone is shown to people who need this work.", "ఈ పని కావాల్సిన వారికి మీ ఫోన్ కనిపిస్తుంది."),
  save: p("✅ Save", "✅ సేవ్"),
  saved: p("Saved", "సేవ్ అయింది"),
  useLocation: p("📍 Near me", "📍 నా దగ్గర"),
  notFound: p("No one with this code.", "ఈ కోడ్‌తో ఎవరూ లేరు."),
  share: p("📤 Share my code", "📤 నా కోడ్ పంపండి"),
  km: p("km", "కి.మీ"),
};
