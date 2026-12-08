// Generic Bharose AI Store home (assignment 13 Nov 2026): one login, two modes — My Personal Vault and
// My Business Vault — and twelve benefit buttons. A button either opens a screen that already works
// (to) or is marked "coming soon" (no to), so the home never claims a feature that is not there.
// Nothing new is stored by this file; it only names the existing screens.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type VaultMode = "personal" | "business";
export type VaultHomeTo =
  | "/vault/save"
  | "/vault/documents"
  | "/vault/ask"
  | "/vault/saved"
  | "/accounts"
  | "/customer-app"
  | "/business-app"
  | "/orders";

export type VaultHomeButton = {
  id: string;
  /** Position on the home screen, 1–12. */
  n: number;
  modes: VaultMode[];
  label: T;
  hint: T;
  /** Present only when a working screen exists today. */
  to?: VaultHomeTo;
  /** In My Business Vault this screen opens instead of `to` (e.g. business khata vs personal accounts). */
  toBusiness?: VaultHomeTo;
};

export const VAULT_MODES: { id: VaultMode; label: T; note: T }[] = [
  {
    id: "personal",
    label: p("My Personal Bharose Store", "నా వ్యక్తిగత భరోసే స్టోర్"),
    note: p("My files, accounts, videos, reminders and contacts.", "నా ఫైల్స్, లెక్కలు, వీడియోలు, గుర్తుచేతలు, పరిచయాలు."),
  },
  {
    id: "business",
    label: p("My Business Bharose Store", "నా వ్యాపార భరోసే స్టోర్"),
    note: p("My business, products, services, customers and orders.", "నా వ్యాపారం, ఉత్పత్తులు, సేవలు, కస్టమర్లు, ఆర్డర్లు."),
  },
];

const BOTH: VaultMode[] = ["personal", "business"];
const BIZ: VaultMode[] = ["business"];

