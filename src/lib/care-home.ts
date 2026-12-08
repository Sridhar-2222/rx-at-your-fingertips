// Rx Fingertip Care home (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 4): hospitals, clinics and pharmacies get
// big Care tiles on top of their home (/pharmacy): the Business core plus Emergency, Specialities, Patient register,
// Hospital desk, Announcements and "Give a patient vault". Every tile opens an existing screen (care-home.test.ts).
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type CareKind = "chemist" | "hospital" | "clinic";
export const CARE_KINDS: CareKind[] = ["chemist", "hospital", "clinic"];
export const isCareKind = (k: string | null | undefined): k is CareKind => CARE_KINDS.includes(k as CareKind);

export type CareTile = {
  id: string;
  emoji: string;
  label: T;
  /** Link target; absent for "Give a patient vault", which opens the phone's Share list. */
  to?: string;
  search?: Record<string, string>;
  kinds: CareKind[];
  tone: string;
};

export const CARE_TILES: CareTile[] = [
  { id: "register", emoji: "📝", label: p("Patient register", "రోగుల రిజిస్టర్"), to: "/patient-register", kinds: CARE_KINDS, tone: "bg-[#e6f5f3]" },
  { id: "desk", emoji: "🏥", label: p("Hospital desk", "హాస్పిటల్ డెస్క్"), to: "/hospital-desk", kinds: ["hospital", "clinic"], tone: "bg-[#eef3fb]" },
  { id: "give-vault", emoji: "💊", label: p("Give a patient Bharose Store", "పేషెంట్ భరోసే స్టోర్ ఇవ్వండి"), kinds: CARE_KINDS, tone: "bg-[#fff4e3]" },
  { id: "emergency", emoji: "🚑", label: p("Emergency", "అత్యవసరం"), to: "/directory", search: { tab: "emergency" }, kinds: CARE_KINDS, tone: "bg-[#fdeeee]" },
  { id: "specialities", emoji: "🩺", label: p("Specialities & doctors", "స్పెషాలిటీలు & డాక్టర్లు"), to: "/doctors", kinds: CARE_KINDS, tone: "bg-[#eaf6ec]" },
  { id: "announce", emoji: "📢", label: p("Announcements", "ప్రకటనలు"), to: "/announcements", kinds: CARE_KINDS, tone: "bg-[#f3eefb]" },
  { id: "business", emoji: "🏪", label: p("Business", "వ్యాపారం"), to: "/business-app", kinds: CARE_KINDS, tone: "bg-[#e6f5f3]" },
];

export const careTilesFor = (kind: string | null | undefined): CareTile[] =>
  isCareKind(kind) ? CARE_TILES.filter((x) => x.kinds.includes(kind)) : [];

/**
 * The message a hospital or pharmacy sends a patient from its own phone: shop name + Patient Vault link only.
 * Rule 00: never a medicine, order, bill or record in the message (checked by textIsClean in the tests).
 */
export function patientVaultText(shop: string, lang: "en" | "te", origin = "https://rx-fingertip.lovable.app"): string {
  const link = `${origin.replace(/\/$/, "")}/my-health`;
  const name = shop.trim().slice(0, 60);
  return lang === "te"
    ? `${name}: మీ పేషెంట్ భరోసే స్టోర్ — మీ ఆరోగ్య పత్రాలు, రిమైండర్లు మీ ఫోన్‌లో భద్రంగా. తెరవండి: ${link}`
    : `${name}: your Patient Bharose Store — your health papers and reminders, safe on your phone. Open: ${link}`;
}

export const careUi = {
  sent: p("Ready to send", "పంపడానికి సిద్ధం"),
  copied: p("Copied — paste it in WhatsApp or SMS", "కాపీ అయింది — WhatsApp లేదా SMS లో పేస్ట్ చేయండి"),
};
