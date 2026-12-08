// Separate apps per vertical (owner, 8 Nov 2026: "split the app ... one for chemist, one for distributor, one per
// patient, one per practising doctor", "Hospital as its own app", "I should be able to forward each vertical for
// separate operation"). One system underneath (same sign-in, same data, orders still flow between them); each
// vertical has its own link, name, home-screen install and only its own buttons. Opening a vertical's link keeps
// this phone in that app until "Switch app" is used.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const VERTICALS = ["chemist", "distributor", "patient", "doctor", "hospital"] as const;
export type Vertical = (typeof VERTICALS)[number];
export const isVertical = (v: unknown): v is Vertical =>
  typeof v === "string" && (VERTICALS as readonly string[]).includes(v);

/** The business kind a vertical works in (doctor → clinic); patients have none. */
export const verticalKind: Record<
  Vertical,
  "chemist" | "distributor" | "clinic" | "hospital" | null
> = {
  chemist: "chemist",
  distributor: "distributor",
  patient: null,
  doctor: "clinic",
  hospital: "hospital",
};

/** Map vertical to role color (for app-wide design system). */
export const verticalRole: Record<Vertical, "chemist" | "distributor" | "patient" | "doctor" | "hospital"> = {
  chemist: "chemist",
  distributor: "distributor",
  patient: "patient",
  doctor: "doctor",
  hospital: "hospital",
};

export const verticalName: Record<Vertical, T> = {
  chemist: p("Rx Chemist (Any shop)", "Rx కెమిస్ట్ (ఏ షాపైనా)"),
  distributor: p("Rx Distributor (Wholesaler)", "Rx డిస్ట్రిబ్యూటర్ (హోల్‌సేల్)"),
  patient: p("Rx Patient (Customer)", "Rx పేషెంట్ (కస్టమర్)"),
  doctor: p("Rx Doctor", "Rx డాక్టర్"),
  hospital: p("Rx Hospital", "Rx ఆసుపత్రి"),
};

export const verticalBlurb: Record<Vertical, T> = {
  chemist: p(
    "For chemists and pharmacy staff: sell, buy, stock, bills, shortages and patients.",
    "కెమిస్ట్‌లు, ఫార్మసీ సిబ్బంది కోసం: అమ్మకం, కొనుగోలు, స్టాక్, బిల్లులు, కొరత, రోగులు.",
  ),
  distributor: p(
    "For distributors and stockists: orders, stock, GST invoices, parties and reports.",
    "డిస్ట్రిబ్యూటర్‌లు, స్టాకిస్ట్‌ల కోసం: ఆర్డర్లు, స్టాక్, GST ఇన్వాయిస్‌లు, పార్టీలు, రిపోర్టులు.",
  ),
  patient: p(
    "For patients and families: send prescriptions to your shop, order medicines, health records and diet plans.",
    "రోగులు, కుటుంబాల కోసం: ప్రిస్క్రిప్షన్ షాప్‌కి పంపండి, మందులు ఆర్డర్ చేయండి, ఆరోగ్య రికార్డులు, డైట్ ప్లాన్.",
  ),
  doctor: p(
    "For practising doctors and clinics: patient register, diet charts and team commands.",
    "ప్రాక్టీస్ చేసే డాక్టర్‌లు, క్లినిక్‌ల కోసం: పేషెంట్ రిజిస్టర్, డైట్ చార్టులు, టీమ్ కమాండ్‌లు.",
  ),
  hospital: p(
    "For hospitals: patient register, pharmacy, accounts, diet charts and staff.",
    "ఆసుపత్రుల కోసం: పేషెంట్ రిజిస్టర్, ఫార్మసీ, ఖాతాలు, డైట్ చార్టులు, సిబ్బంది.",
  ),
};

/** The forwardable link of a vertical's app. */
export const verticalPath = (v: Vertical): `/${Vertical}` => `/${v}`;
export const verticalUrl = (v: Vertical, origin = "https://rx-fingertip.lovable.app") =>
  `${origin}/${v}`;
/** Each vertical installs as its own home-screen app. */
export const verticalManifest = (v: Vertical | null) =>
  v ? `/apps/${v}.webmanifest` : "/manifest.webmanifest";

/** Text sent when forwarding a vertical's app on WhatsApp. */
export function verticalForwardText(v: Vertical, lang: "en" | "te", origin?: string): string {
  const n = verticalName[v][lang];
  const b = verticalBlurb[v][lang];
  const url = verticalUrl(v, origin);
  return lang === "te"
    ? `${n} యాప్ — ${b}\nఈ లింక్ తెరిచి లాగిన్ అవ్వండి:\n${url}\n(హోమ్ స్క్రీన్‌కి జోడించండి: మెనూ ⋮ → Add to Home screen)`
    : `${n} app — ${b}\nOpen this link and sign in:\n${url}\n(Add it to your home screen: menu ⋮ → Add to Home screen)`;
}

/** Which of a person's workspaces this app shows: only the vertical's kind. Missing membership must never open another department. */
export function membersForVertical<M extends { businesses?: { kind?: string | null } | null }>(
  members: M[],
  v: Vertical | null,
): M[] {
  const kind = v ? verticalKind[v] : null;
  if (!kind) return members;
  const mine = members.filter((m) => m.businesses?.kind === kind);
  return mine;
}

const KEY = "rxf-app";
/** Fired when this phone's app changes, so the header updates at once. */
export const APP_EVENT = "rxf-app-change";
/**
 * Five apps (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 2): phones are no longer kept in one separate app.
 * A value saved earlier is forgotten here, so headers, Home links and installs all use the five-app home.
 */
export function savedVertical(): Vertical | null {
  try {
    if (localStorage.getItem(KEY) !== null) localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: nothing saved */
  }
  return null;
}
/** Points the page's install manifest at this app (or the all-in-one app). */
export function manifestFor(v: Vertical | null): void {
  if (typeof document === "undefined") return;
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const href = verticalManifest(v);
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
}
export function saveVertical(v: Vertical | null): void {
  try {
    if (v) localStorage.setItem(KEY, v);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the phone shows the all-in-one app */
  }
  manifestFor(v);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(APP_EVENT));
}

export const verticalUi = {
  forward: p("Forward this app on WhatsApp", "ఈ యాప్‌ని WhatsAppలో పంపండి"),
  copy: p("Copy link", "లింక్ కాపీ"),
  copied: p("Link copied", "లింక్ కాపీ అయింది"),
  switchApp: p("Switch app (all departments)", "యాప్ మార్చండి (అన్ని విభాగాలు)"),
  install: p(
    "Keep this app on your home screen: browser menu ⋮ → Add to Home screen.",
    "ఈ యాప్‌ని హోమ్ స్క్రీన్‌లో ఉంచండి: బ్రౌజర్ మెనూ ⋮ → Add to Home screen.",
  ),
  appsTitle: p("Separate apps to forward", "పంపడానికి వేర్వేరు యాప్‌లు"),
  appsIntro: p(
    "Each department has its own link and app. Forward the right one: the person sees only that department. Same sign-in and records underneath.",
    "ప్రతి విభాగానికి సొంత లింక్, యాప్ ఉంది. సరైనది పంపండి: వారికి ఆ విభాగం మాత్రమే కనిపిస్తుంది. లాగిన్, రికార్డులు ఒకటే.",
  ),
  open: p("Open", "తెరవండి"),
};