export const VAULT_HOME_BUTTONS: VaultHomeButton[] = [
  {
    id: "save",
    n: 1,
    modes: BOTH,
    label: p("Save my files", "నా ఫైల్స్ భద్రపరచండి"),
    hint: p("Photos, PDFs, bills, receipts and documents — one or many at a time.", "ఫోటోలు, PDF, బిల్లులు, రసీదులు, పత్రాలు — ఒకటి లేదా చాలా ఒకేసారి."),
    to: "/vault/documents",
  },
  {
    id: "find",
    n: 2,
    modes: BOTH,
    label: p("Find my information", "నా సమాచారం కనుగొనండి"),
    hint: p("Search your saved files by typing, date, person or content.", "టైప్ చేసి, తేదీ, వ్యక్తి లేదా విషయంతో మీ ఫైల్స్ వెతకండి."),
    to: "/vault/saved",
  },
  {
    id: "accounts",
    n: 3,
    modes: BOTH,
    label: p("My accounts", "నా లెక్కలు"),
    hint: p("Purchases, sales, payments, balances and simple totals.", "కొనుగోళ్లు, అమ్మకాలు, చెల్లింపులు, బాకీలు, సాధారణ మొత్తాలు."),
    to: "/customer-app",
    toBusiness: "/business-app",
  },
  {
    id: "videos",
    n: 4,
    modes: BOTH,
    label: p("My videos", "నా వీడియోలు"),
    hint: p("Saved video links; import from YouTube and Instagram.", "సేవ్ చేసిన వీడియో లింకులు; YouTube, Instagram నుండి తీసుకురండి."),
    to: "/vault/saved",
  },
  {
    id: "products",
    n: 5,
    modes: BIZ,
    label: p("My products", "నా ఉత్పత్తులు"),
    hint: p("Your catalogue with pictures, prices and availability.", "చిత్రాలు, ధరలు, అందుబాటుతో మీ కేటలాగ్."),
    to: "/business-app",
  },
  {
    id: "services",
    n: 6,
    modes: BIZ,
    label: p("My services", "నా సేవలు"),
    hint: p("Services, descriptions and charges you offer.", "మీరు అందించే సేవలు, వివరాలు, ఛార్జీలు."),
    to: "/business-app",
  },
  {
    id: "customers",
    n: 7,
    modes: BIZ,
    label: p("My customers", "నా కస్టమర్లు"),
    hint: p("Invite customers and see the interactions they allow.", "కస్టమర్లను ఆహ్వానించి, వారు అనుమతించిన వివరాలు చూడండి."),
    to: "/business-app",
  },
  {
    id: "orders",
    n: 8,
    modes: BIZ,
    label: p("My orders", "నా ఆర్డర్లు"),
    hint: p("Requests, quotations, confirmations and order status.", "అభ్యర్థనలు, కోట్‌లు, నిర్ధారణలు, ఆర్డర్ స్థితి."),
    to: "/orders",
  },
  {
    id: "reminders",
    n: 9,
    modes: BOTH,
    label: p("My reminders", "నా గుర్తుచేతలు"),
    hint: p("Dues, renewals, warranties and appointments. Coming soon.", "బాకీలు, పునరుద్ధరణలు, వారంటీలు, అపాయింట్‌మెంట్లు. త్వరలో."),
  },
  {
    id: "share",
    n: 10,
    modes: BIZ,
    label: p("Share and promote", "పంచుకోండి, ప్రచారం చేయండి"),
    hint: p("Your shop QR and invite link to share on WhatsApp.", "WhatsAppలో పంచుకోవడానికి మీ షాప్ QR, ఆహ్వాన లింకు."),
    to: "/business-app",
  },
  {
    id: "ask",
    n: 11,
    modes: BOTH,
    label: p("Ask my Bharose Store", "నా భరోసే స్టోర్‌ను అడగండి"),
    hint: p("Ask about your saved items; free AI answers only with your permission.", "మీ సేవ్ చేసిన అంశాల గురించి అడగండి; మీ అనుమతితో మాత్రమే ఉచిత AI సమాధానం."),
    to: "/vault/ask",
  },
  {
    id: "profile",
    n: 12,
    modes: BIZ,
    label: p("My business profile", "నా వ్యాపార ప్రొఫైల్"),
    hint: p("Name, contact, address, hours and the page customers see.", "పేరు, సంప్రదింపు, చిరునామా, సమయాలు, కస్టమర్లు చూసే పేజీ."),
    to: "/business-app",
  },
];

/** The buttons for one mode, in home-screen order. Personal sees the shared buttons; business sees all twelve. */
export const buttonsFor = (mode: VaultMode): VaultHomeButton[] =>
  VAULT_HOME_BUTTONS.filter((b) => b.modes.includes(mode)).map((b) => (mode === "business" && b.toBusiness ? { ...b, to: b.toBusiness } : b));

/** A button is usable only when a working screen is linked; planned buttons are shown but not opened. */
export const isReady = (b: VaultHomeButton): b is VaultHomeButton & { to: VaultHomeTo } => !!b.to;

export const homeUi = {
  title: p("My Bharose Store", "నా భరోసే స్టోర్"),
  intro: p("Choose one thing at a time. Big buttons, Telugu or English.", "ఒకసారి ఒక పని ఎంచుకోండి. పెద్ద బటన్లు, తెలుగు లేదా English."),
  mode: p("Who is this for?", "ఇది ఎవరి కోసం?"),
  ready: p("Open", "తెరవండి"),
  coming: p("Coming soon", "త్వరలో"),
  plannedNote: p("Buttons marked “Coming soon” do not save or send anything yet.", "“త్వరలో” అని ఉన్న బటన్లు ఇంకా ఏదీ సేవ్ చేయవు, పంపవు."),
  signIn: p("Sign in to use these buttons.", "ఈ బటన్లు వాడాలంటే లాగిన్ అవ్వండి."),
};
