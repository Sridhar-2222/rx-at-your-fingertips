type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const audioUi = {
  title: p("Audio help", "వాయిస్ సహాయం"),
  listen: p("Tell me how", "ఎలా చేయాలో చెప్పండి"),
  speak: p("Let me speak", "నేను చెప్తాను"),
  listening: p("Listening… tap Stop when done", "వింటున్నాను… పూర్తయితే ఆపండి"),
  stop: p("Stop audio", "వాయిస్ ఆపండి"),
  confirm: p("Do this", "ఈ పని చేయండి"),
  cancel: p("Cancel", "వద్దు"),
  check: p("Check before continuing:", "కొనసాగించే ముందు సరిచూడండి:"),
  start: p("Say a button name, or a field name followed by its value. Check the result before saving.", "బటన్ పేరు చెప్పండి. లేదా ఖాళీ పేరు, దాని వివరాలు చెప్పండి. సేవ్ చేసే ముందు సరిచూడండి."),
  noVoice: p("This browser cannot take voice input. You can still listen to the steps or type.", "ఈ బ్రౌజర్‌లో వాయిస్ నమోదు లేదు. సూచనలు వినవచ్చు లేదా టైప్ చేయవచ్చు."),
  noSound: p("Audio could not play. Read the steps below, or try the other language.", "వాయిస్ వినిపించలేదు. కింది సూచనలు చదవండి లేదా మరో భాష ప్రయత్నించండి."),
  denied: p("Microphone did not start. Check the browser's microphone permission, or type instead.", "మైక్ ప్రారంభం కాలేదు. బ్రౌజర్ మైక్ అనుమతి చూడండి లేదా టైప్ చేయండి."),
  unclear: p("I could not match that to one field or button. Say its full name, or tap it.", "ఒక ఖాళీ లేదా బటన్‌తో సరిపోలలేదు. దాని పూర్తి పేరు చెప్పండి లేదా నొక్కండి."),
  filled: p("Entered in {field}. Please check it before saving.", "{field}లో నమోదు చేశాను. సేవ్ చేసే ముందు సరిచూడండి."),
  changed: p("The page changed. Choose the action again.", "పేజీ మారింది. పనిని మళ్ళీ ఎంచుకోండి."),
  browser: p("Voice uses your browser's speech service. No recording is saved by Fingertip. Passwords and sign-in codes stay manual.", "వాయిస్ మీ బ్రౌజర్ స్పీచ్ సేవ వాడుతుంది. Fingertip ఆడియోను దాచదు. పాస్‌వర్డ్, లాగిన్ కోడ్ చేతితో నమోదు చేయండి."),
  next: p("Available buttons", "ఇక్కడి బటన్లు"),
};

