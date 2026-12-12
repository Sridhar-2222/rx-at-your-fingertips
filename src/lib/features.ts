// One page per feature, for every role, so each part can be checked and noted on its own during the pilot.
// A feature page shows one feature, opens its existing screen (or says it is not built yet),
// lists what is still pending for that screen, and carries the owner's observation notes.
import { reachAreasFor, type ReachPath } from "./reach-home";
import { tasksFor, type HomeKind } from "./role-home";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type FeatureRole = HomeKind;
export type Feature = {
  role: FeatureRole;
  id: string;
  title: T;
  hint: T | null;
  /** Existing screen this feature opens, or null when it is not built yet. */
  to: ReachPath | null;
  /** Chemist Reach page (area id) the feature belongs to, so "back" returns there. */
  menu: string | null;
  menuTitle: T | null;
};

export const FEATURE_ROLES: FeatureRole[] = [
  "chemist",
  "distributor",
  "hospital",
  "clinic",
  "patient",
];

export const roleName: Record<FeatureRole, T> = {
  chemist: p("Chemist", "కెమిస్ట్"),
  distributor: p("Distributor", "డిస్ట్రిబ్యూటర్"),
  hospital: p("Hospital", "ఆసుపత్రి"),
  clinic: p("Doctor / clinic", "డాక్టర్ / క్లినిక్"),
  patient: p("Patient", "రోగి"),
};

/** URL-safe id from an English title: "Invoice & Billing" -> "invoice-billing". */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Names of the existing screens, shown on a feature page so people know where it leads. */
const SCREEN_NAME: Record<ReachPath, T> = {
  "/special-drugs": p("Special-drug records", "ప్రత్యేక మందుల రికార్డులు"),
  "/shop-stock": p("Product photos", "ఉత్పత్తి ఫోటోలు"),
  "/stock-moves": p("Purchase & sales", "కొనుగోలు & అమ్మకాలు"),
  "/stock-review": p("Stock review", "స్టాక్ సమీక్ష"),
  "/purchase-invoice": p("Purchase invoice", "కొనుగోలు ఇన్వాయిస్"),
  "/sales-bill": p("Handwritten sales bill", "చేతిరాత అమ్మకాల బిల్లు"),
  "/stock-records": p("Stock records & expiry", "స్టాక్ రికార్డులు & గడువు"),
  "/shortages": p("Shortage list", "కొరత జాబితా"),
  "/orders": p("Orders & bills", "ఆర్డర్లు & బిల్లులు"),
  "/stock-import": p("Upload stock file", "స్టాక్ ఫైల్ అప్‌లోడ్"),
  "/my-health": p("My personal Bharose Store", "నా వ్యక్తిగత భరోసే స్టోర్"),
  "/directory": p("Hospital list", "ఆసుపత్రుల జాబితా"),
  "/doctors": p("Find a doctor", "డాక్టర్‌ను వెతకండి"),
  "/learn": p("Learning videos", "నేర్చుకునే వీడియోలు"),
  "/patient-orders": p("Patient pre-orders", "రోగుల ప్రీ-ఆర్డర్లు"),
  "/rx-reading": p("Prescription reading", "ప్రిస్క్రిప్షన్ చదవడం"),
  "/my-shops": p("My chemist shops", "నా మెడికల్ షాపులు"),
  "/my-medicines": p("My medicines card", "నా మందుల కార్డు"),
  "/stock-report": p("Date-range report", "తేదీల వారీ నివేదిక"),
  "/business-analytics": p("Business analytics", "వ్యాపార విశ్లేషణ"),
  "/announcements": p("Health announcements", "ఆరోగ్య ప్రకటనలు"),
  "/stock-book": p("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం"),
  "/whatsapp-link": p("Use Fingertip on WhatsApp", "వాట్సాప్‌లో Fingertip వాడండి"),
  "/accounts": p("Accounts", "ఖాతాలు"),
  "/attendance": p("Staff attendance", "సిబ్బంది హాజరు"),
  "/daily-summary": p("Daily summary", "రోజువారీ సారాంశం"),
  "/bulk-reminder": p("Bulk reminder", "బల్క్ రిమైండర్"),
  "/biz": p("Business", "వ్యాపారం"),
  "/photo-pilot": p("Quick photos", "త్వరిత ఫోటోలు"),
  "/photo-batch": p("Batch photos", "బ్యాచ్ ఫోటోలు"),
  "/photo-check": p("Check & confirm", "తనిఖీ & నిర్ధారణ"),
  "/shop-poster": p("Shop join poster", "షాప్ జాయిన్ పోస్టర్"),
  "/trade-circle": p("Trade circle", "ట్రేడ్ సర్కిల్"),
  "/my-records": p("My records", "నా రికార్డులు"),
  "/gst-books": p("Profit & GST", "లాభం & GST"),
  "/diet-plan": p("Diet plan", "ఆహార ప్రణాళిక"),
  "/patient-register": p("Patient register", "పేషెంట్ రిజిస్టర్"),
  "/commands": p("Team commands", "బృంద ఆదేశాలు"),
  "/gst-invoice": p("GST invoice", "GST ఇన్వాయిస్"),
  "/gst-purchase": p("Purchase bill", "కొనుగోలు బిల్లు"),
};

