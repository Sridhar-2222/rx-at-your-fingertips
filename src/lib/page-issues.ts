import type { PendingId } from "./page-pending";
const p = (en: string, te: string) => ({ en, te });
type Text = ReturnType<typeof p>;

/**
 * Owner-requested launch tracking (3 Nov 2026).
 * alternative: another way to handle the item that the owner can choose before launch.
 * issue: one plain sentence describing what can still go wrong, or what needs outside
 * support, even after the feature exists. Editorial text only: no account or record data.
 */
export const issueUi = {
  alternative: p("Alternative before launch", "విడుదలకు ముందు ప్రత్యామ్నాయం"),
  issues: p("Issue list for this page", "ఈ పేజీ సమస్యల జాబితా"),
  issuesNote: p(
    "Plain-language list to track. Some issues remain after launch and need outside support (keys, providers, real phones).",
    "ట్రాక్ చేయడానికి సులభమైన జాబితా. కొన్ని సమస్యలు విడుదల తర్వాత కూడా ఉంటాయి; వాటికి బయటి సహాయం (కీలు, ప్రొవైడర్లు, నిజమైన ఫోన్లు) అవసరం.",
  ),
};

export const pageIssues: Record<PendingId, { alternative: Text; issue: Text }> = {
  vitalNative: {
    alternative: p(
      "Launch Vital Check as web-only with manual entry, and add phone health data in a later app update.",
      "ఆరోగ్య తనిఖీని ముందుగా వెబ్‌లో చేతి నమోదుతో విడుదల చేసి, ఫోన్ ఆరోగ్య డేటాను తర్వాతి అప్‌డేట్‌లో జోడించవచ్చు.",
    ),
    issue: p(
      "Steps and heart data from Health Connect or HealthKit cannot be read until a signed Android/iOS app is built.",
      "సంతకం చేసిన Android/iOS యాప్ తయారయ్యే వరకు Health Connect లేదా HealthKit నుండి అడుగులు, గుండె వివరాలు చదవలేము.",
    ),
  },
  vitalDelivery: {
    alternative: p(
      "Show the daily summary inside the app only, and skip WhatsApp delivery until the template is approved.",
      "WhatsApp సందేశం ఆమోదం వచ్చే వరకు రోజువారీ సారాంశాన్ని యాప్‌లోనే చూపించవచ్చు.",
    ),
    issue: p(
      "Daily WhatsApp reports need an n8n workflow, Google Sheets access and a Meta-approved message template.",
      "రోజువారీ WhatsApp నివేదికలకు n8n ప్రవాహం, Google Sheets అనుమతి, Meta ఆమోదించిన సందేశం అవసరం.",
    ),
  },
  vitalCamera: {
    alternative: p(
      "Hide the camera pulse estimate at launch and keep only manual pulse entry.",
      "విడుదలలో కెమెరా నాడి అంచనాను దాచి, చేతితో నాడి నమోదు మాత్రమే ఉంచవచ్చు.",
    ),
    issue: p(
      "Camera pulse readings are experimental and can be wrong in poor light or on some phones.",
      "కెమెరా నాడి అంచనాలు ప్రయోగాత్మకం; తక్కువ వెలుతురులో లేదా కొన్ని ఫోన్లలో తప్పుగా రావచ్చు.",
    ),
  },
  orderFile: {
    alternative: p(
      "Send the handwritten order photo to the distributor on WhatsApp and type the items in the app.",
      "చేతిరాత ఆర్డర్ ఫోటోను WhatsAppలో డిస్ట్రిబ్యూటర్‌కు పంపి, వస్తువులను యాప్‌లో టైప్ చేయవచ్చు.",
    ),
    issue: p(
      "An attached order photo is not read automatically; the distributor must still read it and confirm the rows.",
      "జోడించిన ఆర్డర్ ఫోటో ఆటోమేటిక్‌గా చదవబడదు; డిస్ట్రిబ్యూటర్ దాన్ని చదివి వరుసలను నిర్ధారించాలి.",
    ),
  },
  tradeTest: {
    alternative: p(
      "Run the first week of orders in parallel with the paper register before relying on the app ledger.",
      "యాప్ ఖాతాపై ఆధారపడే ముందు మొదటి వారం ఆర్డర్లను పేపర్ రిజిస్టర్‌తో పాటు నడపవచ్చు.",
    ),
    issue: p(
      "Nobody has yet completed a full order, invoice, receipt and payment between two real accounts on phones.",
      "రెండు నిజమైన ఖాతాల మధ్య పూర్తి ఆర్డర్, బిల్లు, స్వీకరణ, చెల్లింపును ఫోన్లలో ఇంకా ఎవరూ పూర్తి చేయలేదు.",
    ),
  },
  desktop: {
    alternative: p(
      "Use only one device per shop for downloads until cross-device checks are done.",
      "పరికరాల మధ్య పరీక్ష అయ్యే వరకు డౌన్‌లోడ్‌లకు ఒక్క పరికరమే వాడవచ్చు.",
    ),
    issue: p(
      "A pilot account opened on a second device may land in a different empty workspace.",
      "రెండో పరికరంలో తెరిచిన పైలట్ ఖాతా వేరే ఖాళీ వర్క్‌స్పేస్‌లోకి వెళ్లవచ్చు.",
    ),
  },
  phone: {
    alternative: p(
      "Ask staff to save WhatsApp files to the phone first and pick them with the document button.",
      "WhatsApp ఫైళ్ళను ముందుగా ఫోన్‌లో సేవ్ చేసి డాక్యుమెంట్ బటన్‌తో ఎంచుకోమని సిబ్బందికి చెప్పవచ్చు.",
    ),
    issue: p(
      "Some Android phones hide Downloads or WhatsApp folders in the picker, so a file may not appear.",
      "కొన్ని ఆండ్రాయిడ్ ఫోన్లలో Downloads లేదా WhatsApp ఫోల్డర్లు కనిపించవు, కాబట్టి ఫైల్ దొరకకపోవచ్చు.",
    ),
  },
  reader: {
    alternative: p(
      "Launch with typed or pasted label text only, and turn on photo reading after the Google key is added.",
      "ముందుగా టైప్ లేదా పేస్ట్ చేసిన లేబుల్ వివరాలతో విడుదల చేసి, Google కీ పెట్టిన తర్వాత ఫోటో పఠనం ఆన్ చేయవచ్చు.",
    ),
    issue: p(
      "Cloud photo reading stays off until the Google AI key is saved in Lovable app Secrets.",
      "Google AI కీ Lovable యాప్ సీక్రెట్స్‌లో పెట్టే వరకు క్లౌడ్ ఫోటో పఠనం ఆఫ్‌లోనే ఉంటుంది.",
    ),
  },
  recovery: {
    alternative: p(
      "Tell staff to finish one photo review before refreshing or switching apps.",
      "రీఫ్రెష్ లేదా వేరే యాప్‌కు మారే ముందు ఒక ఫోటో సమీక్ష పూర్తి చేయమని సిబ్బందికి చెప్పవచ్చు.",
    ),
    issue: p(
      "Saved review corrections live on the phone itself, so clearing browser data removes them.",
      "సేవ్ చేసిన సమీక్ష సవరణలు ఫోన్‌లోనే ఉంటాయి; బ్రౌజర్ డేటా తొలగిస్తే అవి పోతాయి.",
    ),
  },
  captureNext: {
    alternative: p(
      "Allow skipping the photo entirely and entering stock by typing only.",
      "ఫోటోను పూర్తిగా వదిలి కేవలం టైప్ చేసి స్టాక్ నమోదు చేసే అవకాశం ఇవ్వవచ్చు.",
    ),
    issue: p(
      "On slow networks a large photo can fail to upload and must be retried.",
      "నెమ్మదిగా ఉన్న నెట్‌వర్క్‌లో పెద్ద ఫోటో అప్‌లోడ్ విఫలమై మళ్ళీ ప్రయత్నించాల్సి రావచ్చు.",
    ),
  },
  salesReader: {
    alternative: p(
      "Keep sales entry as a quick typed form, or record only the day's total sales.",
      "అమ్మకాలను త్వరిత టైప్ ఫారంతో లేదా రోజు మొత్తం అమ్మకం మాత్రమే నమోదు చేయవచ్చు.",
    ),
    issue: p(
      "Handwritten sales bills cannot be read automatically; this needs an approved AI provider and real sample bills.",
      "చేతిరాత అమ్మకపు బిల్లులు ఆటోమేటిక్‌గా చదవలేము; దీనికి ఆమోదించిన AI ప్రొవైడర్, నిజమైన నమూనా బిల్లులు అవసరం.",
    ),
  },
  stockTest: {
    alternative: p(
      "Do a full shelf count once at launch and use it as opening stock.",
      "విడుదలలో ఒకసారి పూర్తి షెల్ఫ్ లెక్క చేసి దాన్ని ప్రారంభ స్టాక్‌గా వాడవచ్చు.",
    ),
    issue: p(
      "App stock will differ from the shelf if any sale or purchase is not entered.",
      "ఏదైనా అమ్మకం లేదా కొనుగోలు నమోదు చేయకపోతే యాప్ స్టాక్ షెల్ఫ్‌తో తేడాగా ఉంటుంది.",
    ),
  },
  dateReports: {
    alternative: p(
      "Download the records as a file and total them in Excel until report totals are checked.",
      "నివేదిక లెక్కలు పరీక్షించే వరకు రికార్డులను ఫైల్‌గా డౌన్‌లోడ్ చేసి Excelలో లెక్కించవచ్చు.",
    ),
    issue: p(
      "Report totals only show today's balance; past-date balances are not reliable because of backdated entries.",
      "నివేదికలు ఈరోజు బాకీ మాత్రమే చూపుతాయి; పాత తేదీ నమోదుల వల్ల గత తేదీ బాకీలు నమ్మదగినవి కావు.",
    ),
  },
  patientFiles: {
    alternative: p(
      "Use the patient's own vault with time-limited sharing instead of a separate shop vault.",
      "ప్రత్యేక షాప్ వాల్ట్ బదులు రోగి స్వంత వాల్ట్‌ను పరిమిత కాల పంపకంతో వాడవచ్చు.",
    ),
    issue: p(
      "A shop-held patient file vault stores health data, so it needs a privacy review before launch.",
      "షాప్ దగ్గర ఉంచే రోగి ఫైల్ వాల్ట్ ఆరోగ్య డేటాను దాచుతుంది; విడుదలకు ముందు గోప్యతా సమీక్ష అవసరం.",
    ),
  },
  vaultTest: {
    alternative: p(
      "Ask patients to keep their own copy of every uploaded document during the pilot.",
      "పైలట్ సమయంలో అప్‌లోడ్ చేసిన ప్రతి పత్రం కాపీని రోగులు తమ దగ్గర ఉంచుకోమని చెప్పవచ్చు.",
    ),
    issue: p(
      "Opening a vault file on a second device has not been tested with a real account.",
      "రెండో పరికరంలో వాల్ట్ ఫైల్ తెరవడాన్ని నిజమైన ఖాతాతో ఇంకా పరీక్షించలేదు.",
    ),
  },
  shareRecipient: {
    alternative: p(
      "Allow sharing only with the one shop the patient joined most recently.",
      "రోగి ఇటీవల చేరిన ఒక్క షాప్‌తో మాత్రమే పంచుకునేలా చేయవచ్చు.",
    ),
    issue: p(
      "A shared file can still be photographed by shop staff while the share is open.",
      "పంపకం తెరిచి ఉన్నప్పుడు షాప్ సిబ్బంది ఫైల్‌ను ఫోటో తీయవచ్చు.",
    ),
  },
  allVaultButtons: {
    alternative: p(
      "Keep the vault only on the patient home and link to it from the help menu.",
      "వాల్ట్‌ను రోగి హోమ్‌లో మాత్రమే ఉంచి సహాయ మెనూ నుండి లింక్ ఇవ్వవచ్చు.",
    ),
    issue: p(
      "Business users may confuse their personal vault with shop records.",
      "వ్యాపార వినియోగదారులు వ్యక్తిగత వాల్ట్‌ను షాప్ రికార్డులతో పొరబడవచ్చు.",
    ),
  },
  searchAi: {
    alternative: p(
      "Keep the Google and ChatGPT shortcuts and add a fixed hospital FAQ page.",
      "Google, ChatGPT షార్ట్‌కట్‌లు ఉంచి ఒక స్థిరమైన ఆసుపత్రి FAQ పేజీ జోడించవచ్చు.",
    ),
    issue: p(
      "In-app AI answers need the Google AI key and checked hospital information, and may still be wrong.",
      "యాప్‌లో AI సమాధానాలకు Google AI కీ, తనిఖీ చేసిన ఆసుపత్రి వివరాలు అవసరం; అయినా తప్పులు రావచ్చు.",
    ),
  },
  searchAccess: {
    alternative: p(
      "Put search and videos in one Help tab instead of on every page.",
      "ప్రతి పేజీలో కాకుండా శోధన, వీడియోలను ఒక సహాయ ట్యాబ్‌లో పెట్టవచ్చు.",
    ),
    issue: p(
      "Videos use mobile data; patients on small data packs may not be able to play them.",
      "వీడియోలకు మొబైల్ డేటా ఖర్చవుతుంది; చిన్న డేటా ప్యాక్ ఉన్నవారు చూడలేకపోవచ్చు.",
    ),
  },
  prescription: {
    alternative: p(
      "Keep typed prescription entry with pharmacist confirmation of each line.",
      "ప్రతి వరుసను ఫార్మసిస్ట్ నిర్ధారించే టైప్ చేసిన ప్రిస్క్రిప్షన్ నమోదును కొనసాగించవచ్చు.",
    ),
    issue: p(
      "Doctor handwriting cannot be read automatically yet, and any future reading must be checked by a pharmacist.",
      "డాక్టర్ చేతిరాతను ఇంకా ఆటోమేటిక్‌గా చదవలేము; భవిష్యత్తులో చదివినా ఫార్మసిస్ట్ తనిఖీ చేయాలి.",
    ),
  },
  location: {
    alternative: p(
      "Patients share a location pin or call the shop; delivery is arranged by phone.",
      "రోగులు లొకేషన్ పిన్ పంపడం లేదా షాప్‌కు కాల్ చేయడం; డెలివరీ ఫోన్‌లో ఏర్పాటు చేయవచ్చు.",
    ),
    issue: p(
      "There is no live delivery tracking; the shop sees one location pin only.",
      "లైవ్ డెలివరీ ట్రాకింగ్ లేదు; షాప్‌కు ఒక్క లొకేషన్ పిన్ మాత్రమే కనిపిస్తుంది.",
    ),
  },
  locationTest: {
    alternative: p(
      "Use a typed address field until GPS sharing is tested on real phones.",
      "నిజమైన ఫోన్లలో GPS పంపకం పరీక్షించే వరకు టైప్ చేసిన చిరునామా వాడవచ్చు.",
    ),
    issue: p(
      "GPS can be inaccurate indoors, and some phones block location in the browser.",
      "ఇంటి లోపల GPS తప్పుగా ఉండవచ్చు; కొన్ని ఫోన్లు బ్రౌజర్‌లో లొకేషన్‌ను అడ్డుకుంటాయి.",
    ),
  },
  reminders: {
    alternative: p(
      "Show refill reminders inside the app only, without SMS or WhatsApp messages.",
      "SMS లేదా WhatsApp లేకుండా రీఫిల్ రిమైండర్లను యాప్‌లో మాత్రమే చూపవచ్చు.",
    ),
    issue: p(
      "Reminders reach the patient only when they open the app; phone notifications need an SMS or WhatsApp provider.",
      "రోగి యాప్ తెరిచినప్పుడే రిమైండర్లు కనిపిస్తాయి; ఫోన్ సందేశాలకు SMS లేదా WhatsApp ప్రొవైడర్ అవసరం.",
    ),
  },
  departments: {
    alternative: p(
      "Start with one hospital pharmacy workspace and add other departments later.",
      "ముందుగా ఒక్క ఆసుపత్రి ఫార్మసీ వర్క్‌స్పేస్‌తో మొదలుపెట్టి తర్వాత ఇతర విభాగాలు జోడించవచ్చు.",
    ),
    issue: p(
      "Separate lab, OP, IP, radiology and admin workspaces are a large build and need a hospital to pilot with.",
      "ల్యాబ్, OP, IP, రేడియాలజీ, అడ్మిన్ విభాగాలు పెద్ద పని; పైలట్ చేయడానికి ఒక ఆసుపత్రి అవసరం.",
    ),
  },
  hospitalReports: {
    alternative: p(
      "Export department records to Excel and build reports there for the pilot.",
      "పైలట్ కోసం విభాగ రికార్డులను Excelకు ఎగుమతి చేసి అక్కడ నివేదికలు తయారు చేయవచ్చు.",
    ),
    issue: p(
      "Hospital reports depend on department workspaces, which are not built yet.",
      "ఆసుపత్రి నివేదికలు విభాగ వర్క్‌స్పేస్‌లపై ఆధారపడతాయి; అవి ఇంకా తయారు కాలేదు.",
    ),
  },
  doctorWorkflow: {
    alternative: p(
      "Doctors keep a public profile only, and patients share files with them through the vault.",
      "డాక్టర్లకు పబ్లిక్ ప్రొఫైల్ మాత్రమే; రోగులు వాల్ట్ ద్వారా ఫైళ్ళు పంచుకోవచ్చు.",
    ),
    issue: p(
      "Consultation records are medical records and need doctor consent, retention rules and legal review.",
      "సంప్రదింపు రికార్డులు వైద్య రికార్డులు; డాక్టర్ అంగీకారం, నిల్వ నియమాలు, న్యాయ సమీక్ష అవసరం.",
    ),
  },
  videoTest: {
    alternative: p(
      "Link to the same videos on YouTube so playback works everywhere.",
      "అన్ని చోట్ల ప్లే అయ్యేలా అవే వీడియోలను YouTubeలో లింక్ చేయవచ్చు.",
    ),
    issue: p(
      "Video playback has not been checked on each role's Android phone.",
      "ప్రతి పాత్ర ఆండ్రాయిడ్ ఫోన్‌లో వీడియో ప్లే ఇంకా పరీక్షించలేదు.",
    ),
  },
  otp: {
    alternative: p(
      "Keep email sign-in and the shop QR join code until an SMS provider is chosen.",
      "SMS ప్రొవైడర్ ఎంచుకునే వరకు ఈమెయిల్ సైన్-ఇన్, షాప్ QR కోడ్ కొనసాగించవచ్చు.",
    ),
    issue: p(
      "Phone OTP sign-in needs a paid SMS provider (for example MSG91 or Twilio) and DLT registration in India.",
      "ఫోన్ OTP సైన్-ఇన్‌కు చెల్లింపు SMS ప్రొవైడర్ (ఉదా. MSG91 లేదా Twilio), భారత్‌లో DLT నమోదు అవసరం.",
    ),
  },
  contact: {
    alternative: p(
      "Shops call or WhatsApp customers directly from the phone number shown in the app.",
      "యాప్‌లో కనిపించే ఫోన్ నంబర్‌తో షాపులు నేరుగా కాల్ లేదా WhatsApp చేయవచ్చు.",
    ),
    issue: p(
      "Messages sent outside the app are not recorded, so follow-up history is lost.",
      "యాప్ బయట పంపిన సందేశాలు నమోదు కావు; తదుపరి చరిత్ర కోల్పోతాం.",
    ),
  },
  hospitalInfo: {
    alternative: p(
      "Show only verified phone numbers and the 108 ambulance line until details are checked.",
      "వివరాలు తనిఖీ అయ్యే వరకు ధృవీకరించిన ఫోన్ నంబర్లు, 108 అంబులెన్స్ మాత్రమే చూపవచ్చు.",
    ),
    issue: p(
      "Most of the 473 hospital listings are unverified and may have old phone numbers.",
      "473 ఆసుపత్రి జాబితాలలో చాలా వరకు ధృవీకరించలేదు; పాత ఫోన్ నంబర్లు ఉండవచ్చు.",
    ),
  },
  feedback: {
    alternative: p(
      "Use a Google Form for patient feedback during the pilot.",
      "పైలట్ సమయంలో రోగి అభిప్రాయానికి Google Form వాడవచ్చు.",
    ),
    issue: p(
      "Someone at each hospital must read and reply to inquiries, and listed hospitals without a profile cannot receive messages yet.",
      "ప్రతి ఆసుపత్రిలో ఎవరో విచారణలు చదివి సమాధానం ఇవ్వాలి; ప్రొఫైల్ లేని జాబితా ఆసుపత్రులు ఇంకా సందేశాలు అందుకోలేవు.",
    ),
  },
  importTest: {
    alternative: p(
      "Use the provided CSV template so every distributor uploads the same columns.",
      "ప్రతి డిస్ట్రిబ్యూటర్ ఒకే కాలమ్‌లు అప్‌లోడ్ చేసేలా ఇచ్చిన CSV టెంప్లేట్ వాడవచ్చు.",
    ),
    issue: p(
      "Each distributor's software exports different columns, so the first upload needs manual column mapping.",
      "ప్రతి డిస్ట్రిబ్యూటర్ సాఫ్ట్‌వేర్ వేరే కాలమ్‌లు ఇస్తుంది; మొదటి అప్‌లోడ్‌లో చేతితో మ్యాపింగ్ అవసరం.",
    ),
  },
  receiptBatch: {
    alternative: p(
      "Always create a new stock row for every received batch and merge later.",
      "అందుకున్న ప్రతి బ్యాచ్‌కు కొత్త స్టాక్ వరుస సృష్టించి తర్వాత కలపవచ్చు.",
    ),
    issue: p(
      "Staff can still choose the wrong existing batch by mistake when receiving stock.",
      "స్టాక్ స్వీకరించేటప్పుడు సిబ్బంది పొరపాటున తప్పు బ్యాచ్ ఎంచుకోవచ్చు.",
    ),
  },
};

