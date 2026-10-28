// Role dashboard preview shells. Fixed text only — no data is read or written.
// "working" may only be used once a feature is verified end-to-end with secure role access.
type T = { en: string; te: string };
export type FeatureStatus = "working" | "coming_soon" | "not_connected";

export const DASH_IDS = ["retail-chemist", "distributor", "hospital-chemist", "doctor", "patient", "hospital-admin"] as const;
export type DashId = (typeof DASH_IDS)[number];

const cs: FeatureStatus = "coming_soon";
const nc: FeatureStatus = "not_connected";
const f = (en: string, te: string, ben: string, bte: string, status: FeatureStatus) => ({ title: { en, te }, benefit: { en: ben, te: bte }, status });

export const dashUi = {
  navDash: { en: "Dashboards", te: "డ్యాష్‌బోర్డులు" },
  title: { en: "Role dashboards", te: "పాత్ర డ్యాష్‌బోర్డులు" },
  intro: {
    en: "Preview of what each role will see after sign-in. These are layouts only — no real stock, patient or money data.",
    te: "సైన్ ఇన్ తర్వాత ప్రతి పాత్ర ఏమి చూస్తుందో ప్రివ్యూ. ఇవి కేవలం రూపకల్పనలు — నిజమైన స్టాక్, రోగి లేదా డబ్బు డేటా లేదు.",
  },
  previewBanner: {
    en: "Preview only — nothing here is live. Sign-in and secure access are not set up yet.",
    te: "ప్రివ్యూ మాత్రమే — ఇక్కడ ఏదీ ప్రత్యక్షంగా లేదు. సైన్ ఇన్ మరియు సురక్షిత యాక్సెస్ ఇంకా ఏర్పాటు కాలేదు.",
  },
  open: { en: "Open preview", te: "ప్రివ్యూ తెరవండి" },
  back: { en: "All dashboards", te: "అన్ని డ్యాష్‌బోర్డులు" },
  others: { en: "Other dashboards", te: "ఇతర డ్యాష్‌బోర్డులు" },
} satisfies Record<string, T>;

export const featureStatusLabel: Record<FeatureStatus, T> = {
  working: { en: "Working", te: "పనిచేస్తోంది" },
  coming_soon: { en: "Coming soon", te: "త్వరలో వస్తోంది" },
  not_connected: { en: "Not connected", te: "కనెక్ట్ కాలేదు" },
};

