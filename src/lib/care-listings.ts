// Text and pure logic for the labs / emergency directory (care_listings) maintained by directory editors.
type T = { en: string; te: string };

export const clUi = {
  tabHospitals: { en: "Hospitals", te: "ఆసుపత్రులు" },
  tabLabs: { en: "Labs", te: "ల్యాబ్‌లు" },
  tabEmergency: { en: "Emergency", te: "అత్యవసరం" },
  tabTransport: { en: "Transport", te: "రవాణా" },
  labsIntro: {
    en: 'Diagnostic labs and collection centres. "Verified" means our team phoned and confirmed the details.',
    te: 'డయాగ్నస్టిక్ ల్యాబ్‌లు, సేకరణ కేంద్రాలు. "నిర్ధారించబడింది" అంటే మా బృందం ఫోన్ చేసి వివరాలు నిర్ధారించింది.',
  },
  emergencyIntro: {
    en: "In an emergency, call 108 first. Below are casualty wards, ambulances, blood banks and 24-hour pharmacies.",
    te: "అత్యవసర పరిస్థితిలో ముందుగా 108కి కాల్ చేయండి. కింద క్యాజువాలిటీ, అంబులెన్స్, బ్లడ్ బ్యాంక్, 24 గంటల ఫార్మసీలు ఉన్నాయి.",
  },
  helplines: {
    en: "Emergency helplines (free, 24 hours)",
    te: "అత్యవసర హెల్ప్‌లైన్లు (ఉచితం, 24 గంటలు)",
  },
  search: { en: "Search by name, town or test", te: "పేరు, ఊరు లేదా పరీక్షతో వెతకండి" },
  district: { en: "District", te: "జిల్లా" },
  all: { en: "All", te: "అన్నీ" },
  type: { en: "Type", te: "రకం" },
  only24: { en: "Open 24 hours only", te: "24 గంటలు తెరిచి ఉన్నవి మాత్రమే" },
  results: { en: "results", te: "ఫలితాలు" },
  none: {
    en: "No listings here yet. Our team is adding checked listings.",
    te: "ఇక్కడ ఇంకా జాబితాలు లేవు. మా బృందం తనిఖీ చేసినవి చేరుస్తోంది.",
  },
  call: { en: "Call", te: "కాల్ చేయండి" },
  open24: { en: "Open 24 hours", te: "24 గంటలు తెరిచి ఉంటుంది" },
  homeCollection: { en: "Home sample collection", te: "ఇంటి వద్ద నమూనా సేకరణ" },
  verifiedOn: { en: "Verified {date}", te: "{date}న నిర్ధారించబడింది" },
  recheck: { en: "Needs recheck", te: "మళ్ళీ తనిఖీ కావాలి" },
  unverified: { en: "Not verified", te: "నిర్ధారించలేదు" },
  callFirst: {
    en: "Call to confirm before you go.",
    te: "వెళ్ళే ముందు ఫోన్ చేసి నిర్ధారించుకోండి.",
  },
  showMore: { en: "Show more", te: "మరిన్ని చూపించు" },
  editorLink: { en: "For directory editors", te: "డైరెక్టరీ ఎడిటర్ల కోసం" },
  // editor page
  adminTitle: { en: "Directory editor", te: "డైరెక్టరీ ఎడిటర్" },
  adminIntro: {
    en: "Add labs and emergency services. Mark a listing verified only after you phone them and confirm name, phone and timings.",
    te: "ల్యాబ్‌లు, అత్యవసర సేవలు చేర్చండి. ఫోన్ చేసి పేరు, ఫోన్, సమయాలు నిర్ధారించిన తర్వాతే నిర్ధారించబడింది అని గుర్తించండి.",
  },
  notEditor: {
    en: "Only directory editors named by Rx Fingertip can change these listings.",
    te: "Rx Fingertip నియమించిన డైరెక్టరీ ఎడిటర్లు మాత్రమే ఈ జాబితాలు మార్చగలరు.",
  },
  addNew: { en: "Add a listing", te: "జాబితా చేర్చండి" },
  editing: { en: "Edit listing", te: "జాబితా మార్చండి" },
  name: { en: "Name", te: "పేరు" },
  town: { en: "Town / mandal", te: "ఊరు / మండలం" },
  address: { en: "Address (optional)", te: "చిరునామా (ఐచ్ఛికం)" },
  phone: { en: "Phone", te: "ఫోన్" },
  services: { en: "Tests / services (optional)", te: "పరీక్షలు / సేవలు (ఐచ్ఛికం)" },
  timings: { en: "Timings (optional)", te: "సమయాలు (ఐచ్ఛికం)" },
  save: { en: "Save", te: "సేవ్ చేయండి" },
  saved: { en: "Saved.", te: "సేవ్ అయింది." },
  cancelEdit: { en: "Cancel", te: "రద్దు" },
  edit: { en: "Edit", te: "మార్చండి" },
  verifyNote: {
    en: "How did you confirm? (e.g. called 29 Oct, spoke to reception)",
    te: "ఎలా నిర్ధారించారు? (ఉదా: 29 అక్టోబర్ కాల్ చేసి రిసెప్షన్‌తో మాట్లాడాను)",
  },
  markVerified: { en: "Mark verified", te: "నిర్ధారించబడింది అని గుర్తించండి" },
  markUnverified: { en: "Remove verification", te: "నిర్ధారణ తీసివేయండి" },
  hide: { en: "Hide", te: "దాచండి" },
  show: { en: "Show again", te: "మళ్ళీ చూపించండి" },
  hidden: { en: "Hidden", te: "దాచబడింది" },
  phoneChangeNote: {
    en: "Changing name, phone, address, town, district or type removes the verification until it is checked again.",
    te: "పేరు, ఫోన్, చిరునామా, ఊరు, జిల్లా లేదా రకం మారిస్తే మళ్ళీ తనిఖీ చేసే వరకు నిర్ధారణ తొలగుతుంది.",
  },
} satisfies Record<string, T>;