/** Project-wide issues found on 3 Nov 2026; shown on the home pages and in the tracker document. */
export const projectIssues: Text[] = [
  p(
    "Three database changes were made directly on the live Supabase on 2 Nov (HEIC/20 MB uploads, connect-contacts search, Vital Check device display) and are not saved in GitHub, so a rebuild would lose them.",
    "2 నవంబర్‌న మూడు డేటాబేస్ మార్పులు నేరుగా లైవ్ Supabaseలో చేశారు (HEIC/20 MB అప్‌లోడ్‌లు, కాంటాక్ట్ శోధన, ఆరోగ్య తనిఖీ పరికర ప్రదర్శన); అవి GitHubలో లేవు, మళ్ళీ నిర్మిస్తే పోతాయి.",
  ),
  p(
    "Leaked-password protection is turned off in Supabase Auth; turn it on in the Supabase dashboard under Authentication settings.",
    "Supabase Authలో లీకైన పాస్‌వర్డ్ రక్షణ ఆఫ్‌లో ఉంది; Supabase డ్యాష్‌బోర్డ్‌లో Authentication సెట్టింగ్స్‌లో ఆన్ చేయాలి.",
  ),
  p(
    "New features reach users only after this branch is merged and the app is published again from Lovable.",
    "ఈ బ్రాంచ్ కలిపి Lovable నుండి యాప్‌ను మళ్ళీ ప్రచురించిన తర్వాతే కొత్త ఫీచర్లు వినియోగదారులకు చేరతాయి.",
  ),
  p(
    "Pilot test sign-in (Test ID abcde, code 12345) opens shared demo accounts for every role. Before launch, turn it off by setting VITE_TEST_LOGIN to off in Lovable; real email/OTP registration then takes over for each customer.",
    "పైలట్ టెస్ట్ సైన్ ఇన్ (టెస్ట్ ఐడీ abcde, కోడ్ 12345) ప్రతి పాత్రకు డెమో ఖాతాలు తెరుస్తుంది. విడుదలకు ముందు Lovableలో VITE_TEST_LOGIN ఆఫ్ చేయాలి; అప్పుడు ప్రతి కస్టమర్‌కు నిజమైన ఈమెయిల్/OTP నమోదు పనిచేస్తుంది.",
  ),
  p(
    "Editable screen names (owner can rename every screen in English and Telugu) is planned for launch day and not built yet.",
    "ప్రతి స్క్రీన్ పేరును యజమాని ఇంగ్లీష్, తెలుగులో మార్చగలిగే సౌకర్యం విడుదల రోజుకు ప్లాన్ చేశాం; ఇంకా తయారు కాలేదు.",
  ),
];
export const PROJECT_ISSUE_PAGES = ["/", "/pharmacy", "/dashboards"];
