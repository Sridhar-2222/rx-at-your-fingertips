import { useEffect, useMemo, useState } from "react";

type Copy = { en: string; te: string };
type Status = "Unchecked" | "Diagnosed" | "Fixed in code" | "Tested" | "Published" | "Verified live";
type PhoneCheck = "reload" | "language" | "camera" | "files" | "back";
type RecordState = {
  status: Status;
  blocker: string;
  evidence: string;
  device: string;
  codeTests: string;
  phone: Record<PhoneCheck, boolean>;
};
type AcceptanceItem = {
  id: string;
  role: string;
  title: Copy;
  benefit: Copy;
  routes: { href: string; label: Copy }[];
  steps: Copy[];
  saved: Copy;
  reload: Copy;
  build: Copy;
  blocker: string;
  owner: string;
  next: string;
};
const c = (en: string, te: string): Copy => ({ en, te });
const statuses: Status[] = ["Unchecked", "Diagnosed", "Fixed in code", "Tested", "Published", "Verified live"];
const statusTe: Record<Status, string> = {
  "Unchecked": "తనిఖీ చేయలేదు",
  "Diagnosed": "సమస్య గుర్తించారు",
  "Fixed in code": "కోడ్‌లో సరిచేశారు",
  "Tested": "పరీక్షించారు",
  "Published": "ప్రచురించారు",
  "Verified live": "ప్రత్యక్షంగా ధృవీకరించారు",
};
const phoneLabels: Record<PhoneCheck, Copy> = {
  reload: c("Save, leave, reopen and reload", "సేవ్ చేసి, బయటకు వెళ్లి, మళ్లీ తెరిచి రీలోడ్ చేయండి"),
  language: c("English and Telugu fit on the phone", "ఫోన్‌లో ఇంగ్లీష్, తెలుగు సరిగ్గా కనిపిస్తున్నాయి"),
  camera: c("Camera permission, capture, cancel and retry", "కెమెరా అనుమతి, ఫోటో, రద్దు, మళ్లీ ప్రయత్నం"),
  files: c("Gallery and file/PDF picker, including cancel", "గ్యాలరీ, ఫైల్/PDF ఎంపిక, రద్దు"),
  back: c("Android Back returns one step without losing work", "ఆండ్రాయిడ్ Back ఒక మెట్టు వెనక్కి తీసుకెళ్తుంది; పని పోదు"),
};
const items: AcceptanceItem[] = [
  {
    id: "sales-slip", role: "Chemist",
    title: c("Sell · Sales slip", "అమ్మకం · సేల్స్ స్లిప్"),
    benefit: c("Record a counter sale and reduce the matching stock once.", "కౌంటర్ అమ్మకాన్ని నమోదు చేసి, సరిపడే స్టాక్‌ను ఒక్కసారి తగ్గించండి."),
    routes: [{ href: "/sales-bill", label: c("Open sales slip", "సేల్స్ స్లిప్ తెరవండి") }],
    steps: [
      c("Use a test chemist shop. Open /sales-bill, add one test item, select its stock batch, enter quantity and rate, and check the total.", "టెస్ట్ కెమిస్ట్ షాప్ వాడండి. /sales-bill తెరిచి ఒక టెస్ట్ వస్తువును చేర్చి, స్టాక్ బ్యాచ్ ఎంచుకుని, పరిమాణం, ధర నమోదు చేసి మొత్తాన్ని తనిఖీ చేయండి."),
      c("Confirm the sale once. Open History, reopen the recorded slip, then return to stock.", "అమ్మకాన్ని ఒక్కసారి నిర్ధారించండి. History తెరిచి నమోదు చేసిన స్లిప్‌ను మళ్లీ తెరిచి, స్టాక్‌కు తిరిగి వెళ్లండి."),
    ],
    saved: c("One recorded sale slip with the selected item, batch, quantity and amount; stock changes once.", "ఎంచుకున్న వస్తువు, బ్యాచ్, పరిమాణం, మొత్తంతో ఒక అమ్మకాల స్లిప్; స్టాక్ ఒక్కసారి మారుతుంది."),
    reload: c("After save, leave the page, reopen History, reload the app and compare the slip and stock quantity. Try a retry only if the first save has no receipt.", "సేవ్ తర్వాత పేజీ నుంచి బయటకు వచ్చి, History మళ్లీ తెరిచి, యాప్ రీలోడ్ చేసి స్లిప్, స్టాక్ పరిమాణం పోల్చండి. మొదటి సేవ్ రసీదు కనిపించనప్పుడే మళ్లీ ప్రయత్నించండి."),
    build: c("Manual sale entry exists. Automatic handwriting OCR for sale slips is explicitly unbuilt.", "చేతితో అమ్మకం నమోదు ఉంది. చేతిరాత సేల్స్ స్లిప్‌కు ఆటోమేటిక్ OCR ఇంకా నిర్మించలేదు."),
    blocker: "Needs an approved test shop and live phone acceptance.",
    owner: "Chemist + product developer",
    next: "Run the single-item save/reopen check on Android; capture the slip and stock result.",
  },
  {
    id: "chemist-morning-coach", role: "Chemist",
    title: c("Daily shop coach · plans on this phone", "రోజువారీ షాప్ కోచ్ · ఈ ఫోన్‌లో ప్లాన్లు"),
    benefit: c("Explore staff, customer, accounts, stock, marketing and administration plans without sign-in.", "సైన్ ఇన్ లేకుండా సిబ్బంది, కస్టమర్, ఖాతాలు, స్టాక్, మార్కెటింగ్, నిర్వహణ ప్లాన్లు చూడండి."),
    routes: [{ href: "/demo/chemist?coach=true", label: c("Open no-sign-in coach", "సైన్ ఇన్ లేని కోచ్ తెరవండి") }],
    steps: [
      c("Open the Chemist role page while signed out. Tap the morning coach, choose a plan area, focus the box, then use the phone keyboard microphone or type a short test plan. Do not enter patient names or health details.", "లాగిన్ కాకుండా కెమిస్ట్ పాత్ర పేజీ తెరవండి. ఉదయపు కోచ్ నొక్కి, ప్లాన్ విభాగం ఎంచుకుని, బాక్స్ నొక్కి ఫోన్ కీబోర్డ్ మైక్‌తో మాట్లాడండి లేదా చిన్న టెస్ట్ ప్లాన్ టైప్ చేయండి. రోగి పేరు లేదా ఆరోగ్య వివరాలు నమోదు చేయవద్దు."),
      c("Tap Save plan and Read aloud. Use Back, reopen the coach, switch English/Telugu, reload, and confirm the plan remains only in this phone's browser. Camera and file picker are not used on this page.", "ప్లాన్ సేవ్ చేయండి, చదివి వినిపించండి నొక్కండి. Back వాడి, కోచ్ మళ్లీ తెరిచి, ఇంగ్లీష్/తెలుగు మార్చి, రీలోడ్ చేసి ప్లాన్ ఈ ఫోన్ బ్రౌజర్‌లోనే ఉందో చూడండి. ఈ పేజీలో కెమెరా, ఫైల్ ఎంపిక ఉపయోగించబడవు."),
    ],
    saved: c("One editable plan per selected area, stored in this browser only; it is not synced to shop records. Templates are not AI-generated and do not read live business data.", "ఎంచుకున్న విభాగానికి సవరించగల ఒక ప్లాన్ ఈ బ్రౌజర్‌లోనే సేవ్ అవుతుంది; షాప్ రికార్డులకు సింక్ కాదు. నమూనాలు AIతో రూపొందినవి కావు, లైవ్ వ్యాపార డేటా చదవవు."),
    reload: c("Save, leave the coach, reopen /demo/chemist?coach=true, reload, and confirm the same plan text remains. Delete it and verify it disappears.", "సేవ్ చేసి కోచ్ నుంచి బయటకు వెళ్లి /demo/chemist?coach=true మళ్లీ తెరిచి రీలోడ్ చేయండి; అదే ప్లాన్ ఉందో చూడండి. తొలగించి కనిపించదని నిర్ధారించండి."),
    build: c("Free local-only planning pilot. Uses Android keyboard dictation and device speech synthesis when available. Live AI suggestions, shop data, recurring reminders, camera and files are not built here.", "ఉచిత, ఫోన్‌లోనే ఉండే ప్లానింగ్ పైలట్. అందుబాటులో ఉంటే ఆండ్రాయిడ్ కీబోర్డ్ డిక్టేషన్, ఫోన్ స్పీచ్ సింథసిస్ వాడుతుంది. లైవ్ AI సూచనలు, షాప్ డేటా, పునరావృత రిమైండర్లు, కెమెరా, ఫైళ్లు ఇక్కడ నిర్మించలేదు."),
    blocker: "Not published or phone-verified; device keyboard dictation and Telugu read-aloud vary by phone.",
    owner: "Chemist owner + Codex",
    next: "Publish only after repository checks; then try one plan on the owner's Android and record dictation, TTS, local save/reload and Back results.",
  },
  {
    id: "shared-access", role: "Shared",
    title: c("Guest browsing and shared access", "గెస్ట్ బ్రౌజింగ్, భాగస్వామ్య ప్రవేశం"),
    benefit: c("Explore role screens without being forced into unreliable sign-in.", "నమ్మదగని లాగిన్‌లో చిక్కుకోకుండా పాత్రల స్క్రీన్‌లను చూడండి."),
    routes: [{ href: "/", label: c("Open home", "హోమ్ తెరవండి") }, { href: "/demo", label: c("Open guest demo", "గెస్ట్ డెమో తెరవండి") }],
    steps: [
      c("Open the public home while signed out. Open Guest demo and visit Chemist, Distributor, Patient, Hospital and Doctor.", "లాగిన్ కాకుండా పబ్లిక్ హోమ్ తెరవండి. Guest demo తెరిచి కెమిస్ట్, డిస్ట్రిబ్యూటర్, పేషెంట్, ఆసుపత్రి, డాక్టర్ పేజీలు చూడండి."),
      c("Tap one private feature. Check that sign-in is optional for browsing, returns to the requested page after sign-in, and Back returns to the previous page.", "ఒక ప్రైవేట్ ఫీచర్‌ను నొక్కండి. బ్రౌజింగ్‌కు లాగిన్ తప్పనిసరి కాదని, లాగిన్ తర్వాత అడిగిన పేజీకి తిరిగి వస్తుందని, Back ముందు పేజీకి వెళ్తుందని తనిఖీ చేయండి."),
    ],
    saved: c("Guest demo stays synthetic; no real record is read or created during guest browsing.", "గెస్ట్ డెమోలో నమూనా డేటా మాత్రమే ఉంటుంది; నిజమైన రికార్డు చదవడం లేదా సృష్టించడం జరగదు."),
    reload: c("Reload while signed out and repeat the role browse; confirm the same public routes open.", "లాగిన్ కాకుండా రీలోడ్ చేసి పాత్రల పేజీలు మళ్లీ తెరుచుకుంటాయో చూడండి."),
    build: c("Guest demo and private route gate exist in code; live sign-in delivery and return behavior still need phone checks.", "కోడ్‌లో గెస్ట్ డెమో, ప్రైవేట్ పేజీ గేట్ ఉన్నాయి; లైవ్ లాగిన్, తిరిగి వచ్చే విధానం ఫోన్‌లో తనిఖీ చేయాలి."),
    blocker: "Sign-in email delivery has known owner-side setup limits; guest browsing must remain available.",
    owner: "Product owner + developer",
    next: "Test signed-out browsing first; test a private route only with a disposable account.",
  },
  {
    id: "photo-file-upload", role: "Shared",
    title: c("Photo and file upload", "ఫోటో, ఫైల్ అప్‌లోడ్"),
    benefit: c("Choose camera photos, gallery images or documents in the screen that needs them.", "అవసరమైన స్క్రీన్‌లో కెమెరా ఫోటో, గ్యాలరీ చిత్రం లేదా డాక్యుమెంట్ ఎంచుకోండి."),
    routes: [{ href: "/photo-batch", label: c("Product photos", "ఉత్పత్తి ఫోటోలు") }, { href: "/purchase-invoice", label: c("Purchase bill", "కొనుగోలు బిల్లు") }, { href: "/my-records", label: c("Patient records", "పేషెంట్ రికార్డులు") }],
    steps: [
      c("On Android, open a test upload screen. Try camera capture, gallery selection and a PDF/document separately; cancel one picker and retry.", "ఆండ్రాయిడ్‌లో టెస్ట్ అప్‌లోడ్ స్క్రీన్ తెరవండి. కెమెరా, గ్యాలరీ, PDF/డాక్యుమెంట్ ఒక్కొక్కటిగా ప్రయత్నించి, ఒక ఎంపికను రద్దు చేసి మళ్లీ ప్రయత్నించండి."),
      c("Where batch photos are supported, select three test images. Check each thumbnail, name, progress and completion state.", "బ్యాచ్ ఫోటోలు అనుమతించే చోట మూడు టెస్ట్ చిత్రాలు ఎంచుకోండి. ప్రతి థంబ్‌నెయిల్, పేరు, ప్రోగ్రెస్, పూర్తయిన స్థితి తనిఖీ చేయండి."),
    ],
    saved: c("Only the selected files appear in the intended record; the original file remains available after upload.", "ఎంచుకున్న ఫైళ్లు సరైన రికార్డులోనే కనిపిస్తాయి; అప్‌లోడ్ తర్వాత అసలు ఫైల్ అందుబాటులో ఉంటుంది."),
    reload: c("Reopen the record after navigation and reload; confirm its file list is unchanged and no duplicate upload appeared.", "నావిగేషన్ తర్వాత రికార్డు మళ్లీ తెరిచి రీలోడ్ చేయండి; ఫైళ్లు మారలేదని, డూప్లికేట్ అప్‌లోడ్ లేదని చూడండి."),
    build: c("Camera, gallery and document-picker paths exist on several screens; phone permissions and format coverage are unverified.", "కొన్ని స్క్రీన్‌లలో కెమెరా, గ్యాలరీ, డాక్యుమెంట్ ఎంపిక ఉన్నాయి; ఫోన్ అనుమతులు, ఫైల్ ఫార్మాట్‌లు ఇంకా ధృవీకరించలేదు."),
    blocker: "Test with non-sensitive files and disposable accounts only.",
    owner: "Developer + QA",
    next: "Record supported types, camera result, cancel/retry result and exact screen route.",
  },
  {
    id: "saved-drafts", role: "Shared",
    title: c("Saved drafts", "సేవ్ చేసిన డ్రాఫ్ట్‌లు"),
    benefit: c("Resume an unfinished sale or upload without re-entering its details.", "పూర్తికాని అమ్మకం లేదా అప్‌లోడ్‌ను వివరాలు మళ్లీ నమోదు చేయకుండా కొనసాగించండి."),
    routes: [{ href: "/sales-bill", label: c("Sales slip drafts", "సేల్స్ స్లిప్ డ్రాఫ్ట్‌లు") }, { href: "/purchase-invoice", label: c("Invoice drafts", "ఇన్వాయిస్ డ్రాఫ్ట్‌లు") }],
    steps: [
      c("Start a test sales slip or purchase capture. Enter one detail and select a test file. Use Save details if shown, then leave the screen.", "టెస్ట్ సేల్స్ స్లిప్ లేదా కొనుగోలు క్యాప్చర్ ప్రారంభించండి. ఒక వివరాన్ని నమోదు చేసి టెస్ట్ ఫైల్ ఎంచుకోండి. కనిపిస్తే Save details నొక్కి పేజీ నుంచి బయటకు వెళ్లండి."),
      c("Return to the same screen, open History/Drafts and resume the item. Check that the saved values are still present.", "అదే స్క్రీన్‌కు తిరిగి వచ్చి History/Drafts తెరిచి అంశాన్ని కొనసాగించండి. సేవ్ చేసిన వివరాలు ఉన్నాయో చూడండి."),
    ],
    saved: c("One draft reopens with its typed details and chosen files; it is not yet counted as a completed sale or stock update.", "టైప్ చేసిన వివరాలు, ఫైళ్లతో ఒక డ్రాఫ్ట్ మళ్లీ తెరుచుకుంటుంది; అది పూర్తయిన అమ్మకం లేదా స్టాక్ అప్‌డేట్‌గా పరిగణించబడదు."),
    reload: c("Navigate away, reopen and reload before confirming. Verify no values disappeared and no duplicate draft was created.", "నిర్ధారించే ముందు బయటకు వెళ్లి, మళ్లీ తెరిచి రీలోడ్ చేయండి. వివరాలు పోవలేదని, డూప్లికేట్ డ్రాఫ్ట్ లేదని చూడండి."),
    build: c("Capture draft recovery exists in code; the real-device interruption and resume path is pending.", "కోడ్‌లో క్యాప్చర్ డ్రాఫ్ట్ రికవరీ ఉంది; ఫోన్‌లో అంతరాయం తర్వాత కొనసాగించడం ఇంకా తనిఖీ కాలేదు."),
    blocker: "Test account needed; never use real customer details.",
    owner: "Developer + QA",
    next: "Interrupt one test draft, return to the feature and record what was restored.",
  },
  {
    id: "reliable-retrieval", role: "Shared",
    title: c("Reliable record retrieval", "రికార్డులను తిరిగి కనుగొనడం"),
    benefit: c("Find a saved sale, bill or order after leaving the screen.", "స్క్రీన్‌ను వదిలిన తర్వాత సేవ్ చేసిన అమ్మకం, బిల్లు లేదా ఆర్డర్‌ను కనుగొనండి."),
    routes: [{ href: "/sales-bill", label: c("Sales history", "అమ్మకాల చరిత్ర") }, { href: "/orders?task=orders", label: c("Orders", "ఆర్డర్లు") }, { href: "/orders?task=dues", label: c("Bills and dues", "బిల్లులు, బాకీలు") }],
    steps: [
      c("Save one test record with a unique test label/reference. Return to home, reopen its list and search or filter by the available date/name fields.", "ప్రత్యేకమైన టెస్ట్ లేబుల్/రిఫరెన్స్‌తో ఒక రికార్డు సేవ్ చేయండి. హోమ్‌కు వెళ్లి జాబితా మళ్లీ తెరిచి తేదీ/పేరు ద్వారా వెతకండి."),
      c("Open the result, return to its list and reopen it once more.", "ఫలితాన్ని తెరిచి జాబితాకు తిరిగి వచ్చి మళ్లీ ఒకసారి తెరవండి."),
    ],
    saved: c("The same record appears once, with matching key fields and its attached file.", "అదే రికార్డు ఒక్కసారి కనిపించి, కీలక వివరాలు, జతచేసిన ఫైల్ సరిపోవాలి."),
    reload: c("Reload or close/reopen the app; repeat the search and compare the saved fields.", "యాప్ రీలోడ్ లేదా మూసి/మళ్లీ తెరిచి వెతికి సేవ్ చేసిన వివరాలు పోల్చండి."),
    build: c("History and list screens exist; complete live retrieval and duplicate prevention are not certified.", "హిస్టరీ, జాబితా స్క్రీన్‌లు ఉన్నాయి; లైవ్ రిట్రీవల్, డూప్లికేట్ నిరోధం ఇంకా ధృవీకరించలేదు."),
    blocker: "Use a test label that contains no patient or business secrets.",
    owner: "Developer + QA",
    next: "Record the route, search term and reopened result without copying private record data.",
  },
  {
    id: "chemist-stock", role: "Chemist",
    title: c("Stock and shelf records", "స్టాక్, షెల్ఫ్ రికార్డులు"),
    benefit: c("Find and review the right product, batch and quantity.", "సరైన ఉత్పత్తి, బ్యాచ్, పరిమాణాన్ని కనుగొని తనిఖీ చేయండి."),
    routes: [{ href: "/shop-stock", label: c("Add or find stock", "స్టాక్ చేర్చు / వెతుకు") }, { href: "/stock-records", label: c("Stock records", "స్టాక్ రికార్డులు") }, { href: "/stock-book", label: c("Daily stock book", "రోజువారీ స్టాక్ బుక్") }],
    steps: [
      c("Use a test chemist shop. Add one test product or open a known test item. Check name, batch and quantity; save or confirm only after reviewing the details.", "టెస్ట్ కెమిస్ట్ షాప్ వాడండి. ఒక టెస్ట్ ఉత్పత్తి చేర్చండి లేదా టెస్ట్ వస్తువును తెరవండి. పేరు, బ్యాచ్, పరిమాణం చూసి వివరాలు తనిఖీ చేసిన తర్వాతే సేవ్/నిర్ధారించండి."),
      c("Return to Stock records, search the item and open it.", "Stock records‌కు తిరిగి వెళ్లి వస్తువును వెతికి తెరవండి."),
    ],
    saved: c("Product, batch and quantity appear once in the correct shop; unconfirmed photo drafts do not silently become stock.", "సరైన షాప్‌లో ఉత్పత్తి, బ్యాచ్, పరిమాణం ఒక్కసారి కనిపిస్తాయి; నిర్ధారించని ఫోటో డ్రాఫ్ట్ నిశ్శబ్దంగా స్టాక్‌గా మారదు."),
    reload: c("Reload the stock list and compare the same batch and quantity. Check the movement history when available.", "స్టాక్ జాబితా రీలోడ్ చేసి అదే బ్యాచ్, పరిమాణం పోల్చండి. అందుబాటులో ఉంటే కదలికల చరిత్ర చూడండి."),
    build: c("Stock capture and reports exist in code; live save, refresh and large-shop completeness still need acceptance.", "కోడ్‌లో స్టాక్ క్యాప్చర్, రిపోర్టులు ఉన్నాయి; లైవ్ సేవ్, రిఫ్రెష్, పెద్ద షాప్ పూర్తి జాబితా ఇంకా తనిఖీ చేయాలి."),
    blocker: "Use one test shop; the documented stock-movement screen has a 1,000-row cap.",
    owner: "Chemist + developer",
    next: "Run add/search/reopen on the phone; note if a long list reports incomplete results.",
  },
  {
    id: "purchase-invoices", role: "Chemist / Distributor",
    title: c("Invoices and bill copies", "ఇన్వాయిస్‌లు, బిల్లు కాపీలు"),
    benefit: c("Keep a purchase bill attached to the correct supplier transaction.", "కొనుగోలు బిల్లును సరైన సరఫరాదారు లావాదేవీకి జతచేయండి."),
    routes: [{ href: "/purchase-invoice", label: c("Chemist purchase bill", "కెమిస్ట్ కొనుగోలు బిల్లు") }, { href: "/orders?task=bills", label: c("Distributor bill copy", "డిస్ట్రిబ్యూటర్ బిల్లు కాపీ") }],
    steps: [
      c("In a test account, choose a bill image or PDF. Review party, date and amount; correct any reading by hand; save/confirm once.", "టెస్ట్ అకౌంట్‌లో బిల్లు చిత్రం లేదా PDF ఎంచుకోండి. పార్టీ, తేదీ, మొత్తం తనిఖీ చేసి, చదివిన వివరాలు తప్పైతే చేతితో సరిచేసి ఒక్కసారి సేవ్/నిర్ధారించండి."),
      c("Return to invoices, reopen the same bill and view its file.", "ఇన్వాయిస్‌లకు తిరిగి వెళ్లి అదే బిల్లును మళ్లీ తెరిచి ఫైల్ చూడండి."),
    ],
    saved: c("Bill record and original private file are linked to the correct test party and amount.", "బిల్లు రికార్డు, అసలు ప్రైవేట్ ఫైల్ సరైన టెస్ట్ పార్టీ, మొత్తానికి జతగా ఉంటాయి."),
    reload: c("Reload, search by party/date, reopen and compare amount and attachment.", "రీలోడ్ చేసి పార్టీ/తేదీతో వెతికి, మళ్లీ తెరిచి మొత్తం, జతచేసిన ఫైల్ పోల్చండి."),
    build: c("Purchase capture and distributor bill flows exist; phone upload, signed-file access and read-after-write are not live-certified.", "కొనుగోలు క్యాప్చర్, డిస్ట్రిబ్యూటర్ బిల్లు ఫ్లోలు ఉన్నాయి; ఫోన్ అప్‌లోడ్, ప్రైవేట్ ఫైల్ యాక్సెస్, read-after-write లైవ్ ధృవీకరించలేదు."),
    blocker: "Use non-sensitive sample bills and test parties only.",
    owner: "Chemist + Distributor + developer",
    next: "Complete one upload/reopen on Android; record whether image and PDF both work.",
  },
  {
    id: "shortages", role: "Chemist",
    title: c("Shortage list", "కొరత జాబితా"),
    benefit: c("Turn missing items into a clear, reviewable order list.", "లేని వస్తువులను స్పష్టమైన, తనిఖీ చేయగల ఆర్డర్ జాబితాగా మార్చండి."),
    routes: [{ href: "/shortages", label: c("Open shortage list", "కొరత జాబితా తెరవండి") }, { href: "/simple", label: c("Open chemist order screen", "కెమిస్ట్ ఆర్డర్ స్క్రీన్ తెరవండి") }],
    steps: [
      c("Create a test shortage entry or add one line to a test list. Review medicine name and quantity before forwarding.", "టెస్ట్ కొరత ఎంట్రీ సృష్టించండి లేదా టెస్ట్ జాబితాలో ఒక వరుస చేర్చండి. పంపే ముందు మందు పేరు, పరిమాణం తనిఖీ చేయండి."),
      c("Save the list. If sending, send only to the linked test distributor and check its receipt.", "జాబితాను సేవ్ చేయండి. పంపితే, లింక్ చేసిన టెస్ట్ డిస్ట్రిబ్యూటర్‌కే పంపి రసీదు తనిఖీ చేయండి."),
    ],
    saved: c("One shortage line with the selected item, quantity, timestamp and visible follow-up state.", "ఎంచుకున్న వస్తువు, పరిమాణం, సమయం, తదుపరి స్థితితో ఒక కొరత వరుస."),
    reload: c("Return to the list and reload; confirm the line remains once. Confirm delivery only from the test receiver.", "జాబితాకు తిరిగి వెళ్లి రీలోడ్ చేయండి; వరుస ఒక్కసారే ఉందని చూడండి. టెస్ట్ స్వీకర్త నుంచే డెలివరీ నిర్ధారించండి."),
    build: c("Shortage/order routes exist; live photo reading, distributor receipt and delivery need phone acceptance.", "కొరత/ఆర్డర్ రూట్లు ఉన్నాయి; లైవ్ ఫోటో చదవడం, డిస్ట్రిబ్యూటర్ రసీదు, డెలివరీ ఫోన్‌లో తనిఖీ చేయాలి."),
    blocker: "Never send a test shortage to a real distributor or customer.",
    owner: "Chemist + distributor + developer",
    next: "Test one line from saved list to test receiver; record both sides' visible states.",
  },
  {
    id: "trade-orders", role: "Chemist / Distributor",
    title: c("Order, short supply and confirmation", "ఆర్డర్, కొరత సరఫరా, నిర్ధారణ"),
    benefit: c("Let the chemist send a request and the distributor confirm what can be supplied.", "కెమిస్ట్ అభ్యర్థన పంపి, సరఫరా చేయగల పరిమాణాన్ని డిస్ట్రిబ్యూటర్ నిర్ధారించాలి."),
    routes: [{ href: "/simple", label: c("Chemist order", "కెమిస్ట్ ఆర్డర్") }, { href: "/orders?task=orders", label: c("Distributor orders", "డిస్ట్రిబ్యూటర్ ఆర్డర్లు") }],
    steps: [
      c("With linked test chemist/distributor accounts, send one test item and quantity. Open the same order on the distributor account.", "లింక్ చేసిన టెస్ట్ కెమిస్ట్/డిస్ట్రిబ్యూటర్ అకౌంట్‌లతో ఒక టెస్ట్ వస్తువు, పరిమాణం పంపండి. డిస్ట్రిబ్యూటర్ అకౌంట్‌లో అదే ఆర్డర్ తెరవండి."),
      c("Confirm a partial quantity or not available on the distributor side. Return to the chemist side and inspect the confirmation.", "డిస్ట్రిబ్యూటర్ వైపు కొంత పరిమాణం లేదా అందుబాటులో లేదని నిర్ధారించండి. కెమిస్ట్ వైపు తిరిగి నిర్ధారణ చూడండి."),
    ],
    saved: c("One order is visible on both sides with requested, supplied and unavailable quantities; retries do not create a second order.", "అభ్యర్థించిన, సరఫరా చేసిన, లేని పరిమాణాలతో ఒక ఆర్డర్ రెండు వైపులా కనిపిస్తుంది; మళ్లీ ప్రయత్నిస్తే రెండో ఆర్డర్ సృష్టించదు."),
    reload: c("Reload both accounts and reopen the order; compare item, status and quantities.", "రెండు అకౌంట్‌లను రీలోడ్ చేసి ఆర్డర్ మళ్లీ తెరిచి వస్తువు, స్థితి, పరిమాణాలు పోల్చండి."),
    build: c("Order and partial-supply paths exist; a live linked two-account cycle is still pending.", "ఆర్డర్, కొంత సరఫరా పాత్‌లు ఉన్నాయి; లింక్ చేసిన రెండు అకౌంట్‌లతో లైవ్ పరీక్ష ఇంకా పెండింగ్‌లో ఉంది."),
    blocker: "Requires linked disposable test accounts; do not use live customer orders.",
    owner: "Chemist + Distributor",
    next: "Run send → partial confirmation → chemist reopen; attach both screen results.",
  },
  {
    id: "distributor-stock", role: "Distributor",
    title: c("Stock import and private rates", "స్టాక్ దిగుమతి, ప్రైవేట్ ధరలు"),
    benefit: c("Import a stock list and show only the intended availability and rate to linked chemists.", "స్టాక్ జాబితా దిగుమతి చేసి, లింక్ చేసిన కెమిస్ట్‌లకు ఉద్దేశించిన లభ్యత, ధర మాత్రమే చూపండి."),
    routes: [{ href: "/stock-import", label: c("Open stock import", "స్టాక్ దిగుమతి తెరవండి") }, { href: "/orders?task=partners", label: c("Chemist access", "కెమిస్ట్ యాక్సెస్") }],
    steps: [
      c("Download the template. Use a small sample CSV/XLSX with one test product; map columns and inspect the preview before publishing.", "టెంప్లేట్ డౌన్‌లోడ్ చేయండి. ఒక టెస్ట్ ఉత్పత్తితో చిన్న నమూనా CSV/XLSX వాడి, కాలమ్‌లు మ్యాప్ చేసి ప్రచురించే ముందు ప్రివ్యూ చూడండి."),
      c("Set a test private rate and open the result as the linked test chemist.", "టెస్ట్ ప్రైవేట్ ధర సెట్ చేసి లింక్ చేసిన టెస్ట్ కెమిస్ట్‌గా ఫలితం చూడండి."),
    ],
    saved: c("One mapped item and rate are retained for the distributor; the chemist sees only the permitted fields.", "మ్యాప్ చేసిన వస్తువు, ధర డిస్ట్రిబ్యూటర్‌కు నిలుస్తాయి; కెమిస్ట్‌కు అనుమతించిన వివరాలే కనిపిస్తాయి."),
    reload: c("Reload both accounts, search the sample item and compare the distributor value with chemist visibility.", "రెండు అకౌంట్‌లను రీలోడ్ చేసి నమూనా వస్తువును వెతికి డిస్ట్రిబ్యూటర్ విలువ, కెమిస్ట్ వీక్షణ పోల్చండి."),
    build: c("Import and access controls exist in code; representative mobile/desktop spreadsheets and live redaction are unverified.", "కోడ్‌లో దిగుమతి, యాక్సెస్ నియంత్రణలు ఉన్నాయి; నిజమైన మొబైల్/డెస్క్‌టాప్ షీట్‌లు, లైవ్ డేటా పరిమితి ఇంకా ధృవీకరించలేదు."),
    blocker: "Use sample product/rate data; never expose another distributor's private rate.",
    owner: "Distributor + developer",
    next: "Test a small file on phone and desktop; record the visible fields for both accounts.",
  },
  {
    id: "vault", role: "Patient / Chemist",
    title: c("Vault · save and find a document", "వాల్ట్ · డాక్యుమెంట్ సేవ్ చేసి కనుగొనండి"),
    benefit: c("Keep a document private and retrieve it later by a useful label or question.", "డాక్యుమెంట్‌ను ప్రైవేట్‌గా ఉంచి, ఉపయోగకరమైన లేబుల్ లేదా ప్రశ్నతో తిరిగి కనుగొనండి."),
    routes: [{ href: "/vault/documents", label: c("Business documents", "వ్యాపార డాక్యుమెంట్లు") }, { href: "/my-records", label: c("Patient records", "పేషెంట్ రికార్డులు") }, { href: "/vault/ask", label: c("Ask my Vault", "నా వాల్ట్‌ను అడగండి") }],
    steps: [
      c("Use a non-sensitive test document. Choose photo or file, enter a clear test label and save.", "సున్నితమైనది కాని టెస్ట్ డాక్యుమెంట్ వాడండి. ఫోటో లేదా ఫైల్ ఎంచుకుని స్పష్టమైన టెస్ట్ లేబుల్ ఇచ్చి సేవ్ చేయండి."),
      c("Leave the Vault, return and search by that label. Open the item and check the preview.", "వాల్ట్ నుంచి బయటకు వచ్చి తిరిగి వచ్చి ఆ లేబుల్‌తో వెతకండి. అంశం తెరిచి ప్రివ్యూ చూడండి."),
    ],
    saved: c("The test file and its label are visible only in the intended account and reopen after refresh.", "టెస్ట్ ఫైల్, లేబుల్ ఉద్దేశించిన అకౌంట్‌లోనే కనిపించి రిఫ్రెష్ తర్వాత తెరుచుకుంటాయి."),
    reload: c("Reload and repeat the same search. Confirm the signed file opens and a second account cannot access it.", "రీలోడ్ చేసి అదే శోధన మళ్లీ చేయండి. ప్రైవేట్ ఫైల్ తెరుచుకుంటుందని, రెండో అకౌంట్‌కు యాక్సెస్ లేదని చూడండి."),
    build: c("Vault storage and search paths exist; real phone upload/download and two-account privacy are pending.", "వాల్ట్ నిల్వ, శోధన పాత్‌లు ఉన్నాయి; ఫోన్ అప్‌లోడ్/డౌన్‌లోడ్, రెండు అకౌంట్‌ల గోప్యత తనిఖీ పెండింగ్‌లో ఉంది."),
    blocker: "Test files only; do not upload real prescriptions or patient identifiers for this check.",
    owner: "Vault owner + developer",
    next: "Test upload, reload, open and denied access using two test accounts.",
  },
  {
    id: "whatsapp", role: "Shared",
    title: c("WhatsApp link, consent and message state", "వాట్సాప్ లింక్, సమ్మతి, సందేశ స్థితి"),
    benefit: c("Use WhatsApp only after linking and consent, with a visible result for each test message.", "లింక్, సమ్మతి తర్వాతే వాట్సాప్ వాడి, ప్రతి టెస్ట్ సందేశానికి కనిపించే ఫలితం పొందండి."),
    routes: [{ href: "/whatsapp-link", label: c("Open WhatsApp linking", "వాట్సాప్ లింకింగ్ తెరవండి") }],
    steps: [
      c("Review consent and STOP wording. Link only a designated test number. Send one harmless test request and inspect receipt/retry state.", "సమ్మతి, STOP వాక్యాన్ని చదవండి. నిర్ణయించిన టెస్ట్ నంబర్ మాత్రమే లింక్ చేయండి. హానిలేని టెస్ట్ అభ్యర్థన పంపి రసీదు/మళ్లీ ప్రయత్న స్థితి చూడండి."),
      c("Send STOP from the test number, then check that future sends are suppressed until consent is restored.", "టెస్ట్ నంబర్ నుంచి STOP పంపి, సమ్మతి తిరిగి వచ్చే వరకు తదుపరి సందేశాలు ఆగుతున్నాయో చూడండి."),
    ],
    saved: c("Link/consent state and test receipt are visible; duplicate delivery and STOP suppression are handled as designed.", "లింక్/సమ్మతి స్థితి, టెస్ట్ రసీదు కనిపించాలి; డూప్లికేట్ డెలివరీ, STOP ఆపివేత సరిగ్గా ఉండాలి."),
    reload: c("Reload the app and inspect the link and receipt again; do not contact a customer number.", "యాప్ రీలోడ్ చేసి లింక్, రసీదు మళ్లీ చూడండి; కస్టమర్ నంబర్‌కు సంప్రదించవద్దు."),
    build: c("The app has WhatsApp linking work; production number approval, template status and live delivery require external confirmation.", "యాప్‌లో వాట్సాప్ లింకింగ్ పని ఉంది; ప్రొడక్షన్ నంబర్ అనుమతి, టెంప్లేట్, లైవ్ డెలివరీకి బాహ్య నిర్ధారణ అవసరం."),
    blocker: "Use test number only; no customer messages or real orders.",
    owner: "Product owner + messaging developer",
    next: "Confirm test-number readiness, then record send receipt and STOP result.",
  },
  {
    id: "hospital-diet", role: "Hospital / Doctor",
    title: c("Hospital diet plan", "ఆసుపత్రి ఆహార ప్రణాళిక"),
    benefit: c("Offer clinician-reviewed condition guidance with clear limits and language.", "పరిస్థితికి సరిపోయే వైద్యుడు సమీక్షించిన మార్గదర్శకాన్ని స్పష్టమైన పరిమితులు, భాషతో అందించండి."),
    routes: [{ href: "/diet-plan", label: c("Open diet plan", "ఆహార ప్రణాళిక తెరవండి") }],
    steps: [
      c("Open Diet plan as a test doctor/hospital user. Review the diabetes, kidney, low-Hb/pregnancy and heart-health paths using a test profile.", "టెస్ట్ డాక్టర్/ఆసుపత్రి యూజర్‌గా Diet plan తెరవండి. టెస్ట్ ప్రొఫైల్‌తో డయాబెటిస్, కిడ్నీ, తక్కువ Hb/గర్భధారణ, గుండె ఆరోగ్య పాత్‌లు చూడండి."),
      c("Check clinician review, source, language and safety wording before saving or sharing any plan.", "ప్లాన్ సేవ్/షేర్ చేసే ముందు వైద్య సమీక్ష, మూలం, భాష, భద్రతా వాక్యాలు తనిఖీ చేయండి."),
    ],
    saved: c("A saved plan is tied to the intended test profile, has review attribution and does not claim to replace clinical care.", "సేవ్ చేసిన ప్లాన్ సరైన టెస్ట్ ప్రొఫైల్‌కు జతగా ఉండి, సమీక్షకుడిని చూపి, వైద్య సంరక్షణకు బదులని చెప్పదు."),
    reload: c("Reopen the same profile and plan after reload; compare conditions, language and reviewer.", "రీలోడ్ తర్వాత అదే ప్రొఫైల్, ప్లాన్ తెరిచి పరిస్థితులు, భాష, సమీక్షకుడిని పోల్చండి."),
    build: c("Diet-plan route exists; condition content and hospital review must be confirmed before patient use.", "ఆహార ప్రణాళిక రూట్ ఉంది; పేషెంట్ వాడకానికి ముందు కంటెంట్, ఆసుపత్రి సమీక్ష నిర్ధారించాలి."),
    blocker: "Clinical owner must approve content; use test profiles only.",
    owner: "Hospital clinician + product owner",
    next: "Have a clinician review the four condition paths; record the approved content version.",
  },
  {
    id: "doctor-profile", role: "Doctor",
    title: c("Doctor profile and patient guidance", "డాక్టర్ ప్రొఫైల్, పేషెంట్ మార్గదర్శకం"),
    benefit: c("Help patients find accurate doctor details and current clinic notices.", "పేషెంట్‌లు సరైన డాక్టర్ వివరాలు, తాజా క్లినిక్ ప్రకటనలు కనుగొనడంలో సహాయపడండి."),
    routes: [{ href: "/doctors?edit=doctor", label: c("Doctor profile", "డాక్టర్ ప్రొఫైల్") }, { href: "/announcements", label: c("Patient notices", "పేషెంట్ ప్రకటనలు") }],
    steps: [
      c("Use a test doctor account. Review name, clinic, town, phone and timings; save a test profile.", "టెస్ట్ డాక్టర్ అకౌంట్ వాడండి. పేరు, క్లినిక్, పట్టణం, ఫోన్, సమయాలు తనిఖీ చేసి టెస్ట్ ప్రొఫైల్ సేవ్ చేయండి."),
      c("Open the patient-facing listing or notice preview. Verify that only approved public fields are shown.", "పేషెంట్‌లకు కనిపించే జాబితా లేదా ప్రకటన ప్రివ్యూ తెరవండి. ఆమోదించిన పబ్లిక్ వివరాలే కనిపిస్తున్నాయో చూడండి."),
    ],
    saved: c("Profile/notice persists with the correct owner and intended visibility.", "సరైన యజమాని, వీక్షణ పరిమితితో ప్రొఫైల్/ప్రకటన నిలుస్తుంది."),
    reload: c("Reload the editor and patient view; compare the saved fields and visibility.", "ఎడిటర్, పేషెంట్ వీక్షణ రీలోడ్ చేసి సేవ్ చేసిన వివరాలు, వీక్షణ పరిమితి పోల్చండి."),
    build: c("Profile and announcements screens exist; real listing data and role-isolated publishing need acceptance.", "ప్రొఫైల్, ప్రకటన స్క్రీన్‌లు ఉన్నాయి; నిజమైన జాబితా డేటా, పాత్రల ప్రచురణ హద్దులు తనిఖీ చేయాలి."),
    blocker: "Use test profile data; do not publish a false clinic notice to patients.",
    owner: "Doctor / clinic owner",
    next: "Review one profile and one unpublished test notice from doctor and patient views.",
  },
  {
    id: "vital-check", role: "Patient",
    title: c("Vital Check", "వైటల్ చెక్"),
    benefit: c("Show whether a health value is measured, estimated or entered by hand.", "ఆరోగ్య విలువ కొలిచిందా, అంచనా వేసిందా, చేతితో నమోదు చేశారా స్పష్టంగా చూపండి."),
    routes: [{ href: "/my-records?task=health", label: c("Open Vital Check", "వైటల్ చెక్ తెరవండి") }],
    steps: [
      c("Use a patient test account. Review consent. Enter one manual test temperature and inspect the source label and timestamp.", "టెస్ట్ పేషెంట్ అకౌంట్ వాడండి. సమ్మతి చదివి ఒక టెస్ట్ ఉష్ణోగ్రతను చేతితో నమోదు చేసి మూల లేబుల్, సమయం చూడండి."),
      c("If the device offers steps or camera estimates, check permissions and labels; never treat an estimate as a medical-grade measurement.", "పరికరం స్టెప్స్ లేదా కెమెరా అంచనా చూపితే అనుమతులు, లేబుల్‌లు తనిఖీ చేయండి; అంచనాను వైద్య కొలతగా పరిగణించవద్దు."),
    ],
    saved: c("The reading, source type and time appear in the test account's health history.", "టెస్ట్ అకౌంట్ ఆరోగ్య చరిత్రలో విలువ, మూల రకం, సమయం కనిపిస్తాయి."),
    reload: c("Leave the report, reopen it after reload and verify the value and source did not change.", "రిపోర్ట్ నుంచి బయటకు వెళ్లి రీలోడ్ తర్వాత తెరిచి విలువ, మూలం మారలేదని చూడండి."),
    build: c("Vital Check and device-display paths exist; device permissions and source labeling need phone acceptance.", "వైటల్ చెక్, పరికర డిస్‌ప్లే పాత్‌లు ఉన్నాయి; అనుమతులు, మూల లేబుల్ ఫోన్‌లో తనిఖీ చేయాలి."),
    blocker: "Use a test account; no medical-grade claims.",
    owner: "Developer + clinician",
    next: "Test manual entry first, then each enabled device input on a real Android phone.",
  },
  {
    id: "privacy", role: "Shared",
    title: c("Privacy, consent and deletion", "గోప్యత, సమ్మతి, తొలగింపు"),
    benefit: c("Keep records private and make consent and account controls understandable.", "రికార్డులను ప్రైవేట్‌గా ఉంచి సమ్మతి, అకౌంట్ నియంత్రణలు స్పష్టంగా చేయండి."),
    routes: [{ href: "/privacy", label: c("Privacy notice", "గోప్యతా సమాచారం") }, { href: "/delete-account", label: c("Account deletion", "అకౌంట్ తొలగింపు") }],
    steps: [
      c("Open Privacy and read the upload/AI/data sections. Decline optional consent and confirm ordinary browsing still works.", "Privacy తెరిచి అప్‌లోడ్/AI/డేటా భాగాలు చదవండి. ఐచ్ఛిక సమ్మతిని నిరాకరించి సాధారణ బ్రౌజింగ్ కొనసాగుతుందో చూడండి."),
      c("Review export/delete controls only on a disposable test account. Do not submit deletion for a real account.", "ఎగుమతి/తొలగింపు నియంత్రణలను తాత్కాలిక టెస్ట్ అకౌంట్‌లోనే చూడండి. నిజమైన అకౌంట్ తొలగింపు సమర్పించవద్దు."),
    ],
    saved: c("Consent choice is clear; access is scoped to the account; test-account deletion shows its real outcome.", "సమ్మతి స్పష్టంగా ఉంటుంది; యాక్సెస్ అకౌంట్‌కే పరిమితం; టెస్ట్ అకౌంట్ తొలగింపు నిజమైన ఫలితం చూపుతుంది."),
    reload: c("Reload and verify consent and account visibility; use a second test account to confirm denial.", "రీలోడ్ చేసి సమ్మతి, అకౌంట్ వీక్షణ తనిఖీ చేసి, రెండో టెస్ట్ అకౌంట్‌తో నిరాకరణ నిర్ధారించండి."),
    build: c("Privacy and delete-account routes exist; production RLS and account deletion need live, isolated verification.", "గోప్యత, అకౌంట్ తొలగింపు రూట్లు ఉన్నాయి; ప్రొడక్షన్ RLS, తొలగింపును వేరుగా లైవ్‌లో ధృవీకరించాలి."),
    blocker: "Never run deletion against the owner's or a customer account.",
    owner: "Product owner + security reviewer",
    next: "Review consent and denial behavior with two disposable accounts; save only non-sensitive evidence.",
  },
  {
    id: "android-regression", role: "All roles",
    title: c("Final Android and device regression", "చివరి ఆండ్రాయిడ్, పరికర రిగ్రెషన్"),
    benefit: c("Confirm the published journeys work on the actual phone before calling them complete.", "పూర్తయినట్లు చెప్పే ముందు ప్రచురించిన ఫ్లోలు నిజమైన ఫోన్‌లో పనిచేస్తున్నాయో నిర్ధారించండి."),
    routes: [{ href: "/", label: c("Published app home", "ప్రచురించిన యాప్ హోమ్") }, { href: "/feature-checks", label: c("This acceptance page", "ఈ అంగీకార పేజీ") }],
    steps: [
      c("On the target Android phone, open the published app. Repeat Sales slip, one photo/file upload, saved draft, retrieval, Back and English/Telugu checks.", "లక్ష్య ఆండ్రాయిడ్ ఫోన్‌లో ప్రచురించిన యాప్ తెరవండి. సేల్స్ స్లిప్, ఫోటో/ఫైల్ అప్‌లోడ్, డ్రాఫ్ట్, రిట్రీవల్, Back, ఇంగ్లీష్/తెలుగు తనిఖీలు మళ్లీ చేయండి."),
      c("Check camera permission, gallery/PDF picker, weak network, app reload and screen width. Record phone model, Android version, date and screenshots.", "కెమెరా అనుమతి, గ్యాలరీ/PDF ఎంపిక, బలహీన నెట్‌వర్క్, యాప్ రీలోడ్, స్క్రీన్ వెడల్పు తనిఖీ చేయండి. ఫోన్ మోడల్, ఆండ్రాయిడ్ వెర్షన్, తేదీ, స్క్రీన్‌షాట్‌లు నమోదు చేయండి."),
    ],
    saved: c("Each record remains retrievable after reload; no clipped control, dead end or duplicate operation is found.", "రీలోడ్ తర్వాత ప్రతి రికార్డు దొరుకుతుంది; కట్ అయిన కంట్రోల్, డెడ్ ఎండ్, డూప్లికేట్ చర్య ఉండదు."),
    reload: c("Close and reopen the Android app, then repeat the saved-record checks; compare evidence by build/version.", "ఆండ్రాయిడ్ యాప్ మూసి మళ్లీ తెరిచి సేవ్ రికార్డు తనిఖీలు మళ్లీ చేయండి; బిల్డ్/వెర్షన్ ఆధారంగా సాక్ష్యాలు పోల్చండి."),
    build: c("The Android shell exists; final device regression is not complete until these phone checks are recorded.", "ఆండ్రాయిడ్ షెల్ ఉంది; ఈ ఫోన్ తనిఖీలు నమోదు అయ్యేవరకు చివరి రిగ్రెషన్ పూర్తి కాదు."),
    blocker: "Requires the actual target phone and test accounts; cloud preview is not phone verification.",
    owner: "Product owner + QA + each feature owner",
    next: "Run only after the individual feature checks; attach dated screenshots or short observations.",
  },
];
const emptyPhone: Record<PhoneCheck, boolean> = { reload: false, language: false, camera: false, files: false, back: false };
const emptyRecord = (): RecordState => ({
  status: "Unchecked", blocker: "", evidence: "", device: "", codeTests: "",
  phone: { ...emptyPhone },
});
const phoneKeys = Object.keys(phoneLabels) as PhoneCheck[];
const roleTabs = ["All", "Chemist", "Distributor", "Patient", "Hospital", "Doctor", "Shared", "All roles"] as const;
const roleTe: Record<string, string> = {
  All: "అన్నీ", Chemist: "కెమిస్ట్", Distributor: "డిస్ట్రిబ్యూటర్", Patient: "పేషెంట్",
  Hospital: "ఆసుపత్రి", Doctor: "డాక్టర్", Shared: "భాగస్వామ్యం", "All roles": "అన్ని పాత్రలు",
};
function weekKey(date: Date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return [monday.getFullYear(), String(monday.getMonth() + 1).padStart(2, "0"), String(monday.getDate()).padStart(2, "0")].join("-");
}
function ReviewBoard() {
  const [week, setWeek] = useState("");
  const [records, setRecords] = useState<Record<string, RecordState>>({});
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<string>("All");
  const [status, setStatus] = useState<string>("All");
  const [query, setQuery] = useState("");
  useEffect(() => setWeek(weekKey(new Date())), []);
  const storageKey = week ? "rxf-feature-acceptance-" + week : "";
  useEffect(() => {
    if (!storageKey) return;
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || "{}") as Record<string, RecordState>;
      setRecords(parsed && typeof parsed === "object" ? parsed : {});
    } catch {
      setRecords({});
    }
    setReady(true);
  }, [storageKey]);
  useEffect(() => {
    if (!ready || !storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch { /* Storage may be disabled. */ }
  }, [ready, storageKey, records]);
  const visible = useMemo(() => items.filter((item) => {
    const matchesRole = role === "All" || role === "All roles" || item.role.split(" / ").includes(role) || item.role === "All roles" || item.role === "Shared" && role === "Shared";
    const current = records[item.id]?.status ?? "Unchecked";
    const matchesStatus = status === "All" || current === status;
    const haystack = [item.title.en, item.title.te, item.role, item.benefit.en, item.owner].join(" ").toLowerCase();
    return matchesRole && matchesStatus && (!query || haystack.includes(query.toLowerCase()));
  }), [role, status, query, records]);
  const verified = items.filter((item) => records[item.id]?.status === "Verified live").length;
  function update(id: string, patch: Partial<RecordState>) {
    setRecords((all) => {
      const current = all[id] ?? emptyRecord();
      return { ...all, [id]: { ...current, ...patch, phone: { ...current.phone, ...(patch.phone ?? {}) } } };
    });
  }
  function exportReview() {
    const rows = [["Role", "Feature", "Status", "Route", "Build note", "Code and tests", "Phone", "Blocker", "Owner", "Next action", "Evidence"]];
    for (const item of items) {
      const r = records[item.id] ?? emptyRecord();
      const phone = phoneKeys.map((key) => (r.phone?.[key] ? "checked: " : "unchecked: ") + phoneLabels[key].en).join("; ");
      rows.push([item.role, item.title.en, r.status, item.routes.map((x) => x.href).join(" | "), item.build.en, r.codeTests, phone, r.blocker || item.blocker, item.owner, item.next, r.evidence]);
    }
    const csv = rows.map((row) => row.map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"').join(",")).join("\n");
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    anchor.download = "rx-fingertip-weekly-acceptance-" + week + ".csv";
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  }
  return <section aria-labelledby="finish-title" className="space-y-4 rounded-2xl border-2 border-primary/20 bg-background p-3 sm:p-5">
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wide text-primary">Rx Fingertip · Weekly acceptance</p>
      <h2 id="finish-title" className="text-2xl font-bold text-primary">Finish and verify / పూర్తి చేసి ధృవీకరించండి</h2>
      <p className="text-sm text-muted-foreground">Each feature starts Unchecked. Code and automated-test notes stay separate from phone checks. Guest browsing stays open; private actions may ask for optional sign-in.</p>
      <p className="rounded-xl border border-accent bg-accent/20 p-3 text-sm font-semibold">Review week {week || "…"} · {verified} / {items.length} verified live · Notes save in this browser only. Do not enter patient names, phone numbers or private records.</p>
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Role view">
      {roleTabs.map((value) => <button key={value} type="button" onClick={() => setRole(value)} className={"min-h-11 rounded-full border px-3 text-sm font-semibold " + (role === value ? "bg-primary text-primary-foreground" : "bg-background")}>{value === "All" ? "All views" : value} · {roleTe[value]}</button>)}
    </div>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
      <label className="space-y-1 text-sm font-semibold">Find a feature / ఫీచర్ వెతకండి
        <input className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <label className="space-y-1 text-sm font-semibold">Status / స్థితి
        <select className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All / అన్నీ</option>
          {statuses.map((value) => <option key={value} value={value}>{value} · {statusTe[value]}</option>)}
        </select>
      </label>
      <button type="button" onClick={exportReview} disabled={!ready} className="min-h-12 self-end rounded-lg border-2 border-primary px-4 font-bold text-primary disabled:opacity-50">Export this week / ఈ వారం ఎగుమతి</button>
    </div>
    <div className="space-y-3">
      {visible.map((item) => {
        const current = records[item.id] ?? emptyRecord();
        const canVerify = current.status === "Published" && phoneKeys.every((key) => !!current.phone?.[key]) && !!current.device.trim() && !!current.evidence.trim();
        const isUnbuilt = /unbuilt|not built/i.test(item.build.en);
        return <details key={item.id} id={"accept-" + item.id} open={item.id === "sales-slip" && role === "All" && !query} className="scroll-mt-24 rounded-xl border p-3">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span><span className="font-bold">{item.role} · {item.title.en}</span><span className="block text-sm text-muted-foreground">{item.title.te}</span></span>
            <span className="shrink-0 rounded-full bg-accent/30 px-3 py-1 text-xs font-bold">{current.status} · {statusTe[current.status]}</span>
          </summary>
          <div className="mt-3 space-y-3 border-t pt-3">
            <p><b>Benefit / ప్రయోజనం:</b> {item.benefit.en}<br/><span className="text-muted-foreground">{item.benefit.te}</span></p>
            <div className="space-y-1">
              <p className="font-bold">Open this feature / ఈ ఫీచర్ తెరవండి</p>
              <div className="flex flex-wrap gap-2">{item.routes.map((route) => <a key={route.href} href={route.href} className="inline-flex min-h-12 items-center rounded-lg bg-primary px-3 font-bold text-primary-foreground">{route.label.en} · {route.label.te}</a>)}</div>
              <p className="break-all text-xs text-muted-foreground">{item.routes.map((route) => route.href).join(" · ")}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <section className="rounded-lg bg-muted/40 p-3"><h3 className="font-bold">Phone steps / ఫోన్‌లో దశలు</h3><ol className="mt-2 list-decimal space-y-2 pl-5">{item.steps.map((step, index) => <li key={index}>{step.en}<span className="block text-muted-foreground">{step.te}</span></li>)}</ol></section>
              <section className="space-y-3 rounded-lg bg-muted/40 p-3"><div><h3 className="font-bold">Expected saved result / సేవ్ ఫలితం</h3><p>{item.saved.en}<span className="block text-muted-foreground">{item.saved.te}</span></p></div><div><h3 className="font-bold">Read-after-write / reload</h3><p>{item.reload.en}<span className="block text-muted-foreground">{item.reload.te}</span></p></div><div className={"rounded-md border p-2 text-sm " + (isUnbuilt ? "border-destructive/40 bg-destructive/5" : "border-border")}><b>Build state / నిర్మాణ స్థితి:</b> {isUnbuilt ? "Explicitly unbuilt / ఇంకా నిర్మించలేదు." : "Implementation present or needs inspection; this is not live verification."}<p>{item.build.en}<span className="block text-muted-foreground">{item.build.te}</span></p></div></section>
            </div>
            <section className="space-y-2 rounded-lg border p-3">
              <h3 className="font-bold">Phone checks / ఫోన్ తనిఖీలు</h3>
              <p className="text-sm text-muted-foreground">Complete only on the published product using a real phone. Camera and file checks can be noted as not applicable in the evidence field when the feature has no picker.</p>
              <div className="grid gap-2 sm:grid-cols-2">{phoneKeys.map((key) => <label key={key} className="flex min-h-11 items-start gap-2 rounded-md border p-2"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={!!current.phone?.[key]} onChange={(e) => update(item.id, { phone: { ...current.phone, [key]: e.target.checked } })}/><span>{phoneLabels[key].en}<span className="block text-sm text-muted-foreground">{phoneLabels[key].te}</span></span></label>)}</div>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="space-y-1 text-sm font-semibold">Phone model · Android version · date / ఫోన్, వెర్షన్, తేదీ
                  <input className="min-h-11 w-full rounded-lg border px-3" value={current.device} onChange={(e) => update(item.id, { device: e.target.value })} placeholder="e.g., Android phone · version · date"/>
                </label>
                <label className="space-y-1 text-sm font-semibold">Screenshot or note evidence / స్క్రీన్‌షాట్ లేదా గమనిక
                  <textarea className="min-h-20 w-full rounded-lg border p-3" value={current.evidence} onChange={(e) => update(item.id, { evidence: e.target.value })} placeholder="Filename or short observation; no private data"/>
                </label>
              </div>
            </section>
            <section className="grid gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-semibold">Code and automated tests (separate) / కోడ్, ఆటోమేటెడ్ పరీక్షలు (వేరు)
                <textarea className="min-h-16 w-full rounded-lg border p-3" value={current.codeTests} onChange={(e) => update(item.id, { codeTests: e.target.value })} placeholder="PR/commit, test command and result"/>
              </label>
              <label className="space-y-1 text-sm font-semibold">Blocker / అడ్డంకి
                <textarea className="min-h-16 w-full rounded-lg border p-3" value={current.blocker || item.blocker} onChange={(e) => update(item.id, { blocker: e.target.value })}/>
              </label>
              <div className="rounded-lg border p-3 text-sm"><b>Owner / బాధ్యత:</b> {item.owner}</div>
              <div className="rounded-lg border p-3 text-sm"><b>Next action / తదుపరి చర్య:</b> {item.next}</div>
            </section>
            <label className="block space-y-1 text-sm font-semibold">Acceptance status / అంగీకార స్థితి
              <select className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 sm:max-w-sm" value={current.status} onChange={(e) => update(item.id, { status: e.target.value as Status })}>
                {statuses.map((value) => <option key={value} value={value} disabled={value === "Verified live" && !canVerify}>{value} · {statusTe[value]}</option>)}
              </select>
            </label>
            {current.status === "Published" && !canVerify && <p className="text-sm font-semibold text-muted-foreground">Verified live unlocks after all phone checks, device/date and evidence are recorded. / ఫోన్ తనిఖీలు, పరికరం/తేదీ, సాక్ష్యం నమోదు చేసిన తర్వాతే ప్రత్యక్ష ధృవీకరణ ఎంచుకోండి.</p>}
            <p className="text-xs text-muted-foreground">Close only after the published route is checked on a real phone and evidence is recorded. / ప్రచురించిన రూట్‌ను నిజమైన ఫోన్‌లో తనిఖీ చేసి సాక్ష్యం నమోదు చేసిన తర్వాతే మూసివేయండి.</p>
          </div>
        </details>;
      })}
      {visible.length === 0 && <p className="rounded-lg border p-4 text-center">No matching features / సరిపడే ఫీచర్ లేదు</p>}
    </div>
  </section>;
}
export { ReviewBoard };
