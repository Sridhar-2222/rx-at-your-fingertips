export const VOICE_WAIT_MS = 8000;
export type VoiceLanguage = "te-IN" | "hi-IN" | "en-IN";
const p = (en: string, te: string) => ({ en, te });
export const voiceUi = {
  title: p("Voice assistant", "వాయిస్ సహాయకుడు"),
  start: p("Speak", "చెప్పండి"), stop: p("Stop", "ఆపండి"),
  close: p("Close", "మూసివేయండి"),
  talk: p("Talk step by step (order, patient, prescription…)", "దశలవారీగా మాట్లాడండి (ఆర్డర్, పేషెంట్, ప్రిస్క్రిప్షన్…)"), language: p("Voice language", "వాయిస్ భాష"),
  listening: p("Listening…", "వింటున్నాను…"),
  type: p("Couldn't hear you — please type.", "వినిపించలేదు — దయచేసి టైప్ చేయండి."),
  command: p("What do you need?", "ఏం కావాలి?"), go: p("Find action", "పని కనుగొనండి"),
  confirm: p("Do this", "ఈ పని చేయండి"), cancel: p("Cancel", "వద్దు"),
  choose: p("Which one?", "ఏది?"), changed: p("Page changed. Please choose again.", "పేజీ మారింది. మళ్ళీ ఎంచుకోండి."),
  empty: p("Use the page's buttons, or try another name.", "పేజీ బటన్లు వాడండి లేదా మరో పేరు ప్రయత్నించండి."),
  privacy: p("Browser speech may use its speech service. Passwords and sign-in codes stay manual.", "బ్రౌజర్ వాయిస్ దాని స్పీచ్ సేవ వాడవచ్చు. పాస్‌వర్డ్, లాగిన్ కోడ్ చేతితో నమోదు చేయండి."),
};
export type VoiceChoice = { id: string; label: string };
const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[.,!?;:]/g, " ").replace(/\s+/g, " ").trim();
/** Returns candidates, not a write instruction. Ambiguous controls always need a person's selection. */
export function voiceChoices(text: string, choices: readonly VoiceChoice[]): VoiceChoice[] {
  const said = norm(text).replace(/^(go to|open|tap|తెరవండి|నొక్కండి|खोलो)\s+/, "");
  if (!said || /password|otp|passcode|లాగిన్ కోడ్|పాస్‌వర్డ్|पासवर्ड/i.test(said)) return [];
  const exact = choices.filter((c) => norm(c.label) === said);
  if (exact.length) return exact;
  const aliases: [RegExp, RegExp][] = [
    [/^(upload|photo|camera|gallery|invoice|slip|ఫోటో|కెమెరా|అప్‌లోడ్|फोटो|कैमरा)$/, /upload|photo|camera|gallery|invoice|slip|ఫోటో|కెమెరా|గ్యాలరీ|బిల్లు|అప్‌లోడ్/i],
    [/^(expiry|గడువు|एक्सपायरी)$/, /expiry|గడువు|एक्सपायरी/i],
    [/^(stock|స్టాక్|స్టాకు|स्टॉक)$/, /stock|స్టాక్|స్టాకు|స్టాక్/i],
    [/^(due|balance|outstanding|బాకీ|బాకీలు|బకాయి|बकाया)$/, /due|balance|outstanding|బాకీ|బకాయి|बकाया/i],
    [/^(save|yes|సేవ్|అవును|हाँ|सेव)$/, /^(save|confirm|సేవ్|నిర్ధారి|सेव)/i],
    [/^(cancel|no|వద్దు|రద్దు|नहीं|रद्द)$/, /cancel|వద్దు|రద్దు|नहीं|रद्द/i],
    [/sales today|purchase today|this month|ఈ రోజు|ఈ నెల|आज|इस महीने/, /total|report|summary|నివేదిక|మొత్తం|సారాంశం/i],
  ];
  const rule = aliases.find(([pattern]) => pattern.test(said));
  if (rule) return choices.filter((c) => rule[1].test(c.label));
  return choices.filter((c) => norm(c.label).includes(said));
}