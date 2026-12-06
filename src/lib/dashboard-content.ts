// Role dashboard preview shells. Fixed text only — no data is read or written.
// "working" may only be used once a feature is verified end-to-end with secure role access.
import { QR_JOIN_ENABLED } from "./launch-flags";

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
    en: "What each role gets. Features marked Working open the real screen; the rest are planned.",
    te: "ప్రతి పాత్రకు ఏమి ఉందో. పనిచేస్తోంది అని ఉన్నవి నిజమైన స్క్రీన్ తెరుస్తాయి; మిగతావి ప్రణాళికలో ఉన్నాయి.",
  },
  previewBanner: {
    en: "This page shows no data itself. Working features open their own screen; most need sign-in, and you see only your own shop's or your own data.",
    te: "ఈ పేజీ స్వయంగా ఏ డేటా చూపించదు. పనిచేసే ఫీచర్లు వాటి స్క్రీన్ తెరుస్తాయి; చాలావాటికి సైన్ ఇన్ అవసరం, మీ షాప్ లేదా మీ సొంత డేటా మాత్రమే కనిపిస్తుంది.",
  },
  open: { en: "Open preview", te: "ప్రివ్యూ తెరవండి" },
  openFeature: { en: "Open", te: "తెరవండి" },
  back: { en: "All dashboards", te: "అన్ని డ్యాష్‌బోర్డులు" },
  others: { en: "Other dashboards", te: "ఇతర డ్యాష్‌బోర్డులు" },
} satisfies Record<string, T>;

/** Screens a dashboard feature may link to. Only features marked "working" link anywhere. */
export type DashRoute = "/shop-stock" | "/stock-records" | "/orders" | "/shortages" | "/stock-moves" | "/stock-import" | "/doctors" | "/learn" | "/my-health" | "/directory";
const w = "working" as const;

export const featureStatusLabel: Record<FeatureStatus, T> = {
  working: { en: "Working", te: "పనిచేస్తోంది" },
  coming_soon: { en: "Coming soon", te: "త్వరలో వస్తోంది" },
  not_connected: { en: "Not connected", te: "కనెక్ట్ కాలేదు" },
};

