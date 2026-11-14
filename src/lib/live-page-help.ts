export type VoiceState = "loading" | "signed-out" | "no-shop" | "error" | "busy" | "choose-file" | "consent" | "upload-ready" | "missing-photo" | "review" | "verify" | "confirm-ready" | "saved";
type Text = { en: string; te: string };
const p = (en: string, te: string): Text => ({ en, te });
export const liveUi = {
  title: p("Ask for help", "సహాయం అడగండి"),
  question: p("Ask about this page or name a button", "ఈ పేజీ గురించి అడగండి లేదా బటన్ పేరు చెప్పండి"),
  ask: p("Ask", "అడగండి"),
  next: p("What next?", "తర్వాత ఏం చేయాలి?"),
  blocked: p("Why is this blocked?", "ఎందుకు ఆగింది?"),
  options: p("Show available actions", "చేయగల పనులు చూపండి"),
  choose: p("Choose a button below. I will ask you to check before doing it.", "కింద బటన్ ఎంచుకోండి. పని చేసే ముందు సరిచూడమని అడుగుతాను."),
  offline: p("Your browser reports no internet. Reconnect before saving or uploading. Keep this page open if a file is waiting.", "బ్రౌజర్‌లో ఇంటర్నెట్ లేదు. సేవ్ లేదా అప్‌లోడ్ చేసే ముందు కనెక్ట్ అవ్వండి. ఫైల్ వేచి ఉంటే ఈ పేజీ తెరిచి ఉంచండి."),
  unknown: p("I cannot diagnose that from this screen. Ask What next, name a visible button, or type a field name followed by its value.", "ఈ స్క్రీన్ నుండి ఆ సమస్యను నిర్ధారించలేను. తర్వాత ఏం చేయాలి అని అడగండి, కనిపించే బటన్ పేరు లేదా ఖాళీ పేరు తర్వాత వివరాలు చెప్పండి."),
  required: p("Complete the required fields marked on this page, then review before saving.", "ఈ పేజీలో తప్పనిసరి ఖాళీలు పూర్తి చేసి సేవ్ చేసే ముందు సరిచూడండి."),
  alert: p("This page shows a notice or error. Check it below before continuing; use Retry if offered. I cannot assume the operation succeeded.", "ఈ పేజీలో సూచన లేదా తప్పు ఉంది. కొనసాగించే ముందు కింద చూడండి; మళ్ళీ ప్రయత్నించే బటన్ ఉంటే వాడండి. పని విజయవంతమైందని అనుకోలేను."),
};
const STATES: Record<VoiceState, Text> = {
  loading: p("The page is still checking your sign-in or loading your shop. Wait for the result; use Retry if loading fails.", "పేజీ లాగిన్ లేదా షాప్ వివరాలు తనిఖీ చేస్తోంది. ఫలితం కోసం వేచి ఉండండి; విఫలమైతే మళ్ళీ ప్రయత్నించండి."),
  "signed-out": p("This work needs sign-in. Open sign-in and enter your code or password yourself. Voice never enters secret codes.", "ఈ పనికి లాగిన్ కావాలి. లాగిన్ తెరిచి కోడ్ లేదా పాస్‌వర్డ్ మీరే నమోదు చేయండి. రహస్య కోడ్‌లు వాయిస్‌తో నమోదు చేయదు."),
  "no-shop": p("No chemist shop is linked to this sign-in. Use your existing shop account through the account menu, or set up a shop if you do not already have one. Uploads need a shop.", "ఈ లాగిన్‌కు కెమిస్ట్ షాప్ లింక్ కాలేదు. ఖాతా మెనూ నుండి ఉన్న షాప్ ఖాతా వాడండి; షాప్ లేకపోతే సెటప్ చేయండి. అప్‌లోడ్‌కు షాప్ అవసరం."),
  error: p("The last step failed or needs attention. Read the page's error, correct the problem and use its retry button. Do not assume the file or stock was saved.", "చివరి దశ విఫలమైంది లేదా తనిఖీ అవసరం. పేజీలో తప్పు చూసి సరిచేసి మళ్ళీ ప్రయత్నించండి. ఫైల్ లేదా స్టాక్ సేవ్ అయిందని అనుకోకండి."),
  busy: p("The page is preparing, uploading or reading. Wait for it to finish. Do not send the same job again while it is busy.", "పేజీ సిద్ధం చేస్తోంది, అప్‌లోడ్ చేస్తోంది లేదా చదువుతోంది. పూర్తయ్యే వరకు వేచి ఉండండి. అదే పని మళ్ళీ పంపవద్దు."),
  "choose-file": p("Choose Camera, Gallery or Upload document. For a WhatsApp bill or PDF, choose Upload document and select it from your phone. Then review the selected file.", "కెమెరా, గ్యాలరీ లేదా డాక్యుమెంట్ అప్‌లోడ్ ఎంచుకోండి. WhatsApp బిల్లు లేదా PDF కోసం డాక్యుమెంట్ అప్‌లోడ్ ఎంచుకుని ఫోన్ నుండి తీసుకోండి. తర్వాత ఎంచుకున్న ఫైల్ సరిచూడండి."),
  consent: p("A file is selected. Read the storage consent and tick it yourself if you agree. Then use the page's upload or continue button.", "ఫైల్ ఎంచుకున్నారు. దాచే అనుమతి చదివి ఒప్పుకుంటే మీరే టిక్ చేయండి. తర్వాత అప్‌లోడ్ లేదా కొనసాగించే బటన్ వాడండి."),
  "missing-photo": p("A required photo is still missing. Check the front and back photo requirements before continuing.", "అవసరమైన ఫోటో ఇంకా లేదు. కొనసాగించే ముందు ముందు, వెనుక ఫోటోల అవసరం సరిచూడండి."),
  "upload-ready": p("Your file is ready for the upload step. Review the preview and use the page's continue button. Uploading a bill does not yet confirm its items into stock.", "ఫైల్ అప్‌లోడ్‌కు సిద్ధంగా ఉంది. ప్రివ్యూ సరిచూసి కొనసాగించే బటన్ వాడండి. బిల్లు అప్‌లోడ్ మాత్రమే స్టాక్‌లో వస్తువులను నిర్ధారించదు."),
  review: p("Review every bill line against the original. Correct product names, quantities and prices. Upload any pending photos first; only checked details should be confirmed.", "అసలు బిల్లుతో ప్రతి లైన్ సరిచూడండి. వస్తువుల పేర్లు, పరిమాణాలు, ధరలు సవరించండి. పెండింగ్ ఫోటోలు ముందుగా అప్‌లోడ్ చేయండి; సరిచూసిన వివరాలే నిర్ధారించండి."),
  verify: p("Review the details and tick the checked-details box yourself when they match the bill. The helper will not certify them for you.", "బిల్లుతో వివరాలు సరిపోతే సరిచూశాననే బాక్స్ మీరే టిక్ చేయండి. సహాయకుడు మీ బదులు నిర్ధారించడు."),
  "confirm-ready": p("The page is ready for your final review and confirmation. Check the shop and bill details, then tap the final confirm button. Wait for the saved result.", "పేజీ చివరి తనిఖీ, నిర్ధారణకు సిద్ధంగా ఉంది. షాప్, బిల్లు వివరాలు సరిచూసి నిర్ధారణ బటన్ నొక్కండి. సేవ్ ఫలితం కోసం వేచి ఉండండి."),
  saved: p("This page reports the stock entry was recorded. Open Stock records or History to verify the saved result before starting another bill.", "స్టాక్ నమోదు అయిందని ఈ పేజీ చూపుతోంది. మరో బిల్లు మొదలుపెట్టే ముందు స్టాక్ రికార్డులు లేదా హిస్టరీ తెరిచి సరిచూడండి."),
};
export function voiceState(value: string | undefined): VoiceState | undefined {
  return value && Object.hasOwn(STATES, value) ? value as VoiceState : undefined;
}
export type LiveSnapshot = { state?: VoiceState | undefined; online: boolean; hasAlert: boolean; requiredMissing: boolean; statusText?: string };
export function liveGuidance(snapshot: LiveSnapshot, fallback: Text): Text {
  if (!snapshot.online) return liveUi.offline;
  if (snapshot.state) return STATES[snapshot.state];
  if (snapshot.hasAlert) return liveUi.alert;
  if (snapshot.requiredMissing) return liveUi.required;
  if (snapshot.statusText?.trim()) return p("The page currently reports: " + snapshot.statusText.slice(0, 300), "పేజీలో ప్రస్తుతం చూపేది: " + snapshot.statusText.slice(0, 300));
  return fallback;
}
export function helpIntent(text: string): "next" | "options" | "camera" | "gallery" | "file" | null {
  const s = text.trim().toLowerCase();
  if (/what.*next|how.*(?:upload|save|work|do)|why|help|blocked|status|saved|తర్వాత|ఎలా|ఎందుకు|సహాయం|ఆగింది|అయిందా/.test(s)) return "next";
  if (/available|options|buttons|పనులు|బటన్లు/.test(s)) return "options";
  if (/camera|take.*photo|కెమెరా|ఫోటో తీయ/.test(s)) return "camera";
  if (/gallery|గ్యాలరీ/.test(s)) return "gallery";
  if (/whatsapp|pdf|choose.*file|upload.*document|వాట్సాప్|ఫైల్|డాక్యుమెంట్/.test(s)) return "file";
  return null;
}
/** Never choose among repeated front/back cameras or repeated row controls. */
export function uploadAction(intent: "camera" | "gallery" | "file", labels: readonly string[]): number | null {
  const pattern = intent === "camera" ? /camera|కెమెరా/i : intent === "gallery" ? /gallery|గ్యాలరీ/i : /upload document|choose file|any file|డాక్యుమెంట్|ఏ ఫైల్/i;
  const matches = labels.flatMap((label, i) => pattern.test(label) ? [i] : []);
  return matches.length === 1 ? matches[0]! : null;
}

export function captureVoiceState(s: {
  signedOut: boolean; error: boolean; busy: boolean; recorded: boolean;
  step: string; hasFiles: boolean; consent: boolean; pending: boolean;
  verified: boolean; missing: boolean; readyToUpload: boolean;
}): VoiceState {
  if (s.signedOut) return "signed-out";
  if (s.busy) return "busy";
  if (s.error) return "error";
  if (s.recorded) return "saved";
  if (s.step === "photos") return !s.hasFiles ? "choose-file" : !s.readyToUpload ? "missing-photo" : !s.consent ? "consent" : "upload-ready";
  if (s.step === "history") return "review";
  if (s.pending || s.missing) return "review";
  return s.verified ? "confirm-ready" : "verify";
}
