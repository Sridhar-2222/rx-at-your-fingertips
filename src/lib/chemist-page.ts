// What a chemist shop shows its customers (like src/lib/patient-page.ts). Edited on /chemist-page.
// Rule 00: wording may never talk about medicine lists, orders, bills or payments.
export type ChemistContact = { label: string; phone: string };
export type ChemistVideo = { title: string; url: string };
export type ChemistPage = {
  title: string;
  welcome_en: string;
  welcome_te: string;
  phone: string;
  address: string;
  hours: string;
  services: string[];
  contacts: ChemistContact[];
  videos: ChemistVideo[];
};

export const SERVICE_IDEAS = ["Open 24 hours", "Cold storage", "BP check", "Sugar check", "Senior-citizen help"];
export const CONTACT_LABELS = ["Shop", "Owner", "Pharmacist", "WhatsApp"];

export const blankChemistPage = (): ChemistPage => ({
  title: "", welcome_en: "", welcome_te: "", phone: "", address: "", hours: "", services: [], contacts: [], videos: [],
});

const BANNED = /\b(medicine|medicines|tablet|tablets|order|orders|bill|bills|payment|pay|price|buy)\b|మందు|మందులు|బిల్లు|చెల్లింపు|ఆర్డర్/i;
const PHONE = /^[0-9+ -]{3,20}$/;

/** First problem in the page, or null when it can be saved. */
export function chemistProblem(p: ChemistPage): string | null {
  if (p.title.length > 80) return "Name is too long";
  if (p.welcome_en.length > 200 || p.welcome_te.length > 200) return "Welcome line is too long";
  if (p.phone && !PHONE.test(p.phone)) return "Phone number looks wrong";
  if (p.address.length > 200) return "Address is too long";
  if (p.hours.length > 120) return "Hours are too long";
  if (p.services.length > 20) return "Too many services";
  if (p.contacts.length > 12) return "Too many numbers";
  if (p.contacts.some((c) => c.label.trim() && !PHONE.test(c.phone))) return "A number looks wrong";
  if (p.videos.length > 10) return "Too many videos";
  if (p.videos.some((v) => v.url.trim() && !/^https:\/\/\S+$/.test(v.url.trim()))) return "Video link must start with https://";
  const texts = [p.title, p.welcome_en, p.welcome_te, p.address, p.hours, ...p.services,
    ...p.contacts.map((c) => c.label), ...p.videos.map((v) => v.title)];
  if (texts.some((t) => BANNED.test(t))) return "No medicines, orders, bills or payments here";
  return null;
}

const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

export function chemistFromRow(row: Record<string, unknown> | null): ChemistPage {
  if (!row) return blankChemistPage();
  return {
    title: String(row["title"] ?? ""),
    welcome_en: String(row["welcome_en"] ?? ""),
    welcome_te: String(row["welcome_te"] ?? ""),
    phone: String(row["phone"] ?? ""),
    address: String(row["address"] ?? ""),
    hours: String(row["hours"] ?? ""),
    services: strs(row["services"]),
    contacts: Array.isArray(row["contacts"]) ? (row["contacts"] as ChemistContact[]) : [],
    videos: Array.isArray(row["videos"]) ? (row["videos"] as ChemistVideo[]) : [],
  };
}

export function chemistToRow(business_id: string, p: ChemistPage) {
  return {
    business_id,
    title: p.title.trim() || null,
    welcome_en: p.welcome_en.trim() || null,
    welcome_te: p.welcome_te.trim() || null,
    phone: p.phone.trim() || null,
    address: p.address.trim() || null,
    hours: p.hours.trim() || null,
    services: p.services.map((s) => s.trim()).filter(Boolean),
    contacts: p.contacts.filter((c) => c.label.trim() && c.phone.trim()).map((c) => ({ label: c.label.trim(), phone: c.phone.trim() })),
    videos: p.videos.filter((v) => v.url.trim()).map((v) => ({ title: v.title.trim(), url: v.url.trim() })),
  };
}