export const LISTING_KINDS = [
  "lab",
  "emergency",
  "ambulance",
  "blood_bank",
  "pharmacy_24x7",
  "transport",
  "heavy_vehicle",
] as const;
export type ListingKind = (typeof LISTING_KINDS)[number];
export const kindLabel: Record<ListingKind, T> = {
  lab: { en: "Lab / diagnostic centre", te: "ల్యాబ్ / డయాగ్నస్టిక్ కేంద్రం" },
  emergency: { en: "Casualty / emergency ward", te: "క్యాజువాలిటీ / అత్యవసర విభాగం" },
  ambulance: { en: "Ambulance", te: "అంబులెన్స్" },
  blood_bank: { en: "Blood bank", te: "బ్లడ్ బ్యాంక్" },
  pharmacy_24x7: { en: "24-hour pharmacy", te: "24 గంటల ఫార్మసీ" },
  transport: { en: "Village auto (route & timings)", te: "గ్రామ ఆటో (రూట్ & సమయాలు)" },
  heavy_vehicle: { en: "Heavy / goods vehicle", te: "భారీ / సరుకు వాహనం" },
};
export const GROUPS = {
  labs: ["lab"],
  emergency: ["emergency", "ambulance", "blood_bank", "pharmacy_24x7"],
  transport: ["transport", "heavy_vehicle"],
} as const satisfies Record<string, readonly ListingKind[]>;
export type Group = keyof typeof GROUPS;