const HOME = p("Choose the benefit you need. Open its button, then choose your task. Use Back to return, or Home to start again.", "మీకు కావలసిన ప్రయోజనం బటన్ నొక్కండి. తర్వాత మీ పని ఎంచుకోండి. వెనక్కి వెళ్లడానికి Back, మొదటికి Home వాడండి.");
const DEFAULT = p("Choose the task on this page. Enter the requested details or choose a photo or file. Check the details, then use the page's save or send button. Wait for the result; if it fails, retry. Back and Home help you return.", "ఈ పేజీలో మీ పని ఎంచుకోండి. అడిగిన వివరాలు నమోదు చేయండి లేదా ఫోటో, ఫైల్ ఎంచుకోండి. వివరాలు సరిచూసి సేవ్ లేదా పంపే బటన్ నొక్కండి. ఫలితం కోసం వేచి ఉండండి. విఫలమైతే మళ్ళీ ప్రయత్నించండి. Back, Homeతో తిరిగి వెళ్లవచ్చు.");
const PHOTO = p("Choose your shop. Take a clear photo, or choose one from your phone. Check every reading, correct unclear details, and confirm only when they match the product or bill. A photo alone does not confirm stock.", "మీ షాప్ ఎంచుకోండి. స్పష్టమైన ఫోటో తీయండి లేదా ఫోన్ నుండి ఎంచుకోండి. చదివిన ప్రతి వివరాన్ని సరిచూసి, తప్పులు సవరించండి. ఉత్పత్తి లేదా బిల్లుతో సరిపోలితేనే నిర్ధారించండి. ఫోటో ఒక్కటే స్టాక్‌ను నిర్ధారించదు.");
const GUIDES: Record<string, T> = {
  "/business-app": p("Open your business and choose one benefit: customers, orders, bills, payments or papers. Enter the details for that job. Check the customer, amount and business before confirming. Open the saved result to check it.", "మీ వ్యాపారం తెరిచి కస్టమర్లు, ఆర్డర్లు, బిల్లులు, చెల్లింపులు లేదా పత్రాలు ఎంచుకోండి. ఆ పనికి వివరాలు నమోదు చేయండి. నిర్ధారించే ముందు కస్టమర్, మొత్తం, వ్యాపారం సరిచూడండి. దాచిన ఫలితం తెరిచి తనిఖీ చేయండి."),
  "/customer-app": p("Choose the business you joined. Open your orders, account or papers. To order, enter what you need and check it before sending. Check the price and business before accepting a quote.", "మీరు చేరిన వ్యాపారం ఎంచుకోండి. ఆర్డర్లు, ఖాతా లేదా పత్రాలు తెరవండి. ఆర్డర్ కోసం కావలసింది నమోదు చేసి సరిచూసి పంపండి. ధర ప్రతిపాదన అంగీకరించే ముందు ధర, వ్యాపారం సరిచూడండి."),
  "/vault": p("Choose Customer Bharose Store, Business Bharose Store or Patient Bharose Store. Each opens its own saved information. Open only the part you need, then choose save or find.", "కస్టమర్ భరోసే స్టోర్, బిజినెస్ భరోసే స్టోర్ లేదా పేషెంట్ భరోసే స్టోర్ ఎంచుకోండి. ప్రతి దానిలో దాచిన సమాచారం ఉంటుంది. కావలసిన భాగం తెరిచి దాచడం లేదా వెతకడం ఎంచుకోండి."),
  "/vault/saved": p("Search your saved papers, links or notes. To add something, choose a photo or file, or paste a link. Choose its category and save. Files kept on this phone need your own backup.", "దాచిన పత్రాలు, లింకులు లేదా నోట్స్ వెతకండి. కొత్తది చేర్చడానికి ఫోటో, ఫైల్ ఎంచుకోండి లేదా లింక్ పేస్ట్ చేయండి. విభాగం ఎంచుకుని దాచండి. ఫోన్‌లోనే ఉన్న ఫైళ్లకు మీ బ్యాకప్ అవసరం."),
  "/stock-records": p("Choose the shop and search for a medicine or expiry period. Open a result to check batch, expiry and quantity against the actual pack. Correct only details you have checked.", "షాప్ ఎంచుకుని మందు లేదా గడువు కాలం వెతకండి. ఫలితం తెరిచి బ్యాచ్, గడువు, పరిమాణం నిజమైన ప్యాక్‌తో సరిచూడండి. తనిఖీ చేసిన వివరాలే సవరించండి."),
  "/gst-invoice": p("Choose the business and customer. Add the items, quantities and prices. Check taxes and the total against your records. Save a draft, or use the authorised posting step after review.", "వ్యాపారం, కస్టమర్ ఎంచుకోండి. వస్తువులు, పరిమాణాలు, ధరలు చేర్చండి. పన్ను, మొత్తం రికార్డుతో సరిచూడండి. డ్రాఫ్ట్ దాచండి లేదా తనిఖీ తర్వాత అనుమతించిన నిర్ధారణ చేయండి."),
  "/gst-purchase": p("Choose the business and supplier. Add the purchase bill and check every extracted item, quantity, price and tax against the paper. Save the draft. Confirm posting only after checking the full bill.", "వ్యాపారం, సరఫరాదారు ఎంచుకోండి. కొనుగోలు బిల్లు చేర్చి ప్రతి వస్తువు, పరిమాణం, ధర, పన్ను కాగితంతో సరిచూడండి. డ్రాఫ్ట్ దాచండి. పూర్తి బిల్లు సరిచూసిన తర్వాతే నిర్ధారించండి."),
  "/auth": p("Choose Email code or Password. Enter your own email. For email sign-in, request the email and use its newest link or code. Keep passwords and codes private and type them yourself.", "ఈమెయిల్ కోడ్ లేదా పాస్‌వర్డ్ ఎంచుకోండి. మీ ఈమెయిల్ నమోదు చేయండి. ఈమెయిల్ లాగిన్ కోసం తాజా లింక్ లేదా కోడ్ వాడండి. పాస్‌వర్డ్, కోడ్ రహస్యంగా ఉంచి చేతితో టైప్ చేయండి."),
  "/shortages": p("Add the missing medicine names and quantities. You may add several from a list or file. Check the list before sending an order to a linked distributor.", "లేని మందుల పేర్లు, పరిమాణాలు చేర్చండి. జాబితా లేదా ఫైల్ నుండి చాలా పేర్లు చేర్చవచ్చు. లింక్ అయిన డిస్ట్రిబ్యూటర్‌కు ఆర్డర్ పంపే ముందు సరిచూడండి."),
  "/orders": p("Choose one job: send an order, track orders and bills, see dues, handle returns, or connect shops. For a new order choose the supplier, add names and quantities, check the summary, then send. The page shows the result.", "ఒక పని ఎంచుకోండి: ఆర్డర్ పంపడం, ఆర్డర్లు బిల్లులు చూడడం, బాకీలు, రిటర్న్‌లు లేదా షాపులను కలపడం. కొత్త ఆర్డర్‌కు సరఫరాదారు ఎంచుకుని, పేర్లు పరిమాణాలు చేర్చి, సారాంశం సరిచూసి పంపండి. పేజీలో ఫలితం చూడండి."),
  "/my-records": p("Choose saved reports, health readings, or refill reminders. For a report choose a photo or file and save it. For health readings enter what was measured and check it. For refills enter the medicine and refill dates. Saving a reminder does not prove a WhatsApp message was delivered.", "దాచిన రిపోర్టులు, ఆరోగ్య నమోదు లేదా మందుల గుర్తుచేతలు ఎంచుకోండి. రిపోర్టు కోసం ఫోటో లేదా ఫైల్ ఎంచుకుని దాచండి. ఆరోగ్య నమోదుకు కొలిచిన వివరాలు సరిచూడండి. మందుల గుర్తుకు మందు, తేదీలు నమోదు చేయండి. గుర్తు దాచడం అంటే వాట్సాప్ సందేశం అందిందని కాదు."),
  "/patient-register": p("Find an existing patient or add a new one with consent. Speak or enter the details you know. Check the name and phone before saving. Open a patient's record for the next task.", "అనుమతితో ఉన్న పేషెంట్‌ను వెతకండి లేదా కొత్తగా చేర్చండి. తెలిసిన వివరాలు చెప్పండి లేదా రాయండి. సేవ్ చేసే ముందు పేరు, ఫోన్ సరిచూడండి. తదుపరి పనికి పేషెంట్ రికార్డు తెరవండి."),
  "/stock-import": p("Choose the stock file from your phone. Match the columns, review the preview and errors, then publish only the checked stock. Correct the file and retry if an error is shown.", "ఫోన్ నుండి సరుకు ఫైల్ ఎంచుకోండి. కాలమ్‌లు సరిపోల్చి, ప్రివ్యూ తప్పులు సరిచూడండి. తనిఖీ చేసిన సరుకే ప్రచురించండి. తప్పు ఉంటే ఫైల్ సవరించి మళ్ళీ ప్రయత్నించండి."),
  "/my-shops": p("Join your chemist using the shop code, with your consent. Select the shop, add your medicine list or prescription, check it, then send the request. Check the order status here.", "మీ అనుమతితో షాప్ కోడ్ వాడి కెమిస్ట్‌తో చేరండి. షాప్ ఎంచుకుని మందుల జాబితా లేదా చీటీ చేర్చండి. సరిచూసి అభ్యర్థన పంపండి. ఇక్కడ ఆర్డర్ స్థితి చూడండి."),
  "/hospital-desk": p("Choose your department and the patient or visit. Complete only the work assigned to you. Review names, medicines, tests and notes before saving. Use the worklist to check what is still pending.", "మీ విభాగం, పేషెంట్ లేదా సందర్శన ఎంచుకోండి. మీకు అప్పగించిన పనినే చేయండి. పేర్లు, మందులు, పరీక్షలు, నోట్స్ సరిచూసి సేవ్ చేయండి. పెండింగ్ పనుల కోసం పని జాబితా చూడండి."),
  "/directory": p("Choose the service and enter the town. Open a matching result to view its contact details. For an emergency, use the clearly labelled call button.", "సేవ ఎంచుకుని పట్టణం నమోదు చేయండి. సరిపడే ఫలితం తెరిచి సంప్రదింపు వివరాలు చూడండి. అత్యవసరానికి స్పష్టంగా చూపిన కాల్ బటన్ వాడండి."),
  "/learn": p("Choose a video and press Play. Use the player's sound and pause controls. You can also open a video from this phone.", "వీడియో ఎంచుకుని Play నొక్కండి. ప్లేయర్‌లో శబ్దం, ఆపే బటన్లు వాడండి. ఈ ఫోన్‌లోని వీడియో కూడా తెరవవచ్చు."),
};

