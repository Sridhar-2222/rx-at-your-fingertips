// Reviewed against the owner's GitHub audit and open PRs on 2 November 2026.
// This is a release snapshot, not a live GitHub feed. Update it when work ships.
const p = (en: string, te: string) => ({ en, te });
export const pendingUi = {
  title: p("Pending on this page", "ఈ పేజీలో ఇంకా చేయాల్సినవి"),
  checked: p("Checked: 3 November 2026", "తనిఖీ: 3 నవంబర్ 2026"),
  intro: p("Tap an item to see what is needed and who can do it.", "ఏం కావాలో, ఎవరు చేయగలరో చూడటానికి అంశాన్ని నొక్కండి."),
  how: p("How to get this done", "ఇది పూర్తి చేయాలంటే"),
  source: p("GitHub description", "GitHub వివరణ"),
  more: p("Show all pending items", "చేయాల్సినవన్నీ చూడండి"),
  none: p(
    "No specific unfinished feature is listed for this page. Pilot testing is still ongoing.",
    "ఈ పేజీలో ప్రత్యేకంగా అసంపూర్ణ ఫీచర్ ఏదీ జాబితాలో లేదు. పైలట్ పరీక్షలు ఇంకా జరుగుతున్నాయి.",
  ),
  build: p("Still to build", "ఇంకా తయారు చేయాలి"),
  setup: p("Needs setup", "ఏర్పాటు చేయాలి"),
  test: p("Needs testing", "పరీక్షించాలి"),
};
export const pendingItems = {
  specialWhatsapp: { status: "setup", text: p("Weekly special-drug WhatsApp reminders need n8n access, server secrets and a Meta-approved template. No messages are sent automatically.", "ప్రత్యేక వర్గ మందుల వారపు WhatsApp గుర్తుచేతలకు n8n యాక్సెస్, server secrets, Meta ఆమోదించిన template కావాలి. ఆటోమేటిక్‌గా సందేశాలు పంపబడవు.") },
  specialTest: { status: "test", text: p("Test purchase reconciliation and invoice attachments with a chemist; check each schedule's record-keeping rules.", "కెమిస్ట్‌తో కొనుగోలు సరిపోలిక, ఇన్వాయిస్ పత్రాలను పరీక్షించండి; ప్రతి షెడ్యూల్ రికార్డు నియమాలను సరిచూడండి.") },
  pilotRequests: { status: "setup", text: p("The owner must read access requests and issue pilot codes. Code delivery by phone/WhatsApp is manual for now.", "యజమాని ప్రవేశ అభ్యర్థనలు చదివి పైలట్ కోడ్‌లు ఇవ్వాలి. ప్రస్తుతం ఫోన్/WhatsApp ద్వారా కోడ్‌లు చేతితో పంపాలి.") },
  pilotCodes: { status: "setup", text: p("Pilot sign-in uses short numeric codes that can be guessed. Replace them with real sign-in before any launch beyond the first 50 pilot users.", "పైలట్ ప్రవేశానికి చిన్న సంఖ్యల కోడ్‌లు వాడుతున్నాం; వాటిని ఊహించవచ్చు. మొదటి 50 మంది పైలట్ వినియోగదారుల దశ దాటి విడుదల చేసే ముందు నిజమైన సైన్ ఇన్‌తో మార్చాలి.") },
  sleepTest: { status: "test", text: p("Sleep diary: test one real overnight on an Android phone.", "నిద్ర డైరీ: Android ఫోన్‌లో ఒక రాత్రంతా నిజంగా వాడి పరీక్షించండి.") },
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
  tenantSetup: {
    status: "setup",
    text: p(
      "Departments, pausing staff access and your own web address are built but switched off until the owner approves the database update.",
      "విభాగాలు, సిబ్బంది ప్రవేశం నిలిపివేయడం, మీ స్వంత వెబ్ చిరునామా తయారయ్యాయి; యజమాని డేటాబేస్ అప్‌డేట్‌కు అనుమతి ఇచ్చే వరకు ఆఫ్‌లో ఉంటాయి.",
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

export type PendingWho = "claude" | "owner" | "outside";
export const pendingWho = {
  claude: p("Claude, with the connected tools", "Claude, అనుసంధానించిన సాధనాలతో"),
  owner: p("You (owner)", "మీరు (యజమాని)"),
  outside: p("Outside help: developer, tester or provider", "బయటి సహాయం: డెవలపర్, టెస్టర్ లేదా ప్రొవైడర్"),
} satisfies Record<PendingWho, { en: string; te: string }>;
/** Completion guidance only, not assignments or permission to execute future work. */
export const pendingHow = {
  specialWhatsapp: { who: ["owner", "outside"], how: p("You provide n8n access or an exported workflow. Keep credentials only in app server settings, never in chat. An outside provider must obtain a Meta-approved WhatsApp reminder template. Agree consent and recipients before any future connection; this page only opens a list for you to share manually.", "మీరు n8n యాక్సెస్ లేదా export చేసిన workflow ఇవ్వాలి. రహస్య వివరాలు యాప్ server settingsలోనే ఉంచండి, చాట్‌లో కాదు. బయటి ప్రొవైడర్ WhatsApp గుర్తుచేత templateకు Meta ఆమోదం పొందాలి. భవిష్యత్తులో అనుసంధానించే ముందు అంగీకారం, గ్రహీతలను నిర్ణయించాలి; ఈ పేజీ మీరు చేతితో పంచుకునే జాబితాను మాత్రమే తెరుస్తుంది.") },
  specialTest: { who: ["owner", "outside"], how: p("A pilot chemist compares entered purchases, billed quantities and returns against their invoices and sales bills, including two-phone updates and saved invoice downloads. A pharmacist or regulator confirms the record-keeping rules for Schedule H, H1, X and narcotic medicines. The app does not read billing software or certify compliance.", "పైలట్ కెమిస్ట్ నమోదు చేసిన కొనుగోళ్లు, బిల్లు చేసిన పరిమాణాలు, తిరిగి ఇచ్చినవాటిని ఇన్వాయిస్‌లు, అమ్మకాల బిల్లులతో పోల్చాలి. రెండు ఫోన్లలో మార్పులు, సేవ్ చేసిన ఇన్వాయిస్ డౌన్‌లోడ్‌లూ పరీక్షించాలి. Schedule H, H1, X, నార్కోటిక్ మందుల రికార్డు నియమాలను ఫార్మసిస్ట్ లేదా నియంత్రణ అధికారి నిర్ధారించాలి. యాప్ బిల్లింగ్ సాఫ్ట్‌వేర్‌ను చదవదు, నియమాల పాటింపును ధృవీకరించదు.") },
  pilotRequests: { who: ["owner", "claude"], how: p("You (owner) review pilot_access_requests in Supabase and issue a code using the existing pilot-code process. Claude can help review the setup with connected tools when you authorize it. You send the code by phone/WhatsApp manually; requests do not automatically create accounts, join shops or send messages.", "మీరు (యజమాని) Supabaseలో pilot_access_requests చదివి, ఉన్న పైలట్ కోడ్ విధానంతో కోడ్ ఇవ్వాలి. మీరు అనుమతిస్తే Claude అనుసంధానించిన సాధనాలతో ఏర్పాటు సమీక్షలో సహాయం చేయగలదు. కోడ్‌ను ఫోన్/WhatsApp ద్వారా మీరు చేతితో పంపాలి; అభ్యర్థనతో ఆటోమేటిక్‌గా ఖాతాలు తెరవడం, షాప్‌లలో చేర్చడం, సందేశాలు పంపడం జరగదు.") },
  vitalNative: { who: ["outside", "owner"], how: p("An Android developer builds the small native app wrapper using the Health Connect code already in the repository. It needs Android Studio, a signing key and the phone model you will test on. iPhone needs a paid Apple Developer account in your name. Claude can prepare and review the code once the phone model is known.", "రిపోజిటరీలో ఇప్పటికే ఉన్న Health Connect కోడ్‌తో Android డెవలపర్ చిన్న native app wrapper తయారు చేస్తారు. ఇందుకు Android Studio, signing key, పరీక్షించే ఫోన్ మోడల్ కావాలి. iPhone కోసం మీ పేరుతో చెల్లింపు Apple Developer ఖాతా కావాలి. ఫోన్ మోడల్ తెలిసిన తర్వాత Claude కోడ్ సిద్ధం చేసి సమీక్షించగలదు.") },
  vitalDelivery: { who: ["owner", "outside", "claude"], how: p("You share access to your n8n (or an exported workflow) and keep secrets only in the app server settings, never in chat. Meta must approve a WhatsApp utility message template for the report-ready reminder. After that Claude connects and tests the receiver with fake recipients only.", "మీ n8n యాక్సెస్ లేదా export చేసిన workflow ఇవ్వండి. రహస్య కీలు యాప్ server settingsలో మాత్రమే ఉంచండి, చాట్‌లో ఎప్పుడూ పెట్టవద్దు. నివేదిక సిద్ధమైందనే గుర్తుచేతకు WhatsApp utility message templateను Meta ఆమోదించాలి. తర్వాత Claude అనుసంధానించి, పరీక్ష గ్రహీతలతో మాత్రమే receiverను పరీక్షిస్తుంది.") },
  vitalCamera: { who: ["owner", "outside"], how: p("Compare the camera pulse with a trusted pulse oximeter or smartwatch on 5 to 10 different phones. A doctor decides whether this estimate should stay. Claude adjusts the checks if results differ.", "5 నుంచి 10 వేర్వేరు ఫోన్లలో కెమెరా నాడి అంచనాను నమ్మదగిన pulse oximeter లేదా smartwatchతో పోల్చండి. ఈ అంచనాను కొనసాగించాలా అనేది డాక్టర్ నిర్ణయిస్తారు. ఫలితాలు తేడాగా ఉంటే Claude తనిఖీలను సవరిస్తుంది.") },
  vitalScan: { who: ["owner", "outside"], how: p("Pilot staff photograph real thermometer, oximeter, BP monitor and glucose meter screens on real phones in different light. Send the screens that misread to Claude and it tunes the reader. Patients always confirm the number before saving.", "పైలట్ సిబ్బంది నిజమైన ఫోన్లతో వేర్వేరు వెలుతురులో thermometer, oximeter, BP monitor, glucose meter తెరలను ఫోటో తీసి పరీక్షించాలి. తప్పుగా చదివిన తెరల ఫోటోలు Claudeకు పంపితే రీడర్‌ను సవరిస్తుంది. సేవ్ చేసే ముందు రోగులు ఎప్పుడూ సంఖ్యను నిర్ధారించాలి.") },
  sleepTest: { who: ["owner"], how: p("Use the sleep diary for one real night on an Android phone: tap going to sleep, close the app, reopen in the morning, save. Tell Claude anything that looks wrong.", "Android ఫోన్‌లో ఒక రాత్రి నిద్ర డైరీ వాడండి: నిద్రకు వెళ్తున్నాను అని నొక్కి, యాప్ మూసి, ఉదయం మళ్లీ తెరిచి సేవ్ చేయండి. ఏదైనా తప్పుగా కనిపిస్తే Claudeకు చెప్పండి.") },
  orderFile: { who: ["claude", "owner"], how: p("Claude builds this with the connected tools: the original photo or PDF is attached to the order using the existing private storage. You approve the change and then test it with a chemist and a distributor code.", "అనుసంధానించిన సాధనాలతో Claude దీన్ని తయారు చేస్తుంది: ఉన్న private storageలో అసలు ఫోటో లేదా PDFను ఆర్డర్‌కు జోడిస్తుంది. మీరు మార్పును ఆమోదించి, తర్వాత కెమిస్ట్, డిస్ట్రిబ్యూటర్ కోడ్‌లతో పరీక్షించండి.") },
  tradeTest: { who: ["owner", "claude"], how: p("Run one order through two phones, a chemist and a distributor: order, short-supply reply, invoice, receipt. Claude then checks both accounts' balances in the database and reports any mismatch.", "కెమిస్ట్, డిస్ట్రిబ్యూటర్ రెండు ఫోన్లలో ఒక ఆర్డర్‌ను పూర్తిగా పరీక్షించండి: ఆర్డర్, తక్కువ సరఫరా సమాధానం, ఇన్వాయిస్, స్వీకరణ. తర్వాత Claude databaseలో రెండు ఖాతాల బాకీలను పోల్చి తేడాలుంటే తెలియజేస్తుంది.") },
  desktop: { who: ["owner"], how: p("Sign in with the same account on a phone and a computer. Download an order and an invoice on both and tell Claude what fails.", "ఫోన్, కంప్యూటర్‌లో ఒకే ఖాతాతో సైన్ ఇన్ చేయండి. రెండింటిలో ఆర్డర్, ఇన్వాయిస్ డౌన్‌లోడ్ చేసి, ఏది పనిచేయకపోతే Claudeకు చెప్పండి.") },
  phone: { who: ["owner", "outside"], how: p("Testers on Android phones add photos, PDF, Word and Excel files from the gallery, Downloads and saved WhatsApp files. Send Claude any file type that fails.", "పరీక్షించేవారు Android ఫోన్లలో గ్యాలరీ, Downloads, సేవ్ చేసిన WhatsApp ఫైళ్ళ నుంచి ఫోటోలు, PDF, Word, Excel ఫైళ్ళను జోడించాలి. పనిచేయని ఫైల్ రకాన్ని Claudeకు పంపండి.") },
  reader: { who: ["owner", "claude"], how: p("Decide between the current free reader on the phone and a paid AI reader (needs a key and a cost you approve; the key is entered in server settings, never in chat). Pilot staff test with real medicine packs and invoices, and Claude tunes it.", "ప్రస్తుత ఫోన్‌లోని ఉచిత రీడర్ లేదా చెల్లింపు AI రీడర్‌లో ఏది కావాలో నిర్ణయించండి. చెల్లింపు రీడర్‌కు మీరు ఆమోదించిన ఖర్చు, కీ కావాలి; కీ server settingsలో పెట్టాలి, చాట్‌లో కాదు. పైలట్ సిబ్బంది నిజమైన మందుల ప్యాక్‌లు, ఇన్వాయిస్‌లతో పరీక్షిస్తే Claude దాన్ని సవరిస్తుంది.") },
  recovery: { who: ["claude", "owner"], how: p("The fix is prepared as GitHub change #60. Claude can review it and bring it into the app with the connected tools, or you can merge it on GitHub.", "పరిష్కారం GitHub change #60గా సిద్ధంగా ఉంది. Claude సమీక్షించి అనుసంధానించిన సాధనాలతో యాప్‌లో చేర్చగలదు, లేదా మీరు GitHubలో merge చేయవచ్చు.") },
  captureNext: { who: ["claude", "owner"], how: p("Prepared as GitHub change #54. Claude can review and bring it into the app, or you can merge it on GitHub.", "GitHub change #54గా సిద్ధంగా ఉంది. Claude సమీక్షించి యాప్‌లో చేర్చగలదు, లేదా మీరు GitHubలో merge చేయవచ్చు.") },
  salesReader: { who: ["owner", "outside", "claude"], how: p("Reading handwriting needs a stronger paid AI reader than the free one on the phone. You approve the cost and add the key in server settings. Until then staff keep entering and confirming sales by hand. Claude builds it after that.", "చేతిరాత చదవడానికి ఫోన్‌లోని ఉచిత రీడర్ కంటే బలమైన చెల్లింపు AI రీడర్ కావాలి. మీరు ఖర్చును ఆమోదించి కీని server settingsలో పెట్టాలి. అప్పటివరకు సిబ్బంది అమ్మకాలను చేతితో నమోదు చేసి నిర్ధారించాలి. ఆ తర్వాత Claude దీన్ని తయారు చేస్తుంది.") },
  stockTest: { who: ["owner", "claude"], how: p("Shop staff enter real purchases, sales and shelf counts for about a week. Claude then compares the totals with the records in the database.", "షాప్ సిబ్బంది సుమారు ఒక వారం నిజమైన కొనుగోళ్లు, అమ్మకాలు, షెల్ఫ్ లెక్కలు నమోదు చేయాలి. తర్వాత Claude మొత్తాలను database రికార్డులతో పోల్చుతుంది.") },
  dateReports: { who: ["claude", "owner"], how: p("Prepared as GitHub change #56. Claude can finish and check the totals against test records, then you confirm them against the shop's own books.", "GitHub change #56గా సిద్ధంగా ఉంది. Claude పూర్తి చేసి పరీక్ష రికార్డులతో మొత్తాలను పోల్చగలదు. తర్వాత మీరు షాప్ సొంత లెక్కల పుస్తకాలతో నిర్ధారించండి.") },
  patientFiles: { who: ["claude", "outside"], how: p("Claude can build the business patient-file vault from the prepared work. Before real patient files from other people are stored, a lawyer should review the privacy and terms text.", "సిద్ధమైన పనితో Claude వ్యాపార రోగుల ఫైల్ వాల్ట్‌ను తయారు చేయగలదు. ఇతరుల నిజమైన రోగి ఫైళ్ళను నిల్వ చేసే ముందు privacy, terms వచనాన్ని న్యాయవాది సమీక్షించాలి.") },
  vaultTest: { who: ["owner"], how: p("Save a private document, open it on a second phone and download it. Tell Claude what fails.", "ఒక ప్రైవేట్ పత్రాన్ని సేవ్ చేసి, రెండో ఫోన్‌లో తెరిచి డౌన్‌లోడ్ చేయండి. ఏది పనిచేయకపోతే Claudeకు చెప్పండి.") },
  shareRecipient: { who: ["claude", "owner"], how: p("Prepared as GitHub change #63. Claude can review and bring it into the app, or you can merge it on GitHub.", "GitHub change #63గా సిద్ధంగా ఉంది. Claude సమీక్షించి యాప్‌లో చేర్చగలదు, లేదా మీరు GitHubలో merge చేయవచ్చు.") },
  allVaultButtons: { who: ["claude", "owner"], how: p("Prepared as GitHub change #64. Claude can review and bring it into the app, or you can merge it on GitHub.", "GitHub change #64గా సిద్ధంగా ఉంది. Claude సమీక్షించి యాప్‌లో చేర్చగలదు, లేదా మీరు GitHubలో merge చేయవచ్చు.") },
  searchAi: { who: ["outside", "owner", "claude"], how: p("AI answers need a paid AI service key and facts supplied by each hospital. You approve the cost, hospitals send accurate information, and Claude builds the answers from that.", "AI సమాధానాలకు చెల్లింపు AI service కీ, ప్రతి ఆసుపత్రి ఇచ్చే నిజమైన వివరాలు కావాలి. మీరు ఖర్చును ఆమోదించాలి, ఆసుపత్రులు సరైన సమాచారం ఇవ్వాలి. దాని ఆధారంగా Claude సమాధానాలు రూపొందిస్తుంది.") },
  searchAccess: { who: ["claude", "owner"], how: p("Prepared as GitHub change #61. Claude can review and bring it into the app, or you can merge it on GitHub.", "GitHub change #61గా సిద్ధంగా ఉంది. Claude సమీక్షించి యాప్‌లో చేర్చగలదు, లేదా మీరు GitHubలో merge చేయవచ్చు.") },
  prescription: { who: ["owner", "outside", "claude"], how: p("You decide whether to switch it on. It needs patient-data terms reviewed by a lawyer, a reader you approve, and a pharmacist or doctor to check accuracy. Claude builds the switch and tests it after that.", "దీన్ని ప్రారంభించాలా అనేది మీరు నిర్ణయించాలి. రోగి సమాచారం నిబంధనలను న్యాయవాది సమీక్షించాలి, మీరు రీడర్‌ను ఆమోదించాలి, ఖచ్చితత్వాన్ని ఫార్మసిస్ట్ లేదా డాక్టర్ పరీక్షించాలి. ఆ తర్వాత Claude ప్రారంభించే నియంత్రణను తయారు చేసి పరీక్షిస్తుంది.") },
  location: { who: ["claude", "outside"], how: p("Claude can build delivery requests and delivery status. Live tracking of a delivery needs a paid maps or tracking service from outside, which is optional for the pilot.", "Claude డెలివరీ అభ్యర్థనలు, డెలివరీ స్థితిని తయారు చేయగలదు. డెలివరీ ప్రత్యక్ష ట్రాకింగ్‌కు బయట చెల్లింపు maps లేదా tracking service కావాలి; పైలట్‌లో అది ఐచ్ఛికం.") },
  locationTest: { who: ["owner", "outside"], how: p("A patient and a chemist test sharing a confirmed location and a voice message on a real phone. Report anything that fails.", "రోగి, కెమిస్ట్ నిజమైన ఫోన్‌లో నిర్ధారించిన లొకేషన్, వాయిస్ సందేశం పంచుకోవడాన్ని పరీక్షించాలి. ఏదైనా పనిచేయకపోతే తెలియజేయండి.") },
  reminders: { who: ["outside", "owner", "claude"], how: p("WhatsApp reminders need a Meta-approved message template and the patient's verified phone number and opt-in. You manage the WhatsApp Business account. Claude builds the schedule and the opt-in.", "WhatsApp గుర్తుచేతలకు Meta ఆమోదించిన message template, రోగి నిర్ధారించిన ఫోన్ నంబర్, వారి అంగీకారం కావాలి. మీరు WhatsApp Business ఖాతాను నిర్వహించాలి. Claude షెడ్యూల్, అంగీకార సదుపాయాన్ని తయారు చేస్తుంది.") },
  tenantSetup: { who: ["owner", "claude"], how: p("Approve applying supabase/migrations/20261103100000_tenant_foundation.sql to the live database (see docs/architecture/MULTI-TENANT.md). Claude then applies it, regenerates types and tests the page with test accounts. Web addresses also need the hosting decision and a DNS check by the Fingertip team.", "supabase/migrations/20261103100000_tenant_foundation.sql ను లైవ్ డేటాబేస్‌కు వర్తింపజేయడానికి అనుమతి ఇవ్వండి (docs/architecture/MULTI-TENANT.md చూడండి). తర్వాత Claude దాన్ని వర్తింపజేసి, టైప్‌లు మళ్ళీ తయారు చేసి, పరీక్ష ఖాతాలతో పేజీని పరీక్షిస్తుంది. వెబ్ చిరునామాలకు హోస్టింగ్ నిర్ణయం, Fingertip బృందం DNS తనిఖీ కూడా కావాలి.") },
  departments: { who: ["claude", "owner", "outside"], how: p("A large build. Tell Claude, department by department, which screens and sharing rules you want. Claude builds in stages. A hospital administrator should review each department's needs.", "ఇది పెద్ద పని. ప్రతి విభాగానికి ఏ పేజీలు, పంచుకునే నియమాలు కావాలో Claudeకు చెప్పండి. Claude దశలవారీగా తయారు చేస్తుంది. ప్రతి విభాగం అవసరాలను ఆసుపత్రి నిర్వాహకుడు సమీక్షించాలి.") },
  hospitalReports: { who: ["claude", "outside"], how: p("Builds on the departments work. A hospital accountant or administrator lists the reports needed, and Claude builds them from department records.", "విభాగాల పని తర్వాత దీన్ని తయారు చేయాలి. ఆసుపత్రి అకౌంటెంట్ లేదా నిర్వాహకుడు కావాల్సిన నివేదికలను జాబితా చేస్తారు. Claude విభాగాల రికార్డులతో వాటిని తయారు చేస్తుంది.") },
  doctorWorkflow: { who: ["claude", "outside"], how: p("Claude builds doctor to patient linking, consultation records and reminders. A doctor from the pilot reviews the fields, and a lawyer reviews how medical records are kept.", "Claude డాక్టర్–రోగి అనుసంధానం, కన్సల్టేషన్ రికార్డులు, గుర్తుచేతలను తయారు చేస్తుంది. పైలట్ డాక్టర్ ఫీల్డ్‌లను సమీక్షిస్తారు. వైద్య రికార్డులు ఉంచే విధానాన్ని న్యాయవాది సమీక్షిస్తారు.") },
  videoTest: { who: ["owner"], how: p("Play every video for each role on an Android phone and list the ones that do not play.", "Android ఫోన్‌లో ప్రతి పాత్రకు ప్రతి వీడియో ప్లే చేసి, ప్లే కానివాటిని జాబితా చేయండి.") },
  otp: { who: ["outside", "owner", "claude"], how: p("An SMS or WhatsApp OTP provider account is needed. In India, SMS senders usually need registration (DLT). You or a delegate sign up with the provider, and Claude connects it. Until then the pilot uses numeric pilot codes.", "SMS లేదా WhatsApp OTP provider ఖాతా కావాలి. భారతదేశంలో SMS పంపేవారికి సాధారణంగా DLT నమోదు అవసరం. మీరు లేదా మీ ప్రతినిధి providerతో ఖాతా తెరవాలి; Claude అనుసంధానిస్తుంది. అప్పటివరకు పైలట్‌లో సంఖ్యల పైలట్ కోడ్‌లు వాడాలి.") },
  contact: { who: ["claude", "owner"], how: p("Claude builds the customer reminder and message page. You decide the wording, and linking must never reveal the private vault.", "Claude కస్టమర్ గుర్తుచేతలు, సందేశాల పేజీని తయారు చేస్తుంది. మీరు వచనాన్ని నిర్ణయించాలి. లింక్ అయినంత మాత్రాన ప్రైవేట్ వాల్ట్ ఎప్పుడూ బయటపడకూడదు.") },
  hospitalInfo: { who: ["outside", "claude"], how: p("Each hospital supplies its doctor list, departments, insurance, emergency and ambulance numbers, and checks them for accuracy. Claude builds the pages and voice answers from that.", "ప్రతి ఆసుపత్రి డాక్టర్ల జాబితా, విభాగాలు, బీమా, అత్యవసర, అంబులెన్స్ నంబర్లు ఇచ్చి అవి సరైనవని పరీక్షించాలి. వాటితో Claude పేజీలు, వాయిస్ సమాధానాలు తయారు చేస్తుంది.") },
  feedback: { who: ["claude", "owner"], how: p("Claude builds patient inquiries, hospital replies and structured feedback. You decide who answers and how complaints are handled.", "Claude రోగుల విచారణలు, ఆసుపత్రి సమాధానాలు, క్రమబద్ధమైన అభిప్రాయ సదుపాయాన్ని తయారు చేస్తుంది. ఎవరు సమాధానం ఇవ్వాలి, ఫిర్యాదులను ఎలా పరిష్కరించాలో మీరు నిర్ణయించాలి.") },
  importTest: { who: ["owner", "outside"], how: p("A distributor uploads their real stock file (CSV or Excel). Claude checks the column mapping and what each linked chemist sees.", "డిస్ట్రిబ్యూటర్ తమ నిజమైన స్టాక్ ఫైల్‌ను CSV లేదా Excelగా అప్‌లోడ్ చేయాలి. Claude కాలమ్ మ్యాపింగ్, లింక్ అయిన ప్రతి కెమిస్ట్‌కు కనిపించే వివరాలను పరీక్షిస్తుంది.") },
  receiptBatch: { who: ["claude", "owner"], how: p("Prepared as GitHub change #62. Claude can review and bring it into the app, or you can merge it on GitHub.", "GitHub change #62గా సిద్ధంగా ఉంది. Claude సమీక్షించి యాప్‌లో చేర్చగలదు, లేదా మీరు GitHubలో merge చేయవచ్చు.") },
  pilotCodes: { who: ["claude", "owner", "outside"], how: p("Claude can add proper OTP sign-in once an OTP provider account exists (see the OTP item). Until then keep pilot use to test data and switch any code off when a pilot ends.", "OTP provider ఖాతా ఏర్పడిన తర్వాత Claude సరైన OTP సైన్ ఇన్ జోడించగలదు; OTP అంశాన్ని చూడండి. అప్పటివరకు పైలట్‌లో పరీక్ష డేటా మాత్రమే వాడండి. పైలట్ ముగిసినప్పుడు ఆ కోడ్‌ను ఆఫ్ చేయండి.") },
} satisfies Record<keyof typeof pendingItems, { who: readonly PendingWho[]; how: { en: string; te: string } }>;

