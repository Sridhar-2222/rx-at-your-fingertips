export type Lang = "en" | "te";
export type RoleId = "chemist" | "distributor" | "patient" | "hospital" | "doctor";
type T = { en: string; te: string };
export type AppRoute = "/shop-stock" | "/stock-records" | "/purchase-invoice" | "/sales-bill" | "/orders" | "/shortages" | "/stock-import" | "/my-health" | "/directory" | "/learn" | "/stock-moves" | "/doctors" | "/rx-reading";
export const PUBLIC_ROUTES: AppRoute[] = ["/directory", "/learn", "/doctors"];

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
    en: "Pick your role to open working tools or see what is planned.",
    te: "పనిచేసే సాధనాలు తెరవడానికి లేదా ప్రణాళికలు చూడటానికి మీ పాత్రను ఎంచుకోండి.",
  },
  openFeature: { en: "Open", te: "తెరవండి" },
  signInNeeded: { en: "Sign-in needed — your shop's private data", te: "సైన్ ఇన్ అవసరం — మీ షాప్ ప్రైవేట్ డేటా" },
  workingNow: { en: "Working now", te: "ఇప్పుడు పనిచేస్తోంది" },
  roleFeatures: { en: "Features", te: "ఫీచర్లు" },
  noDirectory: { en: "No public directory exists yet for this role. These items are planned and not working yet.", te: "ఈ పాత్రకు ఇంకా పబ్లిక్ డైరెక్టరీ లేదు. ఇవి ప్రణాళికలో ఉన్నాయి, ఇంకా పనిచేయవు." },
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
  moreLinks: { en: "Other app links", te: "ఇతర యాప్ లింకులు" },
  langLabel: { en: "తెలుగు", te: "English" },
  langAria: { en: "Switch to Telugu", te: "Switch to English" },
} satisfies Record<string, T>;

export const roleBenefit: Record<RoleId, T> = {
  patient: { en: "Request medicines from my chemist", te: "నా మెడికల్ షాప్‌కు మందులు అడగండి" },
  chemist: { en: "Keep patients supplied and spot expiry", te: "రోగులకు మందులు అందించి, గడువు దగ్గరవి గుర్తించండి" },
  distributor: { en: "Fill shop orders and send bills", te: "షాప్ ఆర్డర్లు సరఫరా చేసి బిల్లులు పంపండి" },
  doctor: { en: "Help patients find my clinic", te: "రోగులు నా క్లినిక్‌ను కనుగొనండి" },
  hospital: { en: "Help patients find our services", te: "రోగులు మా సేవలను కనుగొనండి" },
};