export function pageGuide(path: string, search = ""): T {
  const query = new URLSearchParams(search);
  if (path === "/doctors" && (query.get("edit") === "hospital" || query.get("edit") === "doctor")) {
    return p(
      "Sign in if asked. Enter the name, town, district, phone and opening hours. Choose Show publicly only if patients should see these details. Check them, then tap Save and see my card. Review the saved card; use Change details to correct it.",
      "అడిగితే లాగిన్ చేయండి. పేరు, ఊరు, జిల్లా, ఫోన్, పనిచేసే సమయాలు నమోదు చేయండి. పేషెంట్లకు కనిపించాలంటే మాత్రమే అందరికీ చూపించు ఎంచుకోండి. సరిచూసి సేవ్ చేసి నా కార్డు చూడండి నొక్కండి. సేవ్ అయిన కార్డు చూడండి. తప్పులుంటే వివరాలు మార్చండి నొక్కండి."
    );
  }
  if (path === "/" || /^\/(chemist|distributor|patient|doctor|hospital|pharmacy|my-health)$/.test(path) || path.startsWith("/reach/") || path.startsWith("/roles/")) return HOME;
  if (/^\/(photo-|purchase-invoice$|sales-bill$|shop-stock$|rx-reading$)/.test(path)) return PHOTO;
  return GUIDES[path] ?? DEFAULT;
}

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[.,!?;:]/g, " ").replace(/\s+/g, " ").trim();
export type AudioChoice = { label: string };
export type AudioMatch = { type: "action"; index: number } | { type: "field"; index: number; value: string } | null;

