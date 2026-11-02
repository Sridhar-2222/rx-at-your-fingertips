// Reviewed against the owner's GitHub audit and open PRs on 2 November 2026; items shipped in PR #69 updated 3 November 2026.
// This is a release snapshot, not a live GitHub feed. Update it when work ships.
const p = (en: string, te: string) => ({ en, te });
export const pendingUi = {
  title: p("Pending on this page", "ఈ పేజీలో ఇంకా చేయాల్సినవి"),
  checked: p("Checked: 3 November 2026", "తనిఖీ: 3 నవంబర్ 2026"),
  source: p("GitHub description", "GitHub వివరణ"),
  more: p("Show all pending items", "చేయాల్సినవన్నీ చూడండి"),
  none: p(
    "The GitHub audit lists no specific unfinished feature for this page. Pilot testing is still ongoing.",
    "ఈ పేజీకి ప్రత్యేకంగా అసంపూర్ణ ఫీచర్‌ను GitHub నివేదికలో పేర్కొనలేదు. పైలట్ పరీక్షలు ఇంకా జరుగుతున్నాయి.",
  ),
  build: p("Still to build", "ఇంకా తయారు చేయాలి"),
  setup: p("Needs setup", "ఏర్పాటు చేయాలి"),
  test: p("Needs testing", "పరీక్షించాలి"),
};
export const pendingItems = {
  vitalNative: {status: "setup", text: p("Vital Check: package and test the native Health Connect / HealthKit bridge on real phones.", "ఆరోగ్య తనిఖీ: Health Connect / HealthKit అనుసంధానాన్ని నిజమైన ఫోన్లలో ఏర్పాటు చేసి పరీక్షించాలి.")},
  vitalDelivery: {status: "setup", text: p("Vital Check: configure and test the secure n8n/Google Sheets daily workflow and approved WhatsApp utility template.", "ఆరోగ్య తనిఖీ: సురక్షిత n8n/Google Sheets రోజువారీ ప్రవాహం, ఆమోదించిన WhatsApp సందేశాన్ని ఏర్పాటు చేసి పరీక్షించాలి.")},
  vitalCamera: {status: "test", text: p("Vital Check camera pulse is experimental and unvalidated; confirm quality on supported phones before relying on estimates.", "ఆరోగ్య తనిఖీ కెమెరా నాడి అంచనా ప్రయోగాత్మకం; అనుకూల ఫోన్లలో నాణ్యతను పరీక్షించాలి.")},
  orderFile: {
    status: "test",
    text: p(
      "Attaching the original order photo or PDF is built (3 Nov). Test it with a chemist and its distributor.",
      "అసలు ఆర్డర్ ఫోటో లేదా PDF జోడించడం తయారైంది (3 నవంబర్). కెమిస్ట్, డిస్ట్రిబ్యూటర్‌తో పరీక్షించాలి.",
    ),
  },
  tradeTest: {
    status: "test",
    text: p(
      "Test order → short-supply reply → invoice → receipt and matching balances on both accounts.",
      "ఆర్డర్ → తక్కువ సరఫరా సమాధానం → ఇన్వాయిస్ → స్వీకరణ, రెండు ఖాతాల్లో సరిపోయే బాకీలను పరీక్షించడం.",
    ),
  },
  desktop: {
    status: "test",
    text: p(
      "Check order and invoice downloads on a phone and computer using the same account.",
      "ఒకే ఖాతాతో ఫోన్, కంప్యూటర్‌లో ఆర్డర్, ఇన్వాయిస్ డౌన్‌లోడ్‌లను పరీక్షించడం.",
    ),
  },
  phone: {
    status: "test",
    text: p(
      "Check photos, PDF, Word and Excel documents from Android gallery, Downloads and saved WhatsApp files.",
      "ఆండ్రాయిడ్ గ్యాలరీ, డౌన్‌లోడ్స్, సేవ్ చేసిన WhatsApp ఫైళ్ళ నుంచి ఫోటోలు, PDF, Word, Excel పత్రాలను పరీక్షించడం.",
    ),
  },
  reader: {
    status: "setup",
    text: p(
      "Finish photo-reader setup and check reading with real medicine packs and invoices.",
      "ఫోటో రీడర్ ఏర్పాటు పూర్తి చేసి నిజమైన మందుల ప్యాక్‌లు, ఇన్వాయిస్‌లతో చదవడాన్ని పరీక్షించడం.",
    ),
  },
  recovery: {
    status: "test",
    text: p(
      "Photo-review corrections now stay after refresh (in the app since PR #69). Test on a real phone.",
      "రీఫ్రెష్ చేసినా ఫోటో సమీక్ష సవరణలు ఇప్పుడు ఉంటాయి (PR #69 ద్వారా యాప్‌లో ఉంది). నిజమైన ఫోన్‌లో పరీక్షించాలి.",
    ),
  },
  captureNext: {
    status: "test",
    text: p(
      "Next now works after an incomplete or failed upload and keeps unsaved work visible (in the app since PR #69). Test on a real phone.",
      "అసంపూర్ణ లేదా విఫలమైన అప్‌లోడ్ తర్వాత కూడా తరువాతి పేజీకి వెళ్లవచ్చు, సేవ్ కాని వివరాలు కనిపిస్తాయి (PR #69 ద్వారా యాప్‌లో ఉంది). నిజమైన ఫోన్‌లో పరీక్షించాలి.",
    ),
  },
  salesReader: {
    status: "build",
    text: p(
      "Read handwritten sales bills automatically. Sales details currently need a person to enter and confirm them.",
      "చేతిరాత అమ్మకాల బిల్లులను ఆటోమేటిక్‌గా చదవడం. ప్రస్తుతం వివరాలను వ్యక్తి నమోదు చేసి నిర్ధారించాలి.",
    ),
  },
  stockTest: {
    status: "test",
    text: p(
      "Test purchase, sale and shelf quantities together, then save, refresh and reopen the records.",
      "కొనుగోలు, అమ్మకం, షెల్ఫ్ పరిమాణాలను కలిపి పరీక్షించి సేవ్, రీఫ్రెష్, రికార్డులను మళ్ళీ తెరవడం.",
    ),
  },
  dateReports: {
    status: "test",
    text: p(
      "Product and date-range reports are in the app. Check that totals match your real records.",
      "ఉత్పత్తి, తేదీల పరిధి నివేదికలు యాప్‌లో ఉన్నాయి. మొత్తం లెక్కలు నిజమైన రికార్డులతో సరిపోతున్నాయో పరీక్షించాలి.",
    ),
  },
  patientFiles: {
    status: "build",
    text: p(
      "Bring the prepared business patient-file vault into the app and add optional business notes.",
      "సిద్ధమైన వ్యాపార రోగుల ఫైల్ వాల్ట్‌ను యాప్‌లో చేర్చి ఐచ్ఛిక వ్యాపార గమనికలను జోడించడం.",
    ),
  },
  vaultTest: {
    status: "test",
    text: p(
      "Test saving, reopening and downloading private documents, including on another device.",
      "మరో పరికరంలో కూడా ప్రైవేట్ పత్రాలను సేవ్ చేయడం, మళ్ళీ తెరవడం, డౌన్‌లోడ్ చేయడాన్ని పరీక్షించడం.",
    ),
  },
  shareRecipient: {
    status: "test",
    text: p(
      "Sharing a patient file now needs an explicitly chosen recipient (in the app since PR #69). Test with two real accounts.",
      "రోగి ఫైల్ పంచుకునేందుకు ఇప్పుడు గ్రహీతను స్పష్టంగా ఎంచుకోవాలి (PR #69 ద్వారా యాప్‌లో ఉంది). రెండు నిజమైన ఖాతాలతో పరీక్షించాలి.",
    ),
  },
  allVaultButtons: {
    status: "test",
    text: p(
      "Every role home now has a personal-vault button (in the app since PR #69). Check it on each role.",
      "ప్రతి పాత్ర హోమ్‌లో ఇప్పుడు వ్యక్తిగత వాల్ట్ బటన్ ఉంది (PR #69 ద్వారా యాప్‌లో ఉంది). ప్రతి పాత్రలో పరీక్షించాలి.",
    ),
  },
  searchAi: {
    status: "build",
    text: p(
      "Answer hospital-specific questions through AI. Current voice and typed web search opens Google.",
      "ఆసుపత్రికి సంబంధించిన ప్రశ్నలకు AI ద్వారా సమాధానాలు ఇవ్వడం. ప్రస్తుతం వాయిస్, టైప్ చేసిన వెబ్ శోధన Googleను తెరుస్తుంది.",
    ),
  },
  searchAccess: {
    status: "test",
    text: p(
      "Medicine-search and video shortcuts are now on role and demo pages (in the app since PR #69). Test on Android.",
      "మందుల శోధన, వీడియో షార్ట్‌కట్‌లు ఇప్పుడు పాత్ర, డెమో పేజీల్లో ఉన్నాయి (PR #69 ద్వారా యాప్‌లో ఉంది). ఆండ్రాయిడ్‌లో పరీక్షించాలి.",
    ),
  },
  prescription: {
    status: "build",
    text: p(
      "Enable and test prescription handwriting reading; automatic prescription reading is currently off.",
      "ప్రిస్క్రిప్షన్ చేతిరాత చదవడాన్ని ప్రారంభించి పరీక్షించడం; ప్రస్తుతం ఆటోమేటిక్ చదవడం ఆఫ్‌లో ఉంది.",
    ),
  },
  location: {
    status: "build",
    text: p(
      "Add delivery requests and delivery status. Current location sharing sends one location pin, not continuous live tracking.",
      "డెలివరీ అభ్యర్థనలు, డెలివరీ స్థితిని జోడించడం. ప్రస్తుతం ఒక స్థానం పిన్ మాత్రమే పంచుతుంది; నిరంతర ప్రత్యక్ష ట్రాకింగ్ లేదు.",
    ),
  },
  locationTest: {
    status: "test",
    text: p(
      "Test patient-confirmed location and voice-message sharing on a real phone.",
      "నిజమైన ఫోన్‌లో రోగి నిర్ధారించిన స్థానం, వాయిస్ సందేశం పంచుకోవడాన్ని పరీక్షించడం.",
    ),
  },
  reminders: {
    status: "build",
    text: p(
      "Complete opt-in monthly refill reminders and delivery follow-up.",
      "అంగీకారంతో నెలవారీ మందుల రీఫిల్ రిమైండర్లు, డెలివరీ తదుపరి సమాచారాన్ని పూర్తి చేయడం.",
    ),
  },
  departments: {
    status: "build",
    text: p(
      "Build separate lab, pharmacy, OP, IP, radiology and admin workspaces with controlled sharing.",
      "నియంత్రిత పంచుకోవడంతో ల్యాబ్, ఫార్మసీ, OP, IP, రేడియాలజీ, అడ్మిన్ విభాగాలను తయారు చేయడం.",
    ),
  },
  hospitalReports: {
    status: "build",
    text: p(
      "Build hospital financial and operational reports from department records.",
      "విభాగాల రికార్డుల నుంచి ఆసుపత్రి ఆర్థిక, కార్యకలాపాల నివేదికలను తయారు చేయడం.",
    ),
  },
  doctorWorkflow: {
    status: "build",
    text: p(
      "Complete doctor–patient linking, consultation records, vault and reminders.",
      "డాక్టర్–రోగి అనుసంధానం, కన్సల్టేషన్ రికార్డులు, వాల్ట్, రిమైండర్లను పూర్తి చేయడం.",
    ),
  },
  videoTest: {
    status: "test",
    text: p(
      "Check video access and playback for each role on Android.",
      "ఆండ్రాయిడ్‌లో ప్రతి పాత్రకు వీడియో అందుబాటు, ప్లేబ్యాక్‌ను పరీక్షించడం.",
    ),
  },
  otp: {
    status: "build",
    text: p(
      "Add customer onboarding with OTP for every business category.",
      "ప్రతి వ్యాపార వర్గంలో OTPతో కస్టమర్లను చేర్చే సదుపాయం జోడించడం.",
    ),
  },
  contact: {
    status: "build",
    text: p(
      "Complete the customer reminder and communication page; linking must not reveal the private vault.",
      "కస్టమర్ రిమైండర్, సమాచార పేజీని పూర్తి చేయడం; లింక్ అయినంత మాత్రాన ప్రైవేట్ వాల్ట్ కనిపించకూడదు.",
    ),
  },
  hospitalInfo: {
    status: "build",
    text: p(
      "Complete hospital-specific doctor, department, insurance, emergency and ambulance information pages and voice answers.",
      "ఆసుపత్రి వారీగా డాక్టర్లు, విభాగాలు, బీమా, అత్యవసర, అంబులెన్స్ సమాచార పేజీలు, వాయిస్ సమాధానాలను పూర్తి చేయడం.",
    ),
  },
  feedback: {
    status: "test",
    text: p(
      "Patient questions, owner replies and rated feedback are built for doctor and hospital profiles (3 Nov). Test with two accounts.",
      "డాక్టర్, ఆసుపత్రి ప్రొఫైల్‌లకు రోగి ప్రశ్నలు, యజమాని సమాధానాలు, రేటింగ్ అభిప్రాయం తయారయ్యాయి (3 నవంబర్). రెండు ఖాతాలతో పరీక్షించాలి.",
    ),
  },
  importTest: {
    status: "test",
    text: p(
      "Test distributor file mapping, repeat uploads and the stock shown to each linked chemist.",
      "డిస్ట్రిబ్యూటర్ ఫైల్ మ్యాపింగ్, మళ్ళీ అప్‌లోడ్‌లు, లింక్ అయిన ప్రతి కెమిస్ట్‌కు కనిపించే స్టాక్‌ను పరీక్షించడం.",
    ),
  },
  receiptBatch: {
    status: "test",
    text: p(
      "Receiving stock no longer silently picks an existing batch when names match; you choose it. Test one real receipt.",
      "పేరు సరిపోయినా అందుకున్న స్టాక్ పాత బ్యాచ్‌ను ఆటోమేటిక్‌గా ఎంచుకోదు; మీరే ఎంచుకోవాలి. ఒక నిజమైన స్వీకరణతో పరీక్షించాలి.",
    ),
  },
} satisfies Record<
  string,
  { status: "build" | "setup" | "test"; text: { en: string; te: string }; pr?: number }
>;

