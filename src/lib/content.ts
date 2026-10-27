export type Lang = "en" | "te";
export type RoleId = "chemist" | "distributor" | "patient" | "hospital" | "doctor";
type T = { en: string; te: string };

export const ROLE_IDS: RoleId[] = ["chemist", "distributor", "patient", "hospital", "doctor"];

export const ui = {
  tagline: {
    en: "Medicines, stock and care — at your fingertips.",
    te: "మందులు, స్టాక్ మరియు సంరక్షణ — మీ వేలికొనలపై.",
  },
  heroBody: {
    en: "One simple app for chemists, distributors, patients, hospitals and doctors across India. We are building it step by step.",
    te: "భారతదేశంలోని కెమిస్టులు, డిస్ట్రిబ్యూటర్లు, రోగులు, ఆసుపత్రులు మరియు డాక్టర్ల కోసం ఒకే సులభమైన యాప్. మేము దీన్ని దశలవారీగా నిర్మిస్తున్నాము.",
  },
  cta: { en: "Explore features by role", te: "మీ పాత్ర ప్రకారం ఫీచర్లు చూడండి" },
  chooseRole: { en: "Who are you?", te: "మీరు ఎవరు?" },
  chooseRoleBody: {
    en: "Pick your role to see what Rx Fingertip is planning for you.",
    te: "Rx Fingertip మీ కోసం ఏమి సిద్ధం చేస్తోందో చూడటానికి మీ పాత్రను ఎంచుకోండి.",
  },
  viewFeatures: { en: "View features", te: "ఫీచర్లు చూడండి" },
  comingSoon: { en: "Coming soon", te: "త్వరలో వస్తోంది" },
  stageNote: {
    en: "Early preview: these are planned features. Nothing on this page takes orders, payments or medical data yet.",
    te: "ప్రారంభ ప్రివ్యూ: ఇవి ప్రణాళికలో ఉన్న ఫీచర్లు. ఈ పేజీ ఇంకా ఆర్డర్లు, చెల్లింపులు లేదా వైద్య సమాచారం తీసుకోదు.",
  },
  backHome: { en: "Back to home", te: "హోమ్‌కు తిరిగి వెళ్ళండి" },
  otherRoles: { en: "Other roles", te: "ఇతర పాత్రలు" },
  plannedFeatures: { en: "Planned features", te: "ప్రణాళికలో ఉన్న ఫీచర్లు" },
  navAbout: { en: "About", te: "మా గురించి" },
  navContact: { en: "Contact", te: "సంప్రదించండి" },
  navPrivacy: { en: "Privacy", te: "గోప్యత" },
  navTerms: { en: "Terms", te: "నిబంధనలు" },
  whyTitle: { en: "Why Rx Fingertip", te: "ఎందుకు Rx Fingertip" },
  why1: { en: "Built for Indian pharmacies and stockists", te: "భారతీయ ఫార్మసీలు మరియు స్టాకిస్టుల కోసం రూపొందించబడింది" },
  why2: { en: "Works on any phone, in Telugu and English", te: "ఏ ఫోన్‌లోనైనా, తెలుగు మరియు ఇంగ్లీష్‌లో పనిచేస్తుంది" },
  why3: { en: "Orders stay inside the app; WhatsApp only for sharing", te: "ఆర్డర్లు యాప్‌లోనే; WhatsApp కేవలం షేర్ చేయడానికి మాత్రమే" },
  footer: { en: "Rx Fingertip — early preview.", te: "Rx Fingertip — ప్రారంభ ప్రివ్యూ." },
  langLabel: { en: "తెలుగు", te: "English" },
  langAria: { en: "Switch to Telugu", te: "Switch to English" },
} satisfies Record<string, T>;

