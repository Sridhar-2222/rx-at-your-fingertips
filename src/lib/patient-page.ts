// What a hospital's patients see on WhatsApp and in the Patient Vault app (docs/PLAN-HOSPITAL-WA.md, step 4).
// Rule 00: wording may never talk about medicines, orders, bills or payments.
export type PageWordKey = "MY" | "HELP" | "REPORTS";
export type PageWord = { key: PageWordKey; on: boolean; label_en: string; label_te: string };
export type PatientPage = {
  title: string;
  welcome_en: string;
  welcome_te: string;
  emergency_phone: string;
  emergency_info: string;
  departments: string[];
  specialities: string[];
  contacts: PageContact[];
  videos: PageVideo[];
  words: PageWord[];
};
export type PageContact = { label: string; phone: string };
export type PageVideo = { title: string; url: string };

/** Suggested labels for the number list (a pharmacy is only a number to call, never an order line). */
export const CONTACT_LABELS = ["Front office", "OP", "Emergency", "Ambulance", "Pharmacy", "Lab"];

export const DEFAULT_WORDS: PageWord[] = [
  { key: "MY", on: true, label_en: "My papers", label_te: "నా పేపర్లు" },
  { key: "REPORTS", on: true, label_en: "My reports", label_te: "నా రిపోర్టులు" },
  { key: "HELP", on: true, label_en: "Emergency help", label_te: "అత్యవసర సహాయం" },
];

export const blankPage = (): PatientPage => ({
  title: "",
  welcome_en: "",
  welcome_te: "",
  emergency_phone: "",
  emergency_info: "",
  departments: [],
  specialities: [],
  contacts: [],
  videos: [],
  words: DEFAULT_WORDS.map((w) => ({ ...w })),
});

const BANNED = /\b(medicine|medicines|tablet|tablets|order|orders|bill|bills|payment|pay|price|buy)\b|మందు|మందులు|బిల్లు|చెల్లింపు|ఆర్డర్/i;

/** First problem in the page, or null when it can be saved. */
export function pageProblem(p: PatientPage): string | null {
  if (p.title.length > 80) return "Name is too long";
  if (p.welcome_en.length > 200 || p.welcome_te.length > 200) return "Welcome line is too long";
  if (p.emergency_phone && !/^[0-9+ -]{3,20}$/.test(p.emergency_phone)) return "Emergency number looks wrong";
  if (p.emergency_info.length > 300) return "Emergency note is too long";
  if (p.departments.length > 30 || p.specialities.length > 30) return "Too many departments or specialities";
  if (p.contacts.length > 12) return "Too many numbers";
  if (p.contacts.some((c) => c.label.trim() && !/^[0-9+ -]{3,20}$/.test(c.phone))) return "A number looks wrong";
  if (p.videos.length > 10) return "Too many videos";
  if (p.videos.some((v) => v.url.trim() && !/^https:\/\/\S+$/.test(v.url.trim()))) return "Video link must start with https://";
  const texts = [p.title, p.welcome_en, p.welcome_te, p.emergency_info, ...p.departments, ...p.specialities,
    ...p.contacts.map((c) => c.label), ...p.videos.map((v) => v.title),
    ...p.words.flatMap((w) => [w.label_en, w.label_te])];
  if (texts.some((t) => BANNED.test(t))) return "No medicines, orders, bills or payments here";
  return null;
}

const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** Merge a saved row over the defaults so a new hospital still gets every button. */
export function fromRow(row: Record<string, unknown> | null): PatientPage {
  const base = blankPage();
  if (!row) return base;
  const saved = Array.isArray(row["words"]) ? (row["words"] as PageWord[]) : [];
  const order = saved.filter((w) => DEFAULT_WORDS.some((d) => d.key === w.key));
  const missing = DEFAULT_WORDS.filter((d) => !order.some((w) => w.key === d.key));
  return {
    title: String(row["title"] ?? ""),
    welcome_en: String(row["welcome_en"] ?? ""),
    welcome_te: String(row["welcome_te"] ?? ""),
    emergency_phone: String(row["emergency_phone"] ?? ""),
    emergency_info: String(row["emergency_info"] ?? ""),
    departments: strs(row["departments"]),
    specialities: strs(row["specialities"]),
    contacts: Array.isArray(row["contacts"]) ? (row["contacts"] as PageContact[]) : [],
    videos: Array.isArray(row["videos"]) ? (row["videos"] as PageVideo[]) : [],
    words: [...order, ...missing].map((w) => ({ ...w })),
  };
}

export function toRow(business_id: string, p: PatientPage) {
  return {
    business_id,
    title: p.title.trim() || null,
    welcome_en: p.welcome_en.trim() || null,
    welcome_te: p.welcome_te.trim() || null,
    emergency_phone: p.emergency_phone.trim() || null,
    emergency_info: p.emergency_info.trim() || null,
    departments: p.departments.map((d) => d.trim()).filter(Boolean),
    specialities: p.specialities.map((d) => d.trim()).filter(Boolean),
    contacts: p.contacts.filter((c) => c.label.trim() && c.phone.trim()).map((c) => ({ label: c.label.trim(), phone: c.phone.trim() })),
    videos: p.videos.filter((v) => v.url.trim()).map((v) => ({ title: v.title.trim(), url: v.url.trim() })),
    words: p.words,
  };
}

export function moveWord(words: PageWord[], i: number, dir: -1 | 1): PageWord[] {
  const j = i + dir;
  if (j < 0 || j >= words.length) return words;
  const next = words.slice();
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}