export const dashboards: Record<DashId, { name: T; summary: T; features: (ReturnType<typeof f> & { to?: "/shop-stock" | "/orders" })[] }> = {
  "retail-chemist": {
    name: { en: "Retail Chemist", te: "రిటైల్ కెమిస్ట్" },
    summary: { en: "Run your medical shop from one screen.", te: "మీ మెడికల్ షాప్‌ను ఒకే స్క్రీన్ నుండి నడపండి." },
    features: [
      { ...f("Shop stock", "షాప్ స్టాక్", "Enter and find stock: name, batch, expiry, MRP, qty, bin. Sign-in needed.", "స్టాక్ నమోదు చేసి వెతకండి: పేరు, బ్యాచ్, గడువు, MRP, పరిమాణం, బిన్. సైన్ ఇన్ అవసరం.", "working"), to: "/shop-stock" as const },
      { ...f("Expiry & weekly check", "గడువు & వారపు తనిఖీ", "30/60/90-day expiry list and weekly bin counts in Shop stock.", "షాప్ స్టాక్‌లో 30/60/90 రోజుల గడువు జాబితా, వారపు బిన్ లెక్కలు.", "working"), to: "/shop-stock" as const },
      f("Shortage list", "కొరత జాబితా", "Note what to reorder in seconds.", "ఏమి మళ్ళీ ఆర్డర్ చేయాలో క్షణాల్లో నమోదు చేయండి.", cs),
      f("Sales", "అమ్మకాలు", "See daily sales at a glance.", "రోజువారీ అమ్మకాలను ఒక చూపులో చూడండి.", cs),
      { ...f("Distributor orders", "డిస్ట్రిబ్యూటర్ ఆర్డర్లు", "Order from stockists inside the app.", "యాప్‌లోనే స్టాకిస్టుల నుండి ఆర్డర్ చేయండి.", "working"), to: "/orders" as const },
      { ...f("Ledger", "లెడ్జర్", "Track what you owe each distributor.", "ప్రతి డిస్ట్రిబ్యూటర్‌కు ఎంత బాకీ ఉందో ట్రాక్ చేయండి.", "working"), to: "/orders" as const },
    ],
  },
  distributor: {
    name: { en: "Distributor / Stockist", te: "డిస్ట్రిబ్యూటర్ / స్టాకిస్ట్" },
    summary: { en: "Share stock, confirm orders and bill chemists.", te: "స్టాక్ పంచుకోండి, ఆర్డర్లు నిర్ధారించండి, కెమిస్టులకు బిల్ చేయండి." },
    features: [
      f("Excel stock upload", "Excel స్టాక్ అప్‌లోడ్", "Publish your stock file to chemists.", "మీ స్టాక్ ఫైల్‌ను కెమిస్టులకు చూపించండి.", nc),
      { ...f("Confirm orders / short supply", "ఆర్డర్ నిర్ధారణ / తక్కువ సరఫరా", "Accept orders and mark short items.", "ఆర్డర్లు అంగీకరించి తక్కువ ఉన్న వస్తువులను గుర్తించండి.", "working"), to: "/orders" as const },
      f("GST bills", "GST బిల్లులు", "Make bills from confirmed orders.", "నిర్ధారించిన ఆర్డర్ల నుండి బిల్లులు చేయండి.", cs),
      f("Party ledger", "పార్టీ లెడ్జర్", "See every chemist's balance.", "ప్రతి కెమిస్ట్ బాకీ చూడండి.", cs),
    ],
  },
  "hospital-chemist": {
    name: { en: "Hospital Chemist", te: "ఆసుపత్రి కెమిస్ట్" },
    summary: { en: "Manage the hospital pharmacy and ward supply.", te: "ఆసుపత్రి ఫార్మసీ మరియు వార్డు సరఫరాను నిర్వహించండి." },
    features: [
      f("Hospital stock", "ఆసుపత్రి స్టాక్", "One view of pharmacy stock.", "ఫార్మసీ స్టాక్‌ను ఒకే చోట చూడండి.", nc),
      f("Ward requisitions", "వార్డు అభ్యర్థనలు", "Receive medicine requests from wards.", "వార్డుల నుండి మందుల అభ్యర్థనలు స్వీకరించండి.", cs),
      f("Internal issues", "అంతర్గత జారీలు", "Record what goes to each ward.", "ప్రతి వార్డుకు ఏమి వెళ్ళిందో నమోదు చేయండి.", cs),
      f("Expiry", "గడువు", "Avoid expired stock reaching patients.", "గడువు ముగిసిన స్టాక్ రోగులకు చేరకుండా చూడండి.", cs),
      f("Purchasing", "కొనుగోళ్లు", "Raise purchase orders to distributors.", "డిస్ట్రిబ్యూటర్లకు కొనుగోలు ఆర్డర్లు పంపండి.", cs),
    ],
  },
  doctor: {
    name: { en: "Doctor", te: "డాక్టర్" },
    summary: { en: "Your profile and patient education in one place.", te: "మీ ప్రొఫైల్ మరియు రోగుల అవగాహన ఒకే చోట." },
    features: [
      f("Professional profile", "వృత్తిపరమైన ప్రొఫైల్", "Show qualifications and clinic timings.", "అర్హతలు మరియు క్లినిక్ సమయాలు చూపించండి.", cs),
      f("Patient education", "రోగుల అవగాహన", "Share simple notes in Telugu and English.", "తెలుగు మరియు ఇంగ్లీష్‌లో సులభమైన గమనికలు పంచుకోండి.", cs),
      f("Patient questions", "రోగుల ప్రశ్నలు", "Answer general questions when you choose.", "మీకు వీలైనప్పుడు సాధారణ ప్రశ్నలకు సమాధానం ఇవ్వండి.", cs),
    ],
  },
  patient: {
    name: { en: "Patient", te: "రోగి" },
    summary: { en: "Find medicines and keep your records safe.", te: "మందులు కనుగొనండి, మీ రికార్డులను సురక్షితంగా ఉంచండి." },
    features: [
      f("Medicine search", "మందుల శోధన", "Look up medicines, even misspelt.", "అక్షర దోషాలు ఉన్నా మందులు వెతకండి.", nc),
      f("QR-linked pharmacy", "QR లింక్ ఫార్మసీ", "Scan your chemist's QR to connect.", "కనెక్ట్ కావడానికి మీ కెమిస్ట్ QR స్కాన్ చేయండి.", cs),
      f("Refill reminders", "రీఫిల్ రిమైండర్లు", "Never run out of regular medicines.", "రెగ్యులర్ మందులు ఎప్పుడూ అయిపోకుండా.", cs),
      f("Prescription vault", "ప్రిస్క్రిప్షన్ వాల్ట్", "Keep prescriptions private and handy.", "ప్రిస్క్రిప్షన్లను ప్రైవేట్‌గా, అందుబాటులో ఉంచండి.", cs),
      f("Hospital emergency directory", "ఆసుపత్రి అత్యవసర డైరెక్టరీ", "Find emergency hospitals nearby.", "సమీప అత్యవసర ఆసుపత్రులను కనుగొనండి.", nc),
    ],
  },
  "hospital-admin": {
    name: { en: "Hospital Administration", te: "ఆసుపత్రి పరిపాలన" },
    summary: { en: "Tell patients what your hospital offers.", te: "మీ ఆసుపత్రి ఏమి అందిస్తుందో రోగులకు తెలియజేయండి." },
    features: [
      f("Services", "సేవలు", "List the services you provide.", "మీరు అందించే సేవలను జాబితా చేయండి.", cs),
      f("Specialties", "ప్రత్యేక విభాగాలు", "Show departments and specialists.", "విభాగాలు మరియు నిపుణులను చూపించండి.", cs),
      f("Emergency", "అత్యవసరం", "Share emergency availability clearly.", "అత్యవసర లభ్యతను స్పష్టంగా తెలియజేయండి.", cs),
      f("Insurance", "బీమా", "Show accepted insurance and schemes.", "అంగీకరించే బీమా, పథకాలను చూపించండి.", cs),
    ],
  },
};

export function isDashId(v: string): v is DashId {
  return (DASH_IDS as readonly string[]).includes(v);
}
