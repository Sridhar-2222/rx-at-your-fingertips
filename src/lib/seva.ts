// Fingertip Seva (owner, 23 Nov 2026): everyone gets a code (KNR-1234), offers and/or needs services, no sign-in.
// The phone keeps a random key (same idea as Karimnagar Auto); the database stores only its SHA-256 (ka_device).
// Services are a fixed, non-medical list (rule 00) and must match the CHECK in 20261123113814_seva_directory.sql.

// Kinds and items come from the database (seva_catalog), so new ones need no code change.
export type SevaItem = { id: string; icon: string; en: string; te: string };
export type SevaKind = SevaItem & { a_en: string; a_te: string; b_en: string; b_te: string; items: SevaItem[] };
export type Side = "a" | "b";
export const other = (s: Side): Side => (s === "a" ? "b" : "a");

/** seva_catalog() JSON → kinds; anything malformed is dropped. */
export function parseCatalog(v: unknown): SevaKind[] {
  if (!Array.isArray(v)) return [];
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  const item = (x: Record<string, unknown>): SevaItem => ({ id: str(x["id"]), icon: str(x["icon"]), en: str(x["en"]), te: str(x["te"]) });
  return v.filter((k): k is Record<string, unknown> => !!k && typeof k === "object" && typeof (k as { id?: unknown }).id === "string")
    .map((k) => ({
      ...item(k), a_en: str(k["a_en"]), a_te: str(k["a_te"]), b_en: str(k["b_en"]), b_te: str(k["b_te"]),
      items: Array.isArray(k["items"]) ? (k["items"] as Record<string, unknown>[]).filter((i) => i && typeof i["id"] === "string").map(item) : [],
    }));
}

/** "jobs:driver:b" → readable label using the catalog; unknown parts are kept as written. */
export function listingLabel(tag: string, kinds: SevaKind[], te: boolean): string {
  const [k, i, side] = tag.split(":");
  const kind = kinds.find((x) => x.id === k);
  const it = kind?.items.find((x) => x.id === i);
  const sideText = kind ? (side === "a" ? (te ? kind.a_te : kind.a_en) : (te ? kind.b_te : kind.b_en)) : side ?? "";
  return `${it?.icon ?? ""} ${it ? (te ? it.te : it.en) : i ?? ""} · ${sideText}`.trim();
}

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


/** Can this profile be switched to available? */

/** Error code from a Supabase/Postgres error message → short bilingual text. */
export function sevaError(message: string | undefined): { en: string; te: string } {
  const m = message ?? "";
  if (m.includes("bad_name")) return { en: "Type your name (2–40 letters).", te: "మీ పేరు రాయండి (2–40 అక్షరాలు)." };
  if (m.includes("busy")) return { en: "Busy. Try again in a minute.", te: "రద్దీగా ఉంది. ఒక నిమిషం తర్వాత ప్రయత్నించండి." };
  if (m.includes("not_allowed")) return { en: "Medicines cannot be listed here.", te: "మందులు ఇక్కడ పెట్టలేరు." };
  if (m.includes("bad_label")) return { en: "Type 2–40 letters.", te: "2–40 అక్షరాలు రాయండి." };
  if (m.includes("need_phone")) return { en: "Add your phone first (👤).", te: "ముందు మీ ఫోన్ చేర్చండి (👤)." };
  if (m.includes("too_many")) return { en: "Too many listings. Remove some first.", te: "చాలా ఎక్కువ. కొన్ని తీసేయండి." };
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
  me: p("👤 Me", "👤 నేను"),
  listMe: p("➕ List me here", "➕ నన్ను ఇక్కడ చేర్చండి"),
  listed: p("✅ Listed — tap to remove", "✅ చేర్చారు — తీసేయడానికి నొక్కండి"),
  iAm: p("I am", "నేను"),
  myListings: p("My listings", "నా జాబితాలు"),
  addOwn: p("✍️ Add your own", "✍️ మీదే చేర్చండి"),
  ownPlaceholder: p("e.g. Wedding decoration", "ఉదా: పెళ్లి అలంకరణ"),
  add: p("➕ Add", "➕ చేర్చు"),
};