export const roles: Record<RoleId, { name: T; summary: T; features: { title: T; desc: T }[] }> = {
  chemist: {
    name: { en: "Chemist", te: "కెమిస్ట్" },
    summary: {
      en: "Find medicines fast, order from distributors and keep your shelf in control.",
      te: "మందులను వేగంగా కనుగొనండి, డిస్ట్రిబ్యూటర్ల నుండి ఆర్డర్ చేయండి, మీ స్టాక్‌ను నియంత్రణలో ఉంచండి.",
    },
    features: [
      { title: { en: "Shortage photo", te: "కొరత ఫోటో" }, desc: { en: "Snap a photo of your shortage list or prescription and turn it into an order.", te: "మీ కొరత జాబితా లేదా ప్రిస్క్రిప్షన్ ఫోటో తీసి దాన్ని ఆర్డర్‌గా మార్చండి." } },
      { title: { en: "Order from distributors", te: "డిస్ట్రిబ్యూటర్ల నుండి ఆర్డర్" }, desc: { en: "Search by brand, composition or company and see who has it in stock.", te: "బ్రాండ్, కంపోజిషన్ లేదా కంపెనీ ద్వారా వెతికి ఎవరి వద్ద స్టాక్ ఉందో చూడండి." } },
      { title: { en: "Shop stock", te: "షాప్ స్టాక్" }, desc: { en: "Keep a simple record of what is on your shelves.", te: "మీ షెల్ఫ్‌లలో ఏముందో సులభంగా నమోదు చేసుకోండి." } },
      { title: { en: "Expiry alerts", te: "గడువు హెచ్చరికలు" }, desc: { en: "Get reminded before stock expires so you can return or sell it in time.", te: "స్టాక్ గడువు ముగిసేలోపు గుర్తు చేస్తుంది, సమయానికి రిటర్న్ లేదా అమ్మకం చేయవచ్చు." } },
    ],
  },
  distributor: {
    name: { en: "Distributor", te: "డిస్ట్రిబ్యూటర్" },
    summary: {
      en: "Receive chemist orders, share your stock and keep party accounts clear.",
      te: "కెమిస్టుల ఆర్డర్లు స్వీకరించండి, మీ స్టాక్ పంచుకోండి, పార్టీ ఖాతాలు స్పష్టంగా ఉంచండి.",
    },
    features: [
      { title: { en: "Stock upload", te: "స్టాక్ అప్‌లోడ్" }, desc: { en: "Upload your stock file so chemists can see what you have.", te: "మీ స్టాక్ ఫైల్ అప్‌లోడ్ చేయండి, కెమిస్టులు మీ వద్ద ఏముందో చూడగలరు." } },
      { title: { en: "Incoming orders", te: "వచ్చే ఆర్డర్లు" }, desc: { en: "See orders from chemists in one list, accept and bill them.", te: "కెమిస్టుల ఆర్డర్లను ఒకే జాబితాలో చూసి, అంగీకరించి బిల్ చేయండి." } },
      { title: { en: "Party ledger", te: "పార్టీ లెడ్జర్" }, desc: { en: "Track bills, payments and balances for each chemist.", te: "ప్రతి కెమిస్ట్ కోసం బిల్లులు, చెల్లింపులు మరియు బాకీలను ట్రాక్ చేయండి." } },
    ],
  },
  patient: {
    name: { en: "Patient", te: "రోగి" },
    summary: {
      en: "Find your medicines, remember refills and keep health records in one place.",
      te: "మీ మందులు కనుగొనండి, రీఫిల్స్ గుర్తుంచుకోండి, ఆరోగ్య రికార్డులను ఒకే చోట ఉంచండి.",
    },
    features: [
      { title: { en: "Medicine search", te: "మందుల శోధన" }, desc: { en: "Look up a medicine and its composition, even with spelling mistakes.", te: "అక్షర దోషాలు ఉన్నా, మందు మరియు దాని కంపోజిషన్‌ను వెతకండి." } },
      { title: { en: "Refill reminders", te: "రీఫిల్ రిమైండర్లు" }, desc: { en: "Get a reminder before your regular medicines run out.", te: "మీ రెగ్యులర్ మందులు అయిపోయే ముందు రిమైండర్ పొందండి." } },
      { title: { en: "Health vault", te: "హెల్త్ వాల్ట్" }, desc: { en: "Keep prescriptions and reports safely on your phone.", te: "ప్రిస్క్రిప్షన్లు మరియు రిపోర్టులను మీ ఫోన్‌లో సురక్షితంగా ఉంచండి." } },
      { title: { en: "Hospital contacts", te: "ఆసుపత్రి సంప్రదింపులు" }, desc: { en: "Find nearby hospitals and their contact details.", te: "సమీప ఆసుపత్రులు మరియు వాటి సంప్రదింపు వివరాలను కనుగొనండి." } },
    ],
  },
  hospital: {
    name: { en: "Hospital", te: "ఆసుపత్రి" },
    summary: {
      en: "Show patients your specialties, emergency services and accepted insurance.",
      te: "మీ ప్రత్యేక విభాగాలు, అత్యవసర సేవలు మరియు అంగీకరించే బీమాను రోగులకు చూపించండి.",
    },
    features: [
      { title: { en: "Specialties", te: "ప్రత్యేక విభాగాలు" }, desc: { en: "List your departments and specialist doctors.", te: "మీ విభాగాలు మరియు స్పెషలిస్ట్ డాక్టర్లను జాబితా చేయండి." } },
      { title: { en: "Emergency info", te: "అత్యవసర సమాచారం" }, desc: { en: "Show emergency availability and how to reach you quickly.", te: "అత్యవసర సేవల లభ్యత మరియు మిమ్మల్ని త్వరగా ఎలా సంప్రదించాలో చూపించండి." } },
      { title: { en: "Insurance", te: "బీమా" }, desc: { en: "Tell patients which insurance and schemes you accept.", te: "మీరు ఏ బీమాలు మరియు పథకాలను అంగీకరిస్తారో రోగులకు తెలియజేయండి." } },
    ],
  },
  doctor: {
    name: { en: "Doctor", te: "డాక్టర్" },
    summary: {
      en: "Share your profile and simple health education with your patients.",
      te: "మీ ప్రొఫైల్ మరియు సులభమైన ఆరోగ్య అవగాహనను మీ రోగులతో పంచుకోండి.",
    },
    features: [
      { title: { en: "Doctor profile", te: "డాక్టర్ ప్రొఫైల్" }, desc: { en: "Your qualifications, clinic timings and where patients can find you.", te: "మీ అర్హతలు, క్లినిక్ సమయాలు మరియు రోగులు మిమ్మల్ని ఎక్కడ కలవవచ్చు." } },
      { title: { en: "Patient education", te: "రోగుల అవగాహన" }, desc: { en: "Share easy-to-read notes on conditions and medicines in Telugu and English.", te: "వ్యాధులు మరియు మందులపై సులభమైన గమనికలను తెలుగు మరియు ఇంగ్లీష్‌లో పంచుకోండి." } },
    ],
  },
};

export function isRoleId(v: string): v is RoleId {
  return (ROLE_IDS as string[]).includes(v);
}