/** Chemist features: one per item on the ten chemist Reach pages (src/lib/reach-home.ts). */
function chemistFeatures(): Feature[] {
  return reachAreasFor("chemist").flatMap((a) =>
    a.items.map((i) => ({
      role: "chemist" as const,
      id: chemistFeatureId(a.id, i.title.en),
      title: i.title,
      hint: i.hint,
      to: i.to ?? null,
      menu: a.id,
      menuTitle: a.title,
    })),
  );
}

function taskFeatures(role: Exclude<FeatureRole, "chemist">): Feature[] {
  return tasksFor(role).map((x) => ({
    role,
    id: slug(x.title.en),
    title: x.title,
    hint: x.hint,
    to: x.to,
    menu: null,
    menuTitle: null,
  }));
}

const ALL: Record<FeatureRole, Feature[]> = {
  chemist: chemistFeatures(),
  distributor: taskFeatures("distributor"),
  hospital: taskFeatures("hospital"),
  clinic: taskFeatures("clinic"),
  patient: taskFeatures("patient"),
};

export function isFeatureRole(role: string | null | undefined): role is FeatureRole {
  return !!role && Object.hasOwn(ALL, role);
}

export function featuresFor(role: string | null | undefined): Feature[] {
  return isFeatureRole(role) ? ALL[role] : [];
}

export function findFeature(
  role: string | null | undefined,
  id: string | null | undefined,
): Feature | null {
  return featuresFor(role).find((f) => f.id === id) ?? null;
}

/** Path of a feature page. */
export function featurePath(f: Pick<Feature, "role" | "id">): string {
  return `/feature/${f.role}/${f.id}`;
}

/** The feature behind a pathname like /feature/chemist/stock-current-stock, if any. */
export function featureFromPath(pathname: string): Feature | null {
  const m = pathname.match(/^\/feature\/([a-z]+)\/([a-z0-9-]+)\/?$/);
  return m ? findFeature(m[1], m[2]) : null;
}

/** The chemist feature for one Reach page item: "chemist-invoicing" + "GST sales invoice" -> "invoicing-gst-sales-invoice". */
export function chemistFeatureId(areaId: string, title: string): string {
  return `${areaId.replace(/^chemist-/, "")}-${slug(title)}`;
}

export function screenName(to: ReachPath): T {
  return SCREEN_NAME[to];
}

export const featureUi = {
  allTitle: p("All features", "అన్ని ఫీచర్లు"),
  allIntro: p(
    "Every feature has its own page. Open one, try it, and write what needs fixing in the notes at the bottom.",
    "ప్రతి ఫీచర్‌కు దాని స్వంత పేజీ ఉంది. ఒకటి తెరిచి, వాడి చూసి, సరిచేయాల్సినవి కింద నోట్స్‌లో రాయండి.",
  ),
  open: p("Open", "తెరవండి"),
  working: p("Screen ready", "స్క్రీన్ సిద్ధం"),
  notBuilt: p("Not built yet", "ఇంకా తయారు కాలేదు"),
  notBuiltBody: p(
    "This feature has no screen yet. Use the notes below to write what it should do, so it can be built next.",
    "ఈ ఫీచర్‌కు ఇంకా స్క్రీన్ లేదు. ఇది ఏం చేయాలో కింద నోట్స్‌లో రాయండి, తర్వాత తయారు చేయవచ్చు.",
  ),
  checkBody: p(
    "Open the screen, try this task end to end, then write corrections and problems in the notes below.",
    "స్క్రీన్ తెరిచి, ఈ పనిని మొదటి నుండి చివరి వరకు చేసి చూడండి, తర్వాత సవరణలు, సమస్యలు కింద నోట్స్‌లో రాయండి.",
  ),
  backMenu: p("Back to menu", "మెనూకు వెనక్కి"),
  dashboard: p("Dashboard", "డాష్‌బోర్డ్"),
  allLink: p("All features", "అన్ని ఫీచర్లు"),
  notFound: p("This feature page does not exist.", "ఈ ఫీచర్ పేజీ లేదు."),
  ready: p("ready", "సిద్ధం"),
};
