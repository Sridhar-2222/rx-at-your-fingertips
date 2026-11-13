// Owner dashboard (work order 13 Nov 2026): one login, twelve benefit sections, Home → Section → Work.
// Every item opens a screen that already exists (a test checks the route tree), so nothing is rebuilt or lost.
// Visibility is UI only: an item shows when the person belongs to a business of one of its kinds. Data access is
// still decided by RLS on every screen, so another business's records are never exposed by this page.
export type BizKind = "chemist" | "distributor" | "hospital" | "clinic";
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type OwnerItem = { to: string; title: T; kinds: readonly BizKind[] | "any" };
export type OwnerSection = { id: string; title: T; items: OwnerItem[] };

const ANY = "any" as const;
const CHEM: BizKind[] = ["chemist"];
const DIST: BizKind[] = ["distributor"];
const TRADE: BizKind[] = ["chemist", "distributor"];
const CARE: BizKind[] = ["hospital", "clinic"];
const i = (to: string, title: T, kinds: OwnerItem["kinds"]): OwnerItem => ({ to, title, kinds });

export const OWNER_SECTIONS: OwnerSection[] = [
  { id: "pharmacies", title: p("My Pharmacies", "నా ఫార్మసీలు"), items: [
    i("/simple", p("Shortage list & orders", "కొరత జాబితా & ఆర్డర్లు"), CHEM),
    i("/shop-stock", p("Shop stock", "షాప్ స్టాక్"), CHEM),
    i("/photo-pilot", p("Stock photos", "స్టాక్ ఫోటోలు"), CHEM),
    i("/photo-check", p("Check & confirm photos", "ఫోటోలు సరిచూసి నిర్ధారించండి"), CHEM),
    i("/shelf-check", p("Shelf check: 25 items", "షెల్ఫ్ తనిఖీ: 25"), CHEM),
    i("/stock-book", p("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం"), CHEM),
  ] },
  { id: "distribution", title: p("My Distribution", "నా పంపిణీ"), items: [
    i("/simple", p("Chemist orders", "కెమిస్ట్ ఆర్డర్లు"), DIST),
    i("/orders", p("All orders & dues", "అన్ని ఆర్డర్లు & బకాయిలు"), DIST),
    i("/stock-import", p("Upload stock list", "స్టాక్ జాబితా అప్‌లోడ్"), DIST),
  ] },
  { id: "customers", title: p("My Customers", "నా కస్టమర్లు"), items: [
    i("/patient-orders", p("Patient medicine requests", "రోగుల మందుల అభ్యర్థనలు"), CHEM),
    i("/patient-register", p("Patient register", "రోగుల రిజిస్టర్"), ["chemist", "hospital", "clinic"]),
    i("/business-app", p("Customers & khata", "కస్టమర్లు & ఖాతా"), ANY),
  ] },
  { id: "bills", title: p("My Bills", "నా బిల్లులు"), items: [
    i("/purchase-invoice", p("Purchase bills", "కొనుగోలు బిల్లులు"), CHEM),
    i("/sales-bill", p("Sales slips", "అమ్మకాల చీటీలు"), CHEM),
    i("/gst-invoice", p("GST invoice", "GST ఇన్వాయిస్"), ANY),
    i("/gst-purchase", p("GST purchase bill", "GST కొనుగోలు బిల్లు"), ANY),
    i("/accounts", p("Hospital accounts", "ఆసుపత్రి ఖాతాలు"), ["hospital"]),
  ] },
  { id: "vault", title: p("My Vault", "నా వాల్ట్"), items: [
    i("/vault", p("Open Fingertip Vault", "ఫింగర్‌టిప్ వాల్ట్ తెరవండి"), ANY),
    i("/vault/saved", p("Saved links & notes", "సేవ్ చేసిన లింకులు & నోట్లు"), ANY),
  ] },
  { id: "hospitals", title: p("My Hospitals", "నా ఆసుపత్రులు"), items: [
    i("/hospital-desk", p("Hospital desk", "ఆసుపత్రి డెస్క్"), CARE),
    i("/announcements", p("Announcements", "ప్రకటనలు"), CARE),
  ] },
  { id: "doctors", title: p("My Doctors", "నా డాక్టర్లు"), items: [
    i("/doctors", p("Doctor profiles", "డాక్టర్ ప్రొఫైళ్లు"), ANY),
  ] },
  { id: "medicines", title: p("My Medicines", "నా మందులు"), items: [
    i("/stock-records", p("Find a medicine in stock", "స్టాక్‌లో మందు వెతకండి"), CHEM),
    i("/special-drugs", p("Special drugs register", "ప్రత్యేక మందుల రిజిస్టర్"), CHEM),
    i("/rx-reading", p("Read a prescription", "ప్రిస్క్రిప్షన్ చదవండి"), CHEM),
    i("/shortages", p("Running out", "అయిపోతున్నవి"), CHEM),
  ] },
  { id: "whatsapp", title: p("My WhatsApp", "నా వాట్సాప్"), items: [
    i("/whatsapp-link", p("Link WhatsApp", "వాట్సాప్ లింక్"), ANY),
    i("/bulk-reminder", p("Send reminders", "రిమైండర్లు పంపండి"), ANY),
    i("/commands", p("Meta AI commands", "Meta AI ఆదేశాలు"), ANY),
  ] },
  { id: "reports", title: p("My Business Reports", "నా వ్యాపార నివేదికలు"), items: [
    i("/stock-report", p("Stock report", "స్టాక్ నివేదిక"), CHEM),
    i("/stock-review", p("Stock review", "స్టాక్ సమీక్ష"), CHEM),
    i("/daily-summary", p("Today's summary", "ఈరోజు సారాంశం"), ANY),
    i("/gst-books", p("Profit & GST books", "లాభం & GST పుస్తకాలు"), ANY),
    i("/business-analytics", p("Sales file analysis", "అమ్మకాల ఫైల్ విశ్లేషణ"), ["distributor", "hospital"]),
  ] },
  { id: "team", title: p("My Team & Access", "నా బృందం & అనుమతులు"), items: [
    i("/pharmacy", p("Staff of each business", "ప్రతి వ్యాపార సిబ్బంది"), ANY),
    i("/attendance", p("Attendance", "హాజరు"), ANY),
    i("/photo-review", p("Approve staff photo entries", "సిబ్బంది ఫోటో నమోదులు ఆమోదించండి"), CHEM),
  ] },
  { id: "settings", title: p("My Settings", "నా సెట్టింగ్‌లు"), items: [
    i("/set-password", p("Set password", "పాస్‌వర్డ్ సెట్ చేయండి"), ANY),
    i("/shop-poster", p("Shop QR poster", "షాప్ QR పోస్టర్"), CHEM),
    i("/help", p("Help", "సహాయం"), ANY),
  ] },
];

/** Items this person may open: their business kinds decide (UI only; RLS still guards every screen). */
export function ownerItems(section: OwnerSection, kinds: readonly string[]): OwnerItem[] {
  if (!kinds.length) return [];
  return section.items.filter((it) => it.kinds === ANY || it.kinds.some((k) => kinds.includes(k)));
}
/** Sections with at least one item for this person; empty sections are hidden (no dead ends). */
export const ownerSections = (kinds: readonly string[]) => OWNER_SECTIONS.filter((s) => ownerItems(s, kinds).length > 0);
export const ownerSection = (id: string) => OWNER_SECTIONS.find((s) => s.id === id);

export const ownerUi = {
  title: p("My businesses", "నా వ్యాపారాలు"),
  open: p("All my businesses", "నా అన్ని వ్యాపారాలు"),
  none: p("You are not in any business yet", "మీరు ఇంకా ఏ వ్యాపారంలోనూ లేరు"),
  notHere: p("Not available for your businesses", "మీ వ్యాపారాలకు అందుబాటులో లేదు"),
};
