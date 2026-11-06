// Stock movements (purchase/sale/count), counter calculator, non-moving alerts, doctor/hospital profiles.
type T = { en: string; te: string };
export type MoveKind = "purchase" | "sale" | "adjust";

export type MoveForm = { entry_id: string; kind: MoveKind; qty: string; rate: string; invoice: string; party: string; on: string };
export type MoveErr = "pick" | "qty" | "rate" | "too_long" | "date" | "not_enough";

export function validateMove(f: MoveForm, current: number | null, today: string): MoveErr | null {
  if (!f.entry_id || current === null) return "pick";
  const q = Number(f.qty);
  if (f.qty.trim() === "" || !Number.isFinite(q) || q === 0 || Math.abs(q) > 1_000_000 || (f.kind !== "adjust" && q < 0)) return "qty";
  if (f.rate.trim() !== "") { const r = Number(f.rate); if (!Number.isFinite(r) || r < 0 || r > 1_000_000) return "rate"; }
  if (f.invoice.length > 60 || f.party.length > 120) return "too_long";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.on) || f.on > today) return "date";
  if (qtyAfter(current, f.kind, q) < 0) return "not_enough";
  return null;
}

export function qtyAfter(current: number, kind: MoveKind, q: number): number {
  return current + (kind === "purchase" ? q : kind === "sale" ? -q : q);
}

// Counter calculator: lines of qty × rate, rounded to paise.
export type CalcLine = { qty: string; rate: string };
export function calcTotal(lines: CalcLine[]): number {
  let paise = 0;
  for (const l of lines) {
    const q = Number(l.qty), r = Number(l.rate);
    if (Number.isFinite(q) && Number.isFinite(r) && q > 0 && r >= 0) paise += Math.round(q * r * 100);
  }
  return paise / 100;
}

// Items with stock but no sale in `days` days (since added, if never sold).
export function nonMoving<E extends { id: string; quantity: number; created_at: string }>(entries: E[], lastSale: Map<string, string>, today: string, days = 60): E[] {
  const cutoff = new Date(Date.parse(today + "T00:00:00Z") - days * 86400000).toISOString().slice(0, 10);
  return entries.filter((e) => e.quantity > 0 && (lastSale.get(e.id) ?? e.created_at.slice(0, 10)) < cutoff);
}

export type ProfileForm = { kind: "doctor" | "hospital"; name: string; specialty: string; town: string; district: string; phone: string; timings: string; about: string; emergency: boolean; insurance_desk: string; lab_pickup: string };
export type ProfileErr = "name" | "place" | "phone" | "too_long";
export function validateProfile(f: ProfileForm): ProfileErr | null {
  const n = f.name.trim();
  if (n.length < 2 || n.length > 120) return "name";
  if (!f.town.trim() || !f.district.trim() || f.town.length > 80 || f.district.length > 80) return "place";
  if (f.phone.trim() && !/^\+?[0-9 -]{6,20}$/.test(f.phone.trim())) return "phone";
  if (f.specialty.length > 120 || f.timings.length > 200 || f.about.length > 1000 || f.insurance_desk.length > 300 || f.lab_pickup.length > 300) return "too_long";
  return null;
}

export function filterProfiles<P extends { name: string; specialty: string | null; town: string; district: string }>(rows: P[], q: string, district: string): P[] {
  const s = q.trim().toLowerCase();
  return rows.filter((r) => (!district || r.district === district) && (!s || [r.name, r.specialty ?? "", r.town].some((x) => x.toLowerCase().includes(s))));
}

