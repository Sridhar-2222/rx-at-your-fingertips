// Pharmacy Stock (4SAI / Sai Stock migration) — Phase 1, information only.
// Nothing here reads or writes any database. Every status is a fixed, honest label.
type T = { en: string; te: string };

export type StockStatus = "not_connected" | "not_built" | "planned" | "running_elsewhere";

export const STOCK_SHOPS = ["shop33", "mega"] as const;
export type ShopId = (typeof STOCK_SHOPS)[number];

export const stockUi = {
  navStock: { en: "Pharmacy Stock", te: "ఫార్మసీ స్టాక్" },
  title: { en: "Pharmacy Stock", te: "ఫార్మసీ స్టాక్" },
  intro: {
    en: "Shop 33 and Mega stock records are moving from AppSheet to Rx Fingertip in careful stages. AppSheet keeps working until every check passes.",
    te: "షాప్ 33 మరియు మెగా స్టాక్ రికార్డులు AppSheet నుండి Rx Fingertip కి జాగ్రత్తగా దశలవారీగా మారుతున్నాయి. అన్ని తనిఖీలు పూర్తయ్యే వరకు AppSheet పని చేస్తూనే ఉంటుంది.",
  },
  phaseBanner: {
    en: "Stage 1 preview — no stock data is shown or saved here yet.",
    te: "దశ 1 ప్రివ్యూ — ఇక్కడ ఇంకా ఏ స్టాక్ డేటా చూపబడదు లేదా సేవ్ చేయబడదు.",
  },
  shopsTitle: { en: "Shops", te: "షాపులు" },
  featuresTitle: { en: "Stock features", te: "స్టాక్ ఫీచర్లు" },
  statusLink: { en: "Integration status", te: "అనుసంధాన స్థితి" },
  checklistLink: { en: "Migration checklist", te: "మైగ్రేషన్ చెక్‌లిస్ట్" },
  statusTitle: { en: "Integration status", te: "అనుసంధాన స్థితి" },
  statusIntro: {
    en: "Fixed status of each connection. Nothing on this page contacts a database.",
    te: "ప్రతి కనెక్షన్ యొక్క స్థిర స్థితి. ఈ పేజీ ఏ డేటాబేస్‌ను సంప్రదించదు.",
  },
  checklistTitle: { en: "Staged migration checklist", te: "దశలవారీ మైగ్రేషన్ చెక్‌లిస్ట్" },
  checklistIntro: {
    en: "Each stage needs the owner's sign-off before the next starts. This is not a cutover.",
    te: "ప్రతి దశకు తదుపరి దశ ప్రారంభించే ముందు యజమాని ఆమోదం అవసరం. ఇది పూర్తి మార్పు కాదు.",
  },
  done: { en: "Done", te: "పూర్తైంది" },
  open: { en: "Not started", te: "ప్రారంభించలేదు" },
  backStock: { en: "Back to Pharmacy Stock", te: "ఫార్మసీ స్టాక్‌కు తిరిగి" },
  rollback: {
    en: "Rollback: staff simply keep using AppSheet. Nothing is deleted anywhere.",
    te: "వెనక్కి వెళ్ళడం: సిబ్బంది AppSheet నే వాడుతూ ఉంటారు. ఎక్కడా ఏదీ తొలగించబడదు.",
  },
} satisfies Record<string, T>;

export const statusLabel: Record<StockStatus, T> = {
  not_connected: { en: "Not connected yet", te: "ఇంకా కనెక్ట్ కాలేదు" },
  not_built: { en: "Not built", te: "ఇంకా నిర్మించలేదు" },
  planned: { en: "Coming soon", te: "త్వరలో వస్తోంది" },
  running_elsewhere: { en: "Still running in AppSheet", te: "ఇంకా AppSheet లో నడుస్తోంది" },
};

export const shops: Record<ShopId, { name: T; desc: T; status: StockStatus }> = {
  shop33: {
    name: { en: "Shop 33", te: "షాప్ 33" },
    desc: { en: "Stock entries are still kept in AppSheet.", te: "స్టాక్ ఎంట్రీలు ఇంకా AppSheet లోనే ఉన్నాయి." },
    status: "running_elsewhere",
  },
  mega: {
    name: { en: "Mega", te: "మెగా" },
    desc: { en: "Stock entries are still kept in AppSheet.", te: "స్టాక్ ఎంట్రీలు ఇంకా AppSheet లోనే ఉన్నాయి." },
    status: "running_elsewhere",
  },
};

