// Reviewed against the owner's GitHub audit and open PRs on 2 November 2026.
// This is a release snapshot, not a live GitHub feed. Update it when work ships.
const p = (en: string, te: string) => ({ en, te });
export const pendingUi = {
  title: p("Pending on this page", "ఈ పేజీలో ఇంకా చేయాల్సినవి"),
  checked: p("Checked: 2 November 2026", "తనిఖీ: 2 నవంబర్ 2026"),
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
  vitalScan: {status: "test", text: p("Vital Check device-display scan: test with real thermometer, pulse oximeter, BP monitor and glucose meter photos on real phones; OCR can misread a display, so patients always confirm.", "ఆరోగ్య తనిఖీ పరికర తెర స్కాన్: నిజమైన ఫోన్లలో థర్మామీటర్, పల్స్ ఆక్సిమీటర్, రక్తపోటు యంత్రం, గ్లూకోజ్ మీటర్ ఫోటోలతో పరీక్షించాలి. తెర సంఖ్యలను తప్పుగా చదవవచ్చు కాబట్టి రోగి ఎప్పుడూ నిర్ధారించాలి.")},
  orderFile: {
    status: "build",
    text: p(
      "Send the original handwritten order photo or PDF to the distributor.",
      "అసలు చేతిరాత ఆర్డర్ ఫోటో లేదా PDFను డిస్ట్రిబ్యూటర్‌కు పంపడం.",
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
    status: "build",
    pr: 60,
    text: p(
      "Keep photo-review corrections after refresh; the prepared fix is not yet in the app.",
      "పేజీ రీఫ్రెష్ చేసినా ఫోటో సమీక్ష సవరణలు ఉండేలా చేయడం; సిద్ధమైన పరిష్కారం ఇంకా యాప్‌లో లేదు.",
    ),
  },
  captureNext: {
    status: "build",
    pr: 54,
    text: p(
      "Allow Next after an incomplete or failed upload, while keeping unsaved work visible.",
      "అసంపూర్ణ లేదా విఫలమైన అప్‌లోడ్ తర్వాత సేవ్ కాని వివరాలను చూపిస్తూ తరువాతి పేజీకి వెళ్లే అవకాశం.",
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
    status: "build",
    pr: 56,
    text: p(
      "Finish the prepared product and date-range reports and verify complete totals.",
      "సిద్ధమైన ఉత్పత్తి, తేదీల పరిధి నివేదికలను పూర్తి చేసి మొత్తం లెక్కలను పరీక్షించడం.",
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
    status: "build",
    pr: 63,
    text: p(
      "Finish the prepared explicit-recipient selection for sharing a patient file.",
      "రోగి ఫైల్ పంచుకునే ముందు గ్రహీతను స్పష్టంగా ఎంచుకునే సిద్ధమైన మార్పును పూర్తి చేయడం.",
    ),
  },
  allVaultButtons: {
    status: "build",
    pr: 64,
    text: p(
      "Add the prepared personal-vault button to every role home.",
      "ప్రతి పాత్ర హోమ్‌లో సిద్ధమైన వ్యక్తిగత వాల్ట్ బటన్‌ను జోడించడం.",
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
    status: "build",
    pr: 61,
    text: p(
      "Add the prepared visible medicine-search and video shortcuts to role and demo pages.",
      "పాత్ర, డెమో పేజీల్లో సిద్ధమైన మందుల శోధన, వీడియో షార్ట్‌కట్‌లను జోడించడం.",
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
    status: "build",
    text: p(
      "Add patient inquiries, hospital replies and structured feedback.",
      "రోగుల విచారణలు, ఆసుపత్రి సమాధానాలు, నిర్దిష్ట ఫీడ్‌బ్యాక్‌ను జోడించడం.",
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
    status: "build",
    pr: 62,
    text: p(
      "Apply the prepared receipt fix so a matching medicine name does not silently select an existing batch.",
      "అందుకున్న స్టాక్‌లో మందు పేరు సరిపోతే పాత బ్యాచ్‌ను ఆటోమేటిక్‌గా ఎంచుకోకుండా సిద్ధమైన పరిష్కారాన్ని అమలు చేయడం.",
    ),
  },
} satisfies Record<
  string,
  { status: "build" | "setup" | "test"; text: { en: string; te: string }; pr?: number }
>;