export const roles: Record<RoleId, { name: T; summary: T; features: { title: T; desc: T; to?: AppRoute }[] }> = {
  chemist: {
    name: { en: "Chemist (Any shop)", te: "కెమిస్ట్ (ఏ షాపైనా)" },
    summary: {
      en: "Keep your shelf in control, order from distributors and track what you owe.",
      te: "మీ స్టాక్‌ను నియంత్రణలో ఉంచండి, డిస్ట్రిబ్యూటర్ల నుండి ఆర్డర్ చేయండి, బాకీ ట్రాక్ చేయండి.",
    },
    features: [
      { to: "/shop-stock", title: { en: "Product photos", te: "ఉత్పత్తి ఫోటోలు" }, desc: { en: "Capture front and back label photos, read suggestions on this device, then review product details before recording stock.", te: "ముందు, వెనుక లేబుల్ ఫోటోలు తీసి, ఈ పరికరంలో వచ్చిన సూచనలు చదివి, స్టాక్ నమోదు ముందు వివరాలు తనిఖీ చేయండి." } },
      { to: "/purchase-invoice", title: { en: "Purchase invoice", te: "కొనుగోలు ఇన్వాయిస్" }, desc: { en: "Capture a printed supplier invoice, review the extracted details and save it separately from stock.", te: "ప్రింటెడ్ సరఫరాదారు ఇన్వాయిస్ ఫోటో తీసి, చదివిన వివరాలు తనిఖీ చేసి, స్టాక్‌కు వేరుగా సేవ్ చేయండి." } },
      { to: "/sales-bill", title: { en: "Handwritten sales bill", te: "చేతిరాత అమ్మకాల బిల్లు" }, desc: { en: "Save the bill photo and enter its details manually; handwritten OCR is not used.", te: "బిల్లు ఫోటో సేవ్ చేసి వివరాలు చేతితో నమోదు చేయండి; చేతిరాత OCR ఉపయోగించబడదు." } },
      { to: "/stock-records", title: { en: "Stock records & expiry", te: "స్టాక్ రికార్డులు & గడువు" }, desc: { en: "Find recorded stock, expiry dates and weekly bin counts.", te: "నమోదైన స్టాక్, గడువు తేదీలు మరియు వారపు బిన్ లెక్కలు చూడండి." } },
      { to: "/orders", title: { en: "Distributor orders", te: "డిస్ట్రిబ్యూటర్ ఆర్డర్లు" }, desc: { en: "Link a distributor by shop code, send orders and see their status.", te: "షాప్ కోడ్‌తో డిస్ట్రిబ్యూటర్‌ను లింక్ చేసి, ఆర్డర్లు పంపి, స్థితి చూడండి." } },
      { to: "/orders", title: { en: "Bills & ledger", te: "బిల్లులు & లెడ్జర్" }, desc: { en: "Open bills sent for your orders and see payments and balance.", te: "మీ ఆర్డర్లకు వచ్చిన బిల్లులు తెరిచి, చెల్లింపులు మరియు బాకీ చూడండి." } },
      { to: "/stock-moves", title: { en: "Purchases, sales & closing stock", te: "కొనుగోళ్లు, అమ్మకాలు & ముగింపు స్టాక్" }, desc: { en: "Enter distributor purchases and daily sales, correct counts, counter calculator, items not sold in 60 days.", te: "డిస్ట్రిబ్యూటర్ కొనుగోళ్లు, రోజువారీ అమ్మకాలు, లెక్క సవరణ, కౌంటర్ లెక్కింపు, 60 రోజులు అమ్ముడుపోని వస్తువులు." } },
      { to: "/shortages", title: { en: "Shortage list & distributor lookup", te: "కొరత జాబితా & డిస్ట్రిబ్యూటర్ స్టాక్ శోధన" }, desc: { en: "Note shortages, search linked distributors' stock, send open items as one order.", te: "కొరతలు నమోదు చేసి, లింక్ అయిన డిస్ట్రిబ్యూటర్ల స్టాక్ వెతికి, ఓపెన్ వస్తువులను ఒకే ఆర్డర్‌గా పంపండి." } },
      { to: "/learn", title: { en: "Training videos", te: "శిక్షణ వీడియోలు" }, desc: { en: "Watch short how-to clips in the app. Clips are added by registered shops; content still pending.", te: "యాప్‌లోనే చిన్న వీడియోలు చూడండి. నమోదైన షాపులు జోడిస్తాయి; కంటెంట్ ఇంకా రావాలి." } },
      { to: "/rx-reading", title: { en: "Prescription reading", te: "ప్రిస్క్రిప్షన్ చదవడం" }, desc: { en: "Store a prescription privately and type it line by line; the pharmacist confirms every line. Automatic reading is off until approved.", te: "ప్రిస్క్రిప్షన్‌ను ప్రైవేట్‌గా ఉంచి వరుసగా టైప్ చేయండి; ప్రతి వరుసను ఫార్మసిస్ట్ నిర్ధారిస్తారు. అనుమతి వచ్చే వరకు ఆటోమేటిక్ చదవడం ఆఫ్." } },
      { title: { en: "On-device photo reading", te: "పరికరంలో ఫోటో చదవడం" }, desc: { en: "Printed product labels and invoices are read locally on this device; staff must check every suggestion. Handwritten sales remain manual-only.", te: "ప్రింటెడ్ ఉత్పత్తి లేబుల్స్, ఇన్వాయిసులు ఈ పరికరంలోనే చదవబడతాయి; ప్రతి సూచనను సిబ్బంది తనిఖీ చేయాలి. చేతిరాత అమ్మకాలు చేతితోనే." }, to: "/shop-stock" },
    ],
  },
  distributor: {
    name: { en: "Distributor (Wholesaler)", te: "డిస్ట్రిబ్యూటర్ (హోల్‌సేల్)" },
    summary: {
      en: "Receive chemist orders, send bills and keep party accounts clear.",
      te: "కెమిస్టుల ఆర్డర్లు స్వీకరించండి, బిల్లులు పంపండి, పార్టీ ఖాతాలు స్పష్టంగా ఉంచండి.",
    },
    features: [
      { to: "/orders", title: { en: "Linked chemists", te: "లింక్ అయిన కెమిస్టులు" }, desc: { en: "Share your shop code and accept chemists' link requests.", te: "మీ షాప్ కోడ్ పంచుకుని, కెమిస్టుల లింక్ అభ్యర్థనలు అంగీకరించండి." } },
      { to: "/orders", title: { en: "Received orders & short supply", te: "వచ్చిన ఆర్డర్లు & తక్కువ సరఫరా" }, desc: { en: "Confirm quantities or mark items short for each order.", te: "ప్రతి ఆర్డర్‌కు పరిమాణం నిర్ధారించండి లేదా తక్కువ అని గుర్తించండి." } },
      { to: "/orders", title: { en: "Bills & party ledger", te: "బిల్లులు & పార్టీ లెడ్జర్" }, desc: { en: "Attach bill files to orders and record payments per chemist.", te: "ఆర్డర్లకు బిల్ ఫైల్ జోడించి, ప్రతి కెమిస్ట్ చెల్లింపులు నమోదు చేయండి." } },
      { to: "/learn", title: { en: "Training videos", te: "శిక్షణ వీడియోలు" }, desc: { en: "Watch short how-to clips in the app. Clips are added by registered shops; content still pending.", te: "యాప్‌లోనే చిన్న వీడియోలు చూడండి. నమోదైన షాపులు జోడిస్తాయి; కంటెంట్ ఇంకా రావాలి." } },
      { to: "/stock-import", title: { en: "Stock file import", te: "స్టాక్ ఫైల్ దిగుమతి" }, desc: { en: "CSV/Excel import with column matching, checks and duplicate merging. Template included.", te: "కాలమ్ సరిపోలిక, తనిఖీలు, నకిలీల కలయికతో CSV/Excel దిగుమతి. టెంప్లేట్ ఉంది." } },
    ],
  },
  patient: {
    name: { en: "Patient (Customer)", te: "రోగి (కస్టమర్)" },
    summary: {
      en: "Find your medicines, remember refills and keep health records in one place.",
      te: "మీ మందులు కనుగొనండి, రీఫిల్స్ గుర్తుంచుకోండి, ఆరోగ్య రికార్డులను ఒకే చోట ఉంచండి.",
    },
    features: [
      { title: { en: "Medicine search", te: "మందుల శోధన" }, desc: { en: "Planned: needs a verified medicine catalogue first (none loaded yet).", te: "ప్రణాళికలో: ముందుగా ధృవీకరించిన మందుల జాబితా కావాలి (ఇంకా లోడ్ కాలేదు)." } },
      { to: "/my-health", title: { en: "Refill reminders", te: "రీఫిల్ రిమైండర్లు" }, desc: { en: "Get a reminder before your regular medicines run out.", te: "మీ రెగ్యులర్ మందులు అయిపోయే ముందు రిమైండర్ పొందండి." } },
      { to: "/my-health", title: { en: "Health vault", te: "హెల్త్ వాల్ట్" }, desc: { en: "Keep prescriptions and reports safely on your phone.", te: "ప్రిస్క్రిప్షన్లు మరియు రిపోర్టులను మీ ఫోన్‌లో సురక్షితంగా ఉంచండి." } },
      { to: "/learn", title: { en: "Training videos", te: "శిక్షణ వీడియోలు" }, desc: { en: "Watch short how-to clips in the app. Clips are added by registered shops; content still pending.", te: "యాప్‌లోనే చిన్న వీడియోలు చూడండి. నమోదైన షాపులు జోడిస్తాయి; కంటెంట్ ఇంకా రావాలి." } },
      { to: "/doctors", title: { en: "Find doctors", te: "డాక్టర్లను వెతకండి" }, desc: { en: "Search doctor and hospital profiles by specialty and town.", te: "విభాగం, ఊరు ద్వారా డాక్టర్/ఆసుపత్రి ప్రొఫైల్స్ వెతకండి." } },
      { to: "/directory", title: { en: "Hospital contacts", te: "ఆసుపత్రి సంప్రదింపులు" }, desc: { en: "Find nearby hospitals and their contact details.", te: "సమీప ఆసుపత్రులు మరియు వాటి సంప్రదింపు వివరాలను కనుగొనండి." } },
    ],
  },
  hospital: {
    name: { en: "Hospital", te: "ఆసుపత్రి" },
    summary: {
      en: "Show patients your specialties, emergency services and accepted insurance.",
      te: "మీ ప్రత్యేక విభాగాలు, అత్యవసర సేవలు మరియు అంగీకరించే బీమాను రోగులకు చూపించండి.",
    },
    features: [
      { to: "/doctors", title: { en: "Hospital profile (self-managed)", te: "ఆసుపత్రి ప్రొఫైల్ (స్వయంగా)" }, desc: { en: "Publish your specialties, 24×7 emergency, insurance desk, lab pickup and phone. Shows Not verified.", te: "విభాగాలు, 24×7 అత్యవసర, బీమా డెస్క్, ల్యాబ్ సేకరణ, ఫోన్ ప్రచురించండి. ధృవీకరించలేదు అని చూపిస్తుంది." } },
      { to: "/directory", title: { en: "Hospital directory", te: "ఆసుపత్రి డైరెక్టరీ" }, desc: { en: "Search 470+ listed hospitals by town, district, type; specialty, insurance and phone where listed. Not yet verified.", te: "ఊరు, జిల్లా, రకం ద్వారా 470+ ఆసుపత్రులు వెతకండి; ఉన్నచోట విభాగం, బీమా, ఫోన్. ఇంకా ధృవీకరించలేదు." } },
      { to: "/doctors", title: { en: "Specialties", te: "ప్రత్యేక విభాగాలు" }, desc: { en: "List your departments in the Specialty field of your hospital profile.", te: "మీ ఆసుపత్రి ప్రొఫైల్‌లోని విభాగం భాగంలో మీ విభాగాలను జాబితా చేయండి." } },
      { to: "/doctors", title: { en: "Emergency info", te: "అత్యవసర సమాచారం" }, desc: { en: "Tick 24×7 emergency and add your phone in your hospital profile.", te: "మీ ఆసుపత్రి ప్రొఫైల్‌లో 24×7 అత్యవసరం టిక్ చేసి, ఫోన్ చేర్చండి." } },
      { to: "/doctors", title: { en: "Insurance", te: "బీమా" }, desc: { en: "Fill the Insurance desk field in your hospital profile.", te: "మీ ఆసుపత్రి ప్రొఫైల్‌లో బీమా డెస్క్ భాగం నింపండి." } },
    ],
  },
  doctor: {
    name: { en: "Doctor", te: "డాక్టర్" },
    summary: {
      en: "Share your profile and simple health education with your patients.",
      te: "మీ ప్రొఫైల్ మరియు సులభమైన ఆరోగ్య అవగాహనను మీ రోగులతో పంచుకోండి.",
    },
    features: [
      { to: "/doctors", title: { en: "Doctor profile & directory", te: "డాక్టర్ ప్రొఫైల్ & డైరెక్టరీ" }, desc: { en: "Create your own profile with specialty, clinic town and timings; search other doctors. Shows Not verified.", te: "విభాగం, క్లినిక్ ఊరు, సమయాలతో మీ ప్రొఫైల్ సృష్టించండి; ఇతర డాక్టర్లను వెతకండి. ధృవీకరించలేదు అని చూపిస్తుంది." } },
      { to: "/learn", title: { en: "Education videos", te: "అవగాహన వీడియోలు" }, desc: { en: "Watch short how-to clips in the app. Clips are added by registered shops; content still pending.", te: "యాప్‌లోనే చిన్న వీడియోలు చూడండి. నమోదైన షాపులు జోడిస్తాయి; కంటెంట్ ఇంకా రావాలి." } },
      { title: { en: "Patient education", te: "రోగుల అవగాహన" }, desc: { en: "Share easy-to-read notes on conditions and medicines in Telugu and English.", te: "వ్యాధులు మరియు మందులపై సులభమైన గమనికలను తెలుగు మరియు ఇంగ్లీష్‌లో పంచుకోండి." } },
    ],
  },
};

export function isRoleId(v: string): v is RoleId {
  return (ROLE_IDS as string[]).includes(v);
}
