const p = (en: string, te: string) => ({ en, te });
export const audioUi = {
  voice: p("Voice message", "వాయిస్ సందేశం"),
  voiceHospital: p("Voice message to hospital", "హాస్పిటల్‌కు వాయిస్ సందేశం"),
  location: p("Share my location", "నా లొకేషన్ పంచుకోండి"),
  instructions: p("Listen to instructions", "సూచనలు వినండి"),
  stopGuide: p("Stop spoken guidance", "వినిపించే సూచనలు ఆపండి"),
  noShop: p("No linked chemist. Choose your chemist in the share sheet, or link a shop in My chemist shops. No recipient is set yet.", "మెడికల్ షాప్ లింక్ కాలేదు. షేర్ తెరలో మీ మెడికల్ షాప్ ఎంచుకోండి లేదా నా మెడికల్ షాపుల్లో లింక్ చేయండి. ఇంకా స్వీకర్తను ఎంచుకోలేదు."),
  recipient: p("Chosen chemist", "ఎంచుకున్న మెడికల్ షాప్"),
  privacy: p("Record a short request for your chemist. It stays here until you choose to share or download it. This app does not save it to your account or send it to AI. Up to 60 seconds.", "మీ మెడికల్ షాప్ కోసం చిన్న అభ్యర్థన రికార్డ్ చేయండి. మీరు పంచుకోవడం లేదా డౌన్‌లోడ్ ఎంచుకునే వరకు ఇక్కడే ఉంటుంది. ఈ యాప్ ఖాతాలో సేవ్ చేయదు, AIకి పంపదు. 60 సెకన్ల వరకు."),
  record: p("Record voice message", "వాయిస్ సందేశం రికార్డ్ చేయండి"),
  stop: p("Stop recording", "రికార్డింగ్ ఆపండి"),
  requesting: p("Allow microphone access to record. You can cancel below.", "రికార్డ్ చేయడానికి మైక్ అనుమతి ఇవ్వండి. కింద రద్దు చేయవచ్చు."),
  recording: p("Recording", "రికార్డ్ చేస్తున్నాం"),
  ready: p("Recording ready. Play it, check it, then confirm sharing.", "రికార్డింగ్ సిద్ధం. విని సరిచూసి, పంచుకోవడానికి నిర్ధారించండి."),
  playback: p("Play voice message", "వాయిస్ సందేశం వినండి"),
  confirm: p("I checked this recording. I will choose and check my chemist as the recipient in the share sheet.", "ఈ రికార్డింగ్ సరిచూశాను. షేర్ తెరలో నా మెడికల్ షాప్‌ను స్వీకర్తగా ఎంచుకుని సరిచూస్తాను."),
  share: p("Confirm & share voice message", "నిర్ధారించి వాయిస్ సందేశం పంచుకోండి"),
  download: p("Download voice message", "వాయిస్ సందేశం డౌన్‌లోడ్ చేయండి"),
  downloaded: p("Download started — not sent. Choose your chemist yourself before sending the saved clip.", "డౌన్‌లోడ్ ప్రారంభమైంది — పంపలేదు. సేవ్ చేసిన క్లిప్ పంపే ముందు మీ మెడికల్ షాప్‌ను ఎంచుకోండి."),
  discard: p("Discard / cancel", "తీసివేయండి / రద్దు"),
  opened: p("Opened share sheet. Check your chemist and sending app; delivery is not confirmed.", "షేర్ తెర తెరిచాం. మీ మెడికల్ షాప్, పంపే యాప్ సరిచూడండి; చేరిందని నిర్ధారించలేదు."),
  cancelled: p("Sharing cancelled. The recording is still here; you can retry or discard it.", "షేరింగ్ రద్దు. రికార్డింగ్ ఇక్కడే ఉంది; మళ్ళీ ప్రయత్నించండి లేదా తీసివేయండి."),
  unsupported: p("Recording is unavailable in this browser. Try another browser or use your phone’s voice recorder.", "ఈ బ్రౌజర్‌లో రికార్డింగ్ లేదు. మరో బ్రౌజర్ లేదా ఫోన్ వాయిస్ రికార్డర్ వాడండి."),
  denied: p("Microphone permission was denied. Allow it in your browser and try recording again.", "మైక్ అనుమతి లేదు. బ్రౌజర్‌లో అనుమతించి మళ్ళీ రికార్డ్ చేయండి."),
  failed: p("Recording failed. The microphone has been stopped. Try again.", "రికార్డింగ్ కాలేదు. మైక్ ఆపాం. మళ్ళీ ప్రయత్నించండి."),
  size: p("Recording became too large and was discarded. Record a shorter message.", "రికార్డింగ్ చాలా పెద్దది కావడంతో తీసివేశాం. చిన్న సందేశం రికార్డ్ చేయండి."),
  shareUnsupported: p("This browser cannot share audio files. Confirm and download the clip, then send it yourself.", "ఈ బ్రౌజర్ ఆడియో ఫైళ్లు పంచుకోలేదు. నిర్ధారించి క్లిప్ డౌన్‌లోడ్ చేసి, మీరే పంపండి."),
  shareFailed: p("Could not share the recording. Try again or download it instead.", "రికార్డింగ్ పంచుకోలేదు. మళ్ళీ ప్రయత్నించండి లేదా డౌన్‌లోడ్ చేయండి."),
  guide: p("Tap Record voice message. Allow the microphone when asked. Speak your request to your chemist. Tap Stop recording, listen to the clip and check it. Confirm, then choose your chemist in the share sheet. Nothing is sent automatically.", "వాయిస్ సందేశం రికార్డ్ చేయండి నొక్కండి. అడిగితే మైక్ అనుమతి ఇవ్వండి. మీ మెడికల్ షాప్‌కు అభ్యర్థన చెప్పండి. రికార్డింగ్ ఆపి, క్లిప్ విని సరిచూడండి. నిర్ధారించి షేర్ తెరలో మీ మెడికల్ షాప్ ఎంచుకోండి. ఆటోమేటిక్‌గా ఏదీ పంపము."),
};
/** Same screen for a hospital (owner, 6 Dec 2026: audio for both hospital and chemist). Only the recipient word changes;
 *  nothing is stored or sent by the app: the patient shares the clip from the phone's own share sheet. */
export type AudioTarget = "chemist" | "hospital";
const toHospital = (v: { en: string; te: string }) => ({
  en: v.en.replace(/chemists?/g, "hospital").replace(/Chemists?/g, "Hospital"),
  te: v.te.replace(/మెడికల్ షాప్‌?/g, "హాస్పిటల్").replace(/మెడికల్ షాపుల్లో/g, "హాస్పిటల్‌లో"),
});
export function audioUiFor(target: AudioTarget): typeof audioUi {
  if (target === "chemist") return audioUi;
  const out = {} as Record<string, { en: string; te: string }>;
  for (const [k, v] of Object.entries(audioUi)) out[k] = toHospital(v);
  out["noShop"] = p("Choose your hospital in the share sheet. No recipient is set yet.", "షేర్ తెరలో మీ హాస్పిటల్ ఎంచుకోండి. ఇంకా స్వీకర్తను ఎంచుకోలేదు.");
  out["voiceHospital"] = audioUi.voiceHospital;
  return out as typeof audioUi;
}