export const c2 = {
  movesTitle: { en: "Purchases, sales & counts", te: "కొనుగోళ్లు, అమ్మకాలు & లెక్కలు" },
  movesIntro: { en: "Record distributor purchases, daily sales from your book, and count corrections. Each entry changes the item's quantity and stays in history; it cannot be edited or deleted.", te: "డిస్ట్రిబ్యూటర్ కొనుగోళ్లు, పుస్తకం నుండి రోజువారీ అమ్మకాలు, లెక్క సవరణలు నమోదు చేయండి. ప్రతి నమోదు పరిమాణం మారుస్తుంది, చరిత్రలో ఉంటుంది; మార్చలేరు, తొలగించలేరు." },
  item: { en: "Stock item", te: "స్టాక్ వస్తువు" }, pickItem: { en: "Choose item", te: "వస్తువు ఎంచుకోండి" },
  purchase: { en: "Purchase", te: "కొనుగోలు" }, sale: { en: "Sale", te: "అమ్మకం" }, adjust: { en: "Count correction (+/−)", te: "లెక్క సవరణ (+/−)" },
  qty: { en: "Quantity", te: "పరిమాణం" }, rate: { en: "Rate ₹ (optional)", te: "ధర ₹ (ఐచ్ఛికం)" },
  invoice: { en: "Distributor invoice no.", te: "డిస్ట్రిబ్యూటర్ ఇన్వాయిస్ నం." }, party: { en: "Distributor / note", te: "డిస్ట్రిబ్యూటర్ / గమనిక" },
  on: { en: "Date", te: "తేదీ" }, save: { en: "Save entry", te: "నమోదు సేవ్" }, saved: { en: "Saved. New quantity:", te: "సేవ్ అయింది. కొత్త పరిమాణం:" },
  now: { en: "Now in stock", te: "ఇప్పుడు స్టాక్" }, history: { en: "History", te: "చరిత్ర" }, historyLimit: { en: "Showing the latest 1,000 movements. Older history is not shown on this page yet.", te: "చివరి 1,000 కదలికలు చూపిస్తున్నాం. పాత చరిత్రను ఈ పేజీలో ఇంకా చూపించడం లేదు." }, noHistory: { en: "No entries yet.", te: "ఇంకా నమోదులు లేవు." },
  calc: { en: "Counter calculator", te: "కౌంటర్ లెక్కింపు" }, calcNote: { en: "Adds qty × rate for a customer bill. Not saved.", te: "కస్టమర్ బిల్లుకు పరిమాణం × ధర కలుపుతుంది. సేవ్ కాదు." },
  addLine: { en: "Add line", te: "లైన్ జోడించు" }, clear: { en: "Clear", te: "క్లియర్" }, total: { en: "Total", te: "మొత్తం" },
  nonMoving: { en: "Not sold in 60 days", te: "60 రోజులుగా అమ్ముడుపోలేదు" }, nonMovingNone: { en: "Every item with stock has sold in the last 60 days.", te: "స్టాక్ ఉన్న ప్రతి వస్తువు గత 60 రోజుల్లో అమ్ముడైంది." },
  noItems: { en: "Add stock items first on the Shop stock page.", te: "ముందుగా షాప్ స్టాక్ పేజీలో వస్తువులు జోడించండి." },
  // doctors / hospitals
  docTitle: { en: "Doctors & hospitals", te: "డాక్టర్లు & ఆసుపత్రులు" },
  docIntro: { en: "Profiles written by doctors and hospitals themselves. Not verified by Rx Fingertip — call to confirm before visiting.", te: "డాక్టర్లు, ఆసుపత్రులు స్వయంగా రాసిన ప్రొఫైల్స్. Rx Fingertip ధృవీకరించలేదు — వెళ్లే ముందు ఫోన్ చేసి నిర్ధారించుకోండి." },
  search: { en: "Search name, specialty or town", te: "పేరు, విభాగం లేదా ఊరు వెతకండి" },
  doctor: { en: "Doctor", te: "డాక్టర్" }, hospital: { en: "Hospital", te: "ఆసుపత్రి" },
  none: { en: "No published profiles yet.", te: "ఇంకా ప్రచురించిన ప్రొఫైల్స్ లేవు." },
  emergency: { en: "24×7 emergency", te: "24×7 అత్యవసర సేవ" }, insurance: { en: "Insurance desk", te: "బీమా డెస్క్" }, lab: { en: "Lab sample pickup", te: "ల్యాబ్ నమూనా సేకరణ" },
  timings: { en: "Timings", te: "సమయాలు" }, unverified: { en: "Not verified", te: "ధృవీకరించలేదు" },
  myProfile: { en: "My profile", te: "నా ప్రొఫైల్" }, manage: { en: "Create or edit my profile", te: "నా ప్రొఫైల్ సృష్టించు/మార్చు" },
  name: { en: "Name (doctor or hospital)", te: "పేరు (డాక్టర్ లేదా ఆసుపత్రి)" }, specialty: { en: "Specialty / departments", te: "విభాగం / విభాగాలు" },
  town: { en: "Town / mandal", te: "ఊరు / మండలం" }, district: { en: "District", te: "జిల్లా" }, phone: { en: "Phone", te: "ఫోన్" },
  about: { en: "About / practice info (no treatment claims)", te: "గురించి / ప్రాక్టీస్ వివరాలు (చికిత్స హామీలు వద్దు)" },
  published: { en: "Show publicly", te: "అందరికీ చూపించు" }, saveProfile: { en: "Save profile", te: "ప్రొఫైల్ సేవ్" },
  ownNote: { en: "Write only true details about yourself. A directory editor may verify published profiles; until then, your profile will show “Not verified”.", te: "మీ గురించి నిజమైన వివరాలు మాత్రమే రాయండి. ప్రచురించిన ప్రొఫైల్‌ను డైరెక్టరీ ఎడిటర్ ధృవీకరించవచ్చు; అప్పటి వరకు “ధృవీకరించలేదు” అని చూపిస్తుంది." },
  call: { en: "Call", te: "కాల్" }, all: { en: "All", te: "అన్నీ" },
  kindFilter: { en: "Doctor or hospital", te: "డాక్టర్ లేదా ఆసుపత్రి" },
  noneYetTitle: { en: "Doctor profiles are not available yet", te: "డాక్టర్ ప్రొఫైల్స్ ఇంకా అందుబాటులో లేవు" },
  noneYetBody: { en: "Doctors and hospitals are being invited to add their details. Until then, use the Telangana hospital list to find a hospital near you.", te: "డాక్టర్లు, ఆసుపత్రులను తమ వివరాలు చేర్చమని ఆహ్వానిస్తున్నాం. అప్పటి వరకు, మీ దగ్గరి ఆసుపత్రి కోసం తెలంగాణ ఆసుపత్రుల జాబితా చూడండి." },
  openHospitals: { en: "Open hospital list", te: "ఆసుపత్రుల జాబితా తెరవండి" },
  noMatch: { en: "No doctor or hospital matches your search.", te: "మీ వెతుకులాటకు సరిపడే డాక్టర్ లేదా ఆసుపత్రి లేదు." },
  clearSearch: { en: "Clear search", te: "వెతుకులాట తీసివేయండి" },
  profileSaved: { en: "Profile saved.", te: "ప్రొఫైల్ సేవ్ అయింది." },
  profileSaveFailed: { en: "Could not save. Check your internet and try again.", te: "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి." },
} satisfies Record<string, T>;

