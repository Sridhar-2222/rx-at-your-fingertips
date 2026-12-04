// v36 — hospital and ambulance help inside the chat (owner, 30 Nov 2026: only what WhatsApp can do stays; this replaces
// the hospital list on the transport page).
//
// HOSPITALS / AMBULANCE / 108 / ఆసుపత్రులు          → emergency numbers + how to ask for a place
// HOSPITALS Karimnagar  (district or town words)     → up to 8 hospital phone numbers from the public directory
//                                                      (telangana_healthcare_directory, same types and order as the page)
// Fixed numbers only (108 / 102 / 112) are ever "advice"; nothing here names a medicine or gives medical advice.
// No waiting step: the place comes in the same message, so a "7" or a number in another step is never taken.
import type { Inbound, Lang, Out } from "./bot.ts";

/** Same list as src/lib/care-listings.ts EMERGENCY_FACILITY_TYPES (hospitals that usually take emergencies). */
export const EMERGENCY_TYPES = ["Government Hospital", "Medical College Hospital", "Multi-Specialty Hospital", "Hospital", "Specialty Hospital", "Government Maternity Hospital", "Nursing Home"] as const;
const RANK: Record<string, number> = { "Government Hospital": 0, "Medical College Hospital": 0, "Multi-Specialty Hospital": 1, "Hospital": 2, "Specialty Hospital": 2, "Government Maternity Hospital": 3, "Nursing Home": 4 };

export type Hospital = { hospital_name: string; city_or_mandal: string | null; district: string | null; contact_number: string | null; facility_type: string | null };
export type CareOps = {
  /** District names in the directory. */
  districts(): Promise<string[]>;
  /** Hospitals with a phone, in that district and/or whose town contains the words. */
  hospitals(district: string | null, town: string | null): Promise<Hospital[]>;
};

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const WORD = /^(hospitals?|ambulance|108|102|emergency|ఆసుపత్రులు|అంబులెన్స్|అత్యవసరం)(?:\s+(.+))?$/i;

/** "HOSPITALS Karimnagar" → { place: "Karimnagar" }; "108" → { place: null }; a bare "hospital" is the front-desk role. */
export function parseCare(text: string): { place: string | null } | null {
  const s = text.trim();
  if (/^(hospital|ఆసుపత్రి|హాస్పిటల్)$/i.test(s)) return null; // "5" / hospital = the hospital owner's menu
  const m = WORD.exec(s);
  if (!m) return null;
  const place = (m[2] ?? "").replace(/\s+/g, " ").trim();
  return { place: place ? place.slice(0, 40) : null };
}

/** The district that the words name (case-insensitive, a word may be the first 4+ letters), else null. */
export function pickDistrict(place: string, districts: string[]): string | null {
  const p = place.toLowerCase();
  const exact = districts.find((d) => d.toLowerCase() === p);
  if (exact) return exact;
  const words = p.split(" ").filter((w) => w.length >= 4);
  return districts.find((d) => words.some((w) => d.toLowerCase().startsWith(w) || d.toLowerCase().split(/[\s-]+/).includes(w))) ?? null;
}

/** Phone kept, government and big hospitals first, then by name; at most 8. */
export function topHospitals(rows: Hospital[]): Hospital[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => !!r.contact_number?.trim())
    .filter((r) => { const k = `${r.hospital_name}|${r.contact_number}`.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (RANK[a.facility_type ?? ""] ?? 9) - (RANK[b.facility_type ?? ""] ?? 9) || a.hospital_name.localeCompare(b.hospital_name))
    .slice(0, 8);
}

export function numbersText(lang: Lang): string {
  return T(lang,
    "🚨 అత్యవసరం అయితే వెంటనే కాల్ చేయండి:\n📞 108 — అంబులెన్స్ (ఉచితం)\n📞 102 — గర్భిణులు, పిల్లల వాహనం\n📞 112 — అన్ని అత్యవసరాలు",
    "🚨 In an emergency, call right away:\n📞 108 — ambulance (free)\n📞 102 — mother and child transport\n📞 112 — all emergencies");
}
const howTo = (lang: Lang) => T(lang,
  "దగ్గరి ఆసుపత్రుల ఫోన్ నంబర్ల కోసం మీ జిల్లా లేదా ఊరు పేరుతో పంపండి, ఉదా: HOSPITALS Karimnagar\nమెనూ కోసం 0.",
  "For nearby hospital phone numbers, send your district or town, e.g. HOSPITALS Karimnagar\nSend 0 for the menu.");

export function hospitalsText(lang: Lang, place: string, rows: Hospital[]): string {
  if (!rows.length) return [numbersText(lang), "", T(lang,
    `"${place}" కు ఫోన్ నంబర్ ఉన్న ఆసుపత్రులు దొరకలేదు. జిల్లా పేరుతో మళ్ళీ పంపండి, ఉదా: HOSPITALS Karimnagar`,
    `No hospitals with a phone number found for "${place}". Try the district name, e.g. HOSPITALS Karimnagar`)].join("\n");
  const lines = rows.map((r, i) => `${i + 1}. ${r.hospital_name}${r.city_or_mandal ? `, ${r.city_or_mandal}` : ""}\n   📞 ${r.contact_number!.trim()}`);
  return [T(lang, `🏥 ${place} — ఆసుపత్రులు (ప్రభుత్వ, పెద్దవి ముందు)`, `🏥 ${place} — hospitals (government and larger first)`), "", ...lines, "",
    T(lang, "పబ్లిక్ డైరెక్టరీ నుండి. ఫోన్ ఎత్తగానే క్యాజువాలిటీ / అత్యవసర విభాగం అడగండి. ప్రాణాపాయం అయితే 108.",
      "From the public directory. Ask for casualty / emergency when they answer. If life is at risk, call 108."),
    T(lang, "మెనూ కోసం 0.", "Send 0 for the menu.")].join("\n");
}

/** undefined = not ours. */
export async function handleCare(m: Inbound, lang: Lang, ops: CareOps): Promise<Out[] | undefined> {
  if (m.media || m.loc) return undefined;
  const c = parseCare(m.text);
  if (!c) return undefined;
  if (!c.place) return [{ text: `${numbersText(lang)}\n\n${howTo(lang)}` }];
  try {
    const district = pickDistrict(c.place, await ops.districts());
    const rows = district ? await ops.hospitals(district, null) : await ops.hospitals(null, c.place);
    return [{ text: hospitalsText(lang, district ?? c.place, topHospitals(rows)) }];
  } catch (e) {
    console.error("care_error", String(e));
    return [{ text: `${numbersText(lang)}\n\n${T(lang, "ఆసుపత్రి జాబితా ఇప్పుడు చదవలేకపోయాం. కాసేపాగి మళ్ళీ పంపండి.", "Could not read the hospital list just now. Please try again in a little while.")}` }];
  }
}