export const dashboards: Record<DashId, { name: T; summary: T; features: (ReturnType<typeof f> & { to?: DashRoute })[] }> = {
  "retail-chemist": {
    name: { en: "Retail Chemist", te: "రిటైల్ కెమిస్ట్" },
    summary: { en: "Run your medical shop from one screen.", te: "మీ మెడికల్ షాప్‌ను ఒకే స్క్రీన్ నుండి నడపండి." },
    features: [
      { ...f("Product photos", "ఉత్పత్తి ఫోటోలు", "Capture front/back photos, review on-device label suggestions, then record stock.", "ముందు/వెనుక ఫోటోలు తీసి, పరికరంలో వచ్చిన లేబుల్ సూచనలు తనిఖీ చేసి, స్టాక్ నమోదు చేయండి.", "working"), to: "/shop-stock" as const },
      { ...f("Stock records & expiry", "స్టాక్ రికార్డులు & గడువు", "Find recorded stock, review expiry dates and complete weekly bin counts.", "నమోదైన స్టాక్ వెతికి, గడువు తేదీలు తనిఖీ చేసి, వారపు బిన్ లెక్కలు పూర్తి చేయండి.", "working"), to: "/stock-records" as const },
      { ...f("Shortage list", "కొరత జాబితా", "Note what to reorder and send it to your distributor as one order.", "ఏమి మళ్ళీ ఆర్డర్ చేయాలో నమోదు చేసి, మీ డిస్ట్రిబ్యూటర్‌కు ఒకే ఆర్డర్‌గా పంపండి.", w), to: "/shortages" as const },
      { ...f("Sales", "అమ్మకాలు", "Enter daily sales and purchases; see history and closing stock.", "రోజువారీ అమ్మకాలు, కొనుగోళ్లు నమోదు చేయండి; చరిత్ర, ముగింపు స్టాక్ చూడండి.", w), to: "/stock-moves" as const },
      { ...f("Distributor orders", "డిస్ట్రిబ్యూటర్ ఆర్డర్లు", "Order from stockists inside the app.", "యాప్‌లోనే స్టాకిస్టుల నుండి ఆర్డర్ చేయండి.", "working"), to: "/orders" as const },
      { ...f("Ledger", "లెడ్జర్", "Track what you owe each distributor.", "ప్రతి డిస్ట్రిబ్యూటర్‌కు ఎంత బాకీ ఉందో ట్రాక్ చేయండి.", "working"), to: "/orders" as const },
    ],
  },
  distributor: {
    name: { en: "Distributor / Stockist", te: "డిస్ట్రిబ్యూటర్ / స్టాకిస్ట్" },
    summary: { en: "Share stock, confirm orders and bill chemists.", te: "స్టాక్ పంచుకోండి, ఆర్డర్లు నిర్ధారించండి, కెమిస్టులకు బిల్ చేయండి." },
    features: [
      { ...f("Excel stock upload", "Excel స్టాక్ అప్‌లోడ్", "Upload a CSV/Excel stock file; linked chemists can look it up.", "CSV/Excel స్టాక్ ఫైల్ అప్‌లోడ్ చేయండి; లింక్ అయిన కెమిస్టులు వెతకవచ్చు.", w), to: "/stock-import" as const },
      { ...f("Confirm orders / short supply", "ఆర్డర్ నిర్ధారణ / తక్కువ సరఫరా", "Accept orders and mark short items.", "ఆర్డర్లు అంగీకరించి తక్కువ ఉన్న వస్తువులను గుర్తించండి.", "working"), to: "/orders" as const },
      f("GST bills", "GST బిల్లులు", "Make bills from confirmed orders.", "నిర్ధారించిన ఆర్డర్ల నుండి బిల్లులు చేయండి.", cs),
      { ...f("Party ledger", "పార్టీ లెడ్జర్", "Upload bills, record payments and see every chemist's balance.", "బిల్లులు అప్‌లోడ్ చేసి, చెల్లింపులు నమోదు చేసి, ప్రతి కెమిస్ట్ బాకీ చూడండి.", w), to: "/orders" as const },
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
      { ...f("Professional profile", "వృత్తిపరమైన ప్రొఫైల్", "Show specialty, clinic town and timings. Shows Not verified.", "విభాగం, క్లినిక్ ఊరు, సమయాలు చూపించండి. ధృవీకరించలేదు అని చూపిస్తుంది.", w), to: "/doctors" as const },
      { ...f("Patient education", "రోగుల అవగాహన", "Short Telugu/English videos in the app. Content still pending.", "యాప్‌లో చిన్న తెలుగు/ఇంగ్లీష్ వీడియోలు. కంటెంట్ ఇంకా రావాలి.", w), to: "/learn" as const },
      f("Patient questions", "రోగుల ప్రశ్నలు", "Answer general questions when you choose.", "మీకు వీలైనప్పుడు సాధారణ ప్రశ్నలకు సమాధానం ఇవ్వండి.", cs),
    ],
  },
  patient: {
    name: { en: "Patient", te: "రోగి" },
    summary: { en: "Find medicines and keep your records safe.", te: "మందులు కనుగొనండి, మీ రికార్డులను సురక్షితంగా ఉంచండి." },
    features: [
      f("Medicine search", "మందుల శోధన", "Look up medicines, even misspelt.", "అక్షర దోషాలు ఉన్నా మందులు వెతకండి.", nc),
      QR_JOIN_ENABLED
        ? f("QR-linked pharmacy", "QR లింక్ ఫార్మసీ", "Scan your chemist's QR to connect.", "కనెక్ట్ కావడానికి మీ కెమిస్ట్ QR స్కాన్ చేయండి.", cs)
        : f("Linked pharmacy", "లింక్ అయిన ఫార్మసీ", "Join your chemist with their 8-letter shop code.", "మీ మెడికల్ షాప్ 8 అక్షరాల కోడ్‌తో షాప్‌లో చేరండి.", cs),
      { ...f("Refill reminders", "రీఫిల్ రిమైండర్లు", "Never run out of regular medicines.", "రెగ్యులర్ మందులు ఎప్పుడూ అయిపోకుండా.", w), to: "/my-health" as const },
      { ...f("Prescription Bharose Store", "ప్రిస్క్రిప్షన్ భరోసే స్టోర్", "Keep prescriptions private and handy. Only you can see them.", "ప్రిస్క్రిప్షన్లను ప్రైవేట్‌గా, అందుబాటులో ఉంచండి. మీకు మాత్రమే కనిపిస్తాయి.", w), to: "/my-health" as const },
      { ...f("Hospital directory", "ఆసుపత్రి డైరెక్టరీ", "Find hospitals near you by town and district. Listings are not verified.", "ఊరు, జిల్లా వారీగా సమీప ఆసుపత్రులు కనుగొనండి. జాబితాలు ధృవీకరించలేదు.", w), to: "/directory" as const },
    ],
  },
  "hospital-admin": {
    name: { en: "Hospital Administration", te: "ఆసుపత్రి పరిపాలన" },
    summary: { en: "Tell patients what your hospital offers.", te: "మీ ఆసుపత్రి ఏమి అందిస్తుందో రోగులకు తెలియజేయండి." },
    features: [
      { ...f("Services", "సేవలు", "Describe your services and lab pickup in your hospital profile.", "మీ ఆసుపత్రి ప్రొఫైల్‌లో మీ సేవలు, ల్యాబ్ సేకరణ వివరించండి.", w), to: "/doctors" as const },
      { ...f("Specialties", "ప్రత్యేక విభాగాలు", "List departments in your hospital profile.", "మీ ఆసుపత్రి ప్రొఫైల్‌లో విభాగాలను జాబితా చేయండి.", w), to: "/doctors" as const },
      { ...f("Emergency", "అత్యవసరం", "Mark 24×7 emergency and your phone in your hospital profile.", "మీ ఆసుపత్రి ప్రొఫైల్‌లో 24×7 అత్యవసరం, ఫోన్ గుర్తించండి.", w), to: "/doctors" as const },
      { ...f("Insurance", "బీమా", "Fill the insurance desk details in your hospital profile.", "మీ ఆసుపత్రి ప్రొఫైల్‌లో బీమా డెస్క్ వివరాలు నింపండి.", w), to: "/doctors" as const },
    ],
  },
};

export function isDashId(v: string): v is DashId {
  return (DASH_IDS as readonly string[]).includes(v);
}