export const stockFeatures: { title: T; desc: T; status: StockStatus }[] = [
  { title: { en: "Stock list", te: "స్టాక్ జాబితా" }, desc: { en: "Newest entries first, per shop.", te: "ప్రతి షాప్‌కు, కొత్త ఎంట్రీలు ముందుగా." }, status: "planned" },
  { title: { en: "Add stock (two photos)", te: "స్టాక్ జోడించండి (రెండు ఫోటోలు)" }, desc: { en: "Front and back photo, bin, quantity.", te: "ముందు మరియు వెనుక ఫోటో, బిన్, పరిమాణం." }, status: "planned" },
  { title: { en: "Needs checking", te: "తనిఖీ అవసరం" }, desc: { en: "Entries missing shop, bin, batch, expiry, MRP or back photo.", te: "షాప్, బిన్, బ్యాచ్, గడువు, MRP లేదా వెనుక ఫోటో లేని ఎంట్రీలు." }, status: "planned" },
  { title: { en: "Expiry report", te: "గడువు నివేదిక" }, desc: { en: "Expired, 0–3, 3–6, 6–12 months and later.", te: "గడువు ముగిసినవి, 0–3, 3–6, 6–12 నెలలు మరియు ఆ తరువాత." }, status: "planned" },
  { title: { en: "Photo reader (OCR)", te: "ఫోటో రీడర్ (OCR)" }, desc: { en: "Reading labels from photos is not built. No automatic results are shown.", te: "ఫోటోల నుండి లేబుల్స్ చదవడం ఇంకా నిర్మించలేదు. ఆటోమేటిక్ ఫలితాలు చూపబడవు." }, status: "not_built" },
  { title: { en: "Ask Fingertip (AI)", te: "Ask Fingertip (AI)" }, desc: { en: "The assistant is not built.", te: "అసిస్టెంట్ ఇంకా నిర్మించలేదు." }, status: "not_built" },
];

export const integrations: { name: T; detail: T; status: StockStatus }[] = [
  { name: { en: "Sai Stock database (source)", te: "సాయి స్టాక్ డేటాబేస్ (మూలం)" }, detail: { en: "Separate project. Not linked to this app; no data is read.", te: "వేరే ప్రాజెక్ట్. ఈ యాప్‌కు లింక్ కాలేదు; డేటా చదవబడదు." }, status: "not_connected" },
  { name: { en: "Google Sheet 4SAI-SHOP33", te: "గూగుల్ షీట్ 4SAI-SHOP33" }, detail: { en: "Not linked. Needed later for record matching.", te: "లింక్ కాలేదు. రికార్డుల సరిపోలిక కోసం తరువాత అవసరం." }, status: "not_connected" },
  { name: { en: "Stock photos", te: "స్టాక్ ఫోటోలు" }, detail: { en: "Untouched in their current place. Private copy comes later.", te: "ప్రస్తుత స్థలంలోనే ఉన్నాయి. ప్రైవేట్ కాపీ తరువాత." }, status: "not_connected" },
  { name: { en: "Photo reader (OCR)", te: "ఫోటో రీడర్ (OCR)" }, detail: { en: "Not built.", te: "ఇంకా నిర్మించలేదు." }, status: "not_built" },
  { name: { en: "Ask Fingertip (AI)", te: "Ask Fingertip (AI)" }, detail: { en: "Not built.", te: "ఇంకా నిర్మించలేదు." }, status: "not_built" },
  { name: { en: "AppSheet", te: "AppSheet" }, detail: { en: "Still the live tool for staff. Not paused.", te: "సిబ్బందికి ఇంకా ఇదే ప్రధాన సాధనం. ఆపబడలేదు." }, status: "running_elsewhere" },
];

export const checklist: { title: T; done: boolean }[] = [
  { title: { en: "Stage 1: Pharmacy Stock section and status screen (this page)", te: "దశ 1: ఫార్మసీ స్టాక్ విభాగం మరియు స్థితి స్క్రీన్ (ఈ పేజీ)" }, done: true },
  { title: { en: "Stage 2: Owner-held backup of Sheet, database and photos", te: "దశ 2: షీట్, డేటాబేస్ మరియు ఫోటోల స్వతంత్ర బ్యాకప్" }, done: false },
  { title: { en: "Stage 3: Approve new stock tables (all 29 columns, shop-only access)", te: "దశ 3: కొత్త స్టాక్ టేబుల్స్ ఆమోదం (29 కాలమ్‌లు, షాప్‌కే యాక్సెస్)" }, done: false },
  { title: { en: "Stage 4: Dry-run comparison with the Google Sheet", te: "దశ 4: గూగుల్ షీట్‌తో ట్రయల్ పోలిక" }, done: false },
  { title: { en: "Stage 5: Copy records and photos to private storage, check every count", te: "దశ 5: రికార్డులు, ఫోటోలను ప్రైవేట్ స్టోరేజ్‌కు కాపీ చేసి, ప్రతి లెక్క తనిఖీ" }, done: false },
  { title: { en: "Stage 6: Shop 33 / Mega separation test and staff pilot", te: "దశ 6: షాప్ 33 / మెగా వేరుపాటు పరీక్ష మరియు సిబ్బంది పైలట్" }, done: false },
  { title: { en: "Stage 7: Owner approval, then pause AppSheet (never delete)", te: "దశ 7: యజమాని ఆమోదం, తరువాత AppSheet ఆపడం (తొలగించకుండా)" }, done: false },
];