/** Which empty message the doctor search shows: nothing published at all, or only no match for the filters. */
export function doctorEmptyState(total: number, hits: number): "none_yet" | "no_match" | null {
  if (total === 0) return "none_yet";
  return hits === 0 ? "no_match" : null;
}

/** Only doctor/hospital accounts (or anyone who already has a profile) see the profile editor; patients never do. */
export function showsProfileEditor(accountType: string | null | undefined, ownProfiles: number): boolean {
  return accountType === "doctor" || accountType === "hospital" || ownProfiles > 0;
}

/** Hospital accounts start on the hospital form; everyone else on the doctor form. */
export function defaultProfileKind(accountType: string | null | undefined): "doctor" | "hospital" {
  return accountType === "hospital" ? "hospital" : "doctor";
}

export const moveErrText: Record<MoveErr, T> = {
  pick: { en: "Choose a stock item.", te: "స్టాక్ వస్తువు ఎంచుకోండి." },
  qty: { en: "Enter a quantity (above 0; corrections may be negative).", te: "పరిమాణం ఇవ్వండి (0 కంటే ఎక్కువ; సవరణలు మైనస్ కావచ్చు)." },
  rate: { en: "Rate must be 0 or more.", te: "ధర 0 లేదా ఎక్కువ ఉండాలి." },
  too_long: { en: "Text is too long.", te: "వచనం చాలా పొడవుగా ఉంది." },
  date: { en: "Date cannot be in the future.", te: "తేదీ భవిష్యత్తులో ఉండకూడదు." },
  not_enough: { en: "Not enough stock for this sale.", te: "ఈ అమ్మకానికి సరిపడా స్టాక్ లేదు." },
};
export const profileErrText: Record<ProfileErr, T> = {
  name: { en: "Enter a name (2–120 letters).", te: "పేరు ఇవ్వండి (2–120 అక్షరాలు)." },
  place: { en: "Enter town and district.", te: "ఊరు, జిల్లా ఇవ్వండి." },
  phone: { en: "Phone number looks wrong.", te: "ఫోన్ నంబర్ తప్పుగా ఉంది." },
  too_long: { en: "Some text is too long.", te: "కొంత వచనం చాలా పొడవుగా ఉంది." },
};