/** Side button (owner, 20 Nov 2026): ambulance first, then transport vehicles. Fixed national numbers. */
export const AMBULANCE_LINES: { number: string; label: T }[] = [
  { number: "108", label: { en: "Ambulance — free, any emergency", te: "అంబులెన్స్ — ఉచితం, ఏ అత్యవసరమైనా" } },
  { number: "102", label: { en: "Mother & child vehicle — free", te: "తల్లి & బిడ్డ వాహనం — ఉచితం" } },
];
export const sideUi = {
  button: { en: "Transport", te: "రవాణా" },
  title: { en: "Transport", te: "రవాణా" },
  ambulances: { en: "Private ambulances", te: "ప్రైవేట్ అంబులెన్స్‌లు" },
  transport: { en: "Village autos — routes & timings", te: "గ్రామ ఆటోలు — రూట్లు & సమయాలు" },
  heavy: { en: "Heavy & goods vehicles", te: "భారీ & సరుకు వాహనాలు" },
  emergencyHead: { en: "Ambulance & hospital emergency", te: "అంబులెన్స్ & ఆసుపత్రి అత్యవసరం" },
  notAmbulance: { en: "Not an ambulance. For a medical emergency call 108.", te: "ఇది అంబులెన్స్ కాదు. వైద్య అత్యవసరానికి 108కి కాల్ చేయండి." },
  none: { en: "None listed yet.", te: "ఇంకా ఎవరూ లేరు." },
  call: { en: "Call", te: "కాల్" },
  night: { en: "24 hours", te: "24 గంటలు" },
  unverified: { en: "Not verified — confirm on the phone", te: "నిర్ధారించలేదు — ఫోన్‌లో అడగండి" },
  all: { en: "See all", te: "అన్నీ చూడండి" },
  close: { en: "Close", te: "మూసివేయండి" },
  hospitals: { en: "Hospitals — call for emergency", te: "ఆసుపత్రులు — అత్యవసరానికి కాల్ చేయండి" },
  hospitalsNote: { en: "Hospital phone numbers from the public directory. Ask for casualty / emergency when they answer.", te: "పబ్లిక్ డైరెక్టరీ నుండి ఆసుపత్రి నంబర్లు. ఫోన్ ఎత్తగానే క్యాజువాలిటీ / అత్యవసర విభాగం అడగండి." },
  district: { en: "District", te: "జిల్లా" },
  searchHospital: { en: "Hospital or town", te: "ఆసుపత్రి లేదా ఊరు" },
  more: { en: "Show more", te: "ఇంకా చూపించు" },
  failed: { en: "Could not load. Check the internet.", te: "లోడ్ కాలేదు. ఇంటర్నెట్ చూడండి." },
};

/** Hospitals that usually take emergencies, from telangana_healthcare_directory (clinics left out). */
export const EMERGENCY_FACILITY_TYPES = ["Government Hospital", "Medical College Hospital", "Multi-Specialty Hospital", "Hospital", "Specialty Hospital", "Government Maternity Hospital", "Nursing Home"] as const;
export type DirHospital = { id: string | number; hospital_name: string; city_or_mandal: string | null; district: string | null; contact_number: string | null; facility_type: string | null; verification_status: string | null };
const TYPE_RANK: Record<string, number> = { "Government Hospital": 0, "Medical College Hospital": 0, "Multi-Specialty Hospital": 1, "Hospital": 2, "Specialty Hospital": 2, "Government Maternity Hospital": 3, "Nursing Home": 4 };
/** Phone required; every typed word must match name/town/type; government and big hospitals first. */
export function emergencyHospitals(rows: readonly DirHospital[], q: string): DirHospital[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return rows
    .filter((r) => !!r.contact_number?.trim())
    .filter((r) => { const h = `${r.hospital_name} ${r.city_or_mandal ?? ""} ${r.facility_type ?? ""}`.toLowerCase(); return words.every((w) => h.includes(w)); })
    .sort((a, b) => (TYPE_RANK[a.facility_type ?? ""] ?? 9) - (TYPE_RANK[b.facility_type ?? ""] ?? 9) || a.hospital_name.localeCompare(b.hospital_name));
}