/** Exact, unique names only. Never guess which Save or which repeated quantity field was meant. */
export function matchAudio(text: string, actions: readonly AudioChoice[], fields: readonly AudioChoice[]): AudioMatch {
  const said = norm(text).replace(/^(click|tap|open|నొక్కండి|తెరవండి)\s+/, "");
  if (!said) return null;
  if (/^[cdvprhof][0-9]{2}$/.test(said)) {
    const clips = actions.flatMap((a, index) => norm(a.label).startsWith(said + " ") ? [index] : []);
    if (clips.length === 1) return { type: "action", index: clips[0]! };
    return null;
  }
  const matches = actions.map((a, index) => ({ index, label: norm(a.label) })).filter((a) => a.label && a.label === said);
  if (matches.length === 1) return { type: "action", index: matches[0]!.index };
  if (matches.length > 1) return null;
  const raw = text.trim().replace(/^(fill|enter|నమోదు)\s+/i, "");
  const candidates = fields.flatMap((f, index) => {
    const label = f.label.trim();
    if (!label || /password|passcode|otp|sign.?in code|పాస్‌వర్డ్|లాగిన్ కోడ్/i.test(label)) return [];
    // Compare the prefix, but preserve spelling and punctuation in the person's value.
    const prefix = raw.slice(0, label.length);
    if (norm(prefix) !== norm(label)) return [];
    const rest = raw.slice(label.length);
    if (!/^[\s:]/.test(rest)) return [];
    const value = rest.replace(/^[\s:]+(?:with\s+)?/i, "").trim();
    return value ? [{ type: "field" as const, index, value, length: label.length }] : [];
  });
  const longest = Math.max(0, ...candidates.map((c) => c.length));
  const best = candidates.filter((c) => c.length === longest);
  return best.length === 1 ? { type: "field", index: best[0]!.index, value: best[0]!.value } : null;
}