/** Active listings of one kind with a phone, verified first, then 24-hour, then by name. */
export function sideList(rows: readonly Listing[], kind: ListingKind, limit = 8): Listing[] {
  return rows
    .filter((r) => r.active && r.kind === kind && !!r.phone)
    .sort((a, b) => Number(b.verification_status === "verified") - Number(a.verification_status === "verified")
      || Number(b.open_24x7) - Number(a.open_24x7) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** National emergency numbers in India (fixed content, not from the database). */
export const HELPLINES: { number: string; label: T }[] = [
  { number: "108", label: { en: "Ambulance", te: "అంబులెన్స్" } },
  { number: "112", label: { en: "All emergencies", te: "అన్ని అత్యవసరాలు" } },
  { number: "100", label: { en: "Police", te: "పోలీస్" } },
  { number: "101", label: { en: "Fire", te: "అగ్నిమాపక" } },
];

export type Listing = {
  id: string;
  kind: string;
  name: string;
  district: string;
  town: string;
  address: string | null;
  phone: string | null;
  open_24x7: boolean;
  home_collection: boolean;
  services: string | null;
  timings: string | null;
  verification_status: string;
  verified_at: string | null;
  active: boolean;
};

export const RECHECK_DAYS = 365;
/** What badge to show: verified within a year, needs recheck after a year, otherwise not verified. */
export function verificationState(
  l: Pick<Listing, "verification_status" | "verified_at">,
  now: number,
): "verified" | "recheck" | "unverified" {
  if (l.verification_status !== "verified" || !l.verified_at) return "unverified";
  const at = Date.parse(l.verified_at);
  if (Number.isNaN(at)) return "unverified";
  return now - at > RECHECK_DAYS * 86_400_000 ? "recheck" : "verified";
}

/** Filter by group, district, 24-hour flag and free-text words (all words must match). Verified first, then name. */
export function filterListings(
  rows: Listing[],
  group: Group,
  q: string,
  district: string,
  only24: boolean,
  now: number,
): Listing[] {
  const kinds = GROUPS[group] as readonly string[];
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rank = (l: Listing) => (verificationState(l, now) === "verified" ? 0 : 1);
  return rows
    .filter((r) => {
      if (!r.active || !kinds.includes(r.kind)) return false;
      if (district && r.district !== district) return false;
      if (only24 && !r.open_24x7) return false;
      const hay =
        `${r.name} ${r.town} ${r.district} ${r.services ?? ""} ${r.address ?? ""}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

/** "29 Oct 2026" style date, independent of the browser locale. */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    d.getUTCMonth()
  ];
  return `${d.getUTCDate()} ${m} ${d.getUTCFullYear()}`;
}

export type ListingForm = {
  kind: ListingKind;
  name: string;
  district: string;
  town: string;
  address: string;
  phone: string;
  open_24x7: boolean;
  home_collection: boolean;
  services: string;
  timings: string;
};
export const emptyForm = (kind: ListingKind = "lab"): ListingForm => ({
  kind,
  name: "",
  district: "",
  town: "",
  address: "",
  phone: "",
  open_24x7: false,
  home_collection: false,
  services: "",
  timings: "",
});
/** Same rules as save_care_listing in the database; returns the first problem or null. */
export function validateListing(f: ListingForm): "bad_name" | "bad_phone" | "text_too_long" | null {
  const n = f.name.trim(),
    d = f.district.trim(),
    tw = f.town.trim(),
    ph = f.phone.trim();
  if (n.length < 2 || n.length > 120 || !d || d.length > 80 || !tw || tw.length > 80)
    return "bad_name";
  if (ph && !/^\+?[0-9 -]{3,20}$/.test(ph)) return "bad_phone";
  if (
    f.address.trim().length > 300 ||
    f.services.trim().length > 500 ||
    f.timings.trim().length > 200
  )
    return "text_too_long";
  return null;
}
export const listingErrors: Record<string, T> = {
  bad_name: {
    en: "Name (2+ letters), town and district are needed.",
    te: "పేరు (2+ అక్షరాలు), ఊరు, జిల్లా కావాలి.",
  },
  bad_phone: {
    en: "Phone can have only numbers, spaces, - and a leading +.",
    te: "ఫోన్‌లో అంకెలు, ఖాళీలు, - మరియు మొదట + మాత్రమే ఉండాలి.",
  },
  text_too_long: { en: "Some text is too long.", te: "కొంత వచనం చాలా పెద్దది." },
  note_required: {
    en: "Write how you confirmed it (at least 5 letters).",
    te: "ఎలా నిర్ధారించారో రాయండి (కనీసం 5 అక్షరాలు).",
  },
  not_allowed: {
    en: "Only directory editors can do this.",
    te: "డైరెక్టరీ ఎడిటర్లు మాత్రమే ఇది చేయగలరు.",
  },
  generic: { en: "Could not save. Please try again.", te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
};
export function listingErrorText(message: string | undefined): T {
  const k = Object.keys(listingErrors).find((x) => x !== "generic" && (message ?? "").includes(x));
  return listingErrors[k ?? "generic"]!;
}
