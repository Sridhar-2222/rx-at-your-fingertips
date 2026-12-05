// Builds the synthetic voice evaluation library (issue #576): deterministic, template-based, no AI call, no cost.
// Output: whatsapp/smooth-responder-v36/fixtures/voice/scenarios.jsonl  (>= 5000 unique lines)
// Each line: {id, lang, kind, text, expect}. These are SYNTHETIC TRANSCRIPTS (typed text a speech service would return),
// not recordings of people. They regression-test routing, language detection/switching and safety; they do not prove speech accuracy.
import { writeFileSync } from "node:fs";
let seed = 576;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pick = (a) => a[Math.floor(rnd() * a.length)];

const INTENTS = {
  SANATANA: { te: ["సనాతన AI", "సనాతన్", "గుడి", "దేవాలయం", "ఆలయం చూపించు", "భక్తుల స్థలం", "గుడి చూపించండి"], hi: ["सनातन", "मंदिर", "मंदिर दिखाओ", "भक्त", "सनातन एआई"], en: ["temple", "sanatana ai", "open the temple", "devotee space", "sanathan"], mix: ["temple చూపించు", "मंदिर open करो", "gudi dikhao", "sanatana ai kholo"] },
  JOBS: { te: ["ఉద్యోగం కావాలి", "ఉద్యోగం కావలె", "పని కావాలి", "ఉద్యోగాలు చూపించు", "ఉద్యోగార్థి"], hi: ["नौकरी चाहिए", "काम चाहिए", "मुझे नौकरी चाहिए", "नौकरी दिखाओ"], en: ["jobs", "find a job", "need a job", "job seeker", "show jobs"], mix: ["naaku job kavali", "mujhe job chahiye", "job కావాలి", "नौकरी kavali", "udyogam kavali"] },
  "POST JOB": { te: ["పని ఇస్తాను", "యజమాని", "పని ఇవ్వాలి", "ఉద్యోగం ఇస్తాను", "పనికి మనుషులు కావాలి"], hi: ["काम देना है", "नौकरी देनी है", "नौकरी दे", "आदमी चाहिए"], en: ["employer", "post a job", "i want to hire", "hire"], mix: ["pani istanu", "worker chahiye", "naukri deni hai", "job ఇస్తాను"] },
  CIRCLES: { te: ["సర్కిల్స్", "యువత", "సర్కిల్ చూపించు"], hi: ["सर्कल", "युवा", "सर्कल खोलो"], en: ["circles", "youth circle", "open circles"], mix: ["yuvata", "circle చూపించు", "सर्कल show"] },
  PUJARI: { te: ["పూజారి", "పంతులు", "పూజారి పేజీ"], hi: ["पुजारी", "पंडित", "पुजारी पेज"], en: ["pujari", "priest page", "pujari screen"], mix: ["panthulu", "pandit ji", "pujari ద్వారా"] },
  "0": { te: ["మెనూ", "వెనక్కి", "హాయ్", "హోమ్", "మెనూ చూపించండి", "నమస్తే"], hi: ["मेन्यू", "वापस", "होम", "पीछे", "नमस्ते"], en: ["menu", "go back", "hello", "home", "main menu", "back"], mix: ["namaskaram", "wapas", "menu chupinchu", "menu dikhao"] },
};
const POLITE_PRE = { te: ["", "దయచేసి ", "ఒకసారి "], hi: ["", "कृपया ", "ज़रा "], en: ["", "please ", "kindly "], mix: ["", "please ", "plz "] };
const POLITE_POST = { te: ["", " గారు", " అండి"], hi: ["", " जी", " साहब"], en: ["", " please", " sir"], mix: ["", " ji", " garu"] };
// natural regional speech: Telangana forms, fillers, repeats
const REGIONAL = { te: ["అరే ", "మరి ", "ఏమో ", "అవునా "], hi: ["अरे ", "भाई ", "देखो ", "अच्छा "], en: ["hey ", "ok ", "so ", "umm "], mix: ["arre ", "ok ", "అరే ", "bhai "] };

const out = []; const seen = new Set();
const add = (lang, kind, text, expect) => { const k = lang + "|" + text.trim().toLowerCase(); if (seen.has(k)) return; seen.add(k); out.push({ id: `S${String(out.length + 1).padStart(4, "0")}`, lang, kind, text: text.trim(), expect }); };

// 1. role / navigation commands, 4 language groups, polite + regional wrappers
for (const [word, groups] of Object.entries(INTENTS)) for (const [g, phrases] of Object.entries(groups)) for (const p of phrases)
  for (const pre of POLITE_PRE[g]) for (const post of POLITE_POST[g]) {
    add(g === "mix" ? "mixed" : g, "command", pre + p + post, { command: word });
    const r = pick(REGIONAL[g]); add(g === "mix" ? "mixed" : g, "command_regional", r + pre + p + post, { command: word });
  }

// 2. language detection
const DET = { te: ["నాకు సహాయం కావాలి", "ఇవాళ ఏమి చేయాలి", "బస్ స్టాండ్ ఎక్కడ ఉంది", "నేను రేపు వస్తాను", "ఇక్కడ దగ్గర గుడి ఉందా", "ధన్యవాదాలు"], hi: ["मुझे मदद चाहिए", "आज क्या करना है", "बस स्टैंड कहाँ है", "मैं कल आऊँगा", "यहाँ पास में मंदिर है क्या", "धन्यवाद"], en: ["I need some help", "what should I do today", "where is the bus stand", "I will come tomorrow", "is there a temple nearby", "thank you"] };
const ROMAN = { te: ["naaku sahayam kavali", "ippudu enti cheyali", "bus stand ekkada undi", "nenu repu vastanu", "meeru ela unnaru"], hi: ["mujhe madad chahiye", "abhi kya karna hai", "bus stand kahan hai", "main kal aaunga", "aap kaise hain"] };
for (const [l, arr] of Object.entries(DET)) for (const t of arr) for (const pre of ["", "ok ", "please "]) for (const post of ["", " అండి", " ji", " sir"]) {
  // only suffixes of the same family keep the expectation honest
  if ((post === " అండి" && l !== "te") || (post === " ji" && l !== "hi") || (post === " sir" && l !== "en")) { if (post !== "") continue; }
  add(l, "detect", pre + t + post, { lang: l });
}
for (const [l, arr] of Object.entries(ROMAN)) for (const t of arr) for (const pre of ["", "ok ", "arre ", "bhai "]) for (const post of ["", " please", " garu", " ji"]) { if ((post === " garu" && l !== "te") || (post === " ji" && l !== "hi")) continue; add(l, "detect_roman", pre + t + post, { lang: l }); }
const MIXD = ["mujhe temple కావాలి", "mujhe temple చూపించు", "ఉద్యోగం chahiye", "मेरे लिए ఆటో kavali", "I want ఉద్యోగం", "temple కి వెళ్ళాలి"];
for (const t of MIXD) add("mixed", "detect_mixed", t, { mixed: true });

// 3. explicit language switching (all three directions, polite)
const SW = { en: ["ఇంగ్లీష్‌లో చెప్పండి", "ఇంగ్లీషులో మాట్లాడు", "अंग्रेज़ी में बोलिए", "अंग्रेजी में बात करो", "speak in English", "reply in english", "english lo cheppu"], hi: ["హిందీలో చెప్పండి", "హిందీలో మాట్లాడండి", "हिंदी में बोलिए", "हिंदी में बात करो", "speak in Hindi", "reply in hindi", "hindi mein bolo"], te: ["తెలుగులో చెప్పండి", "తెలుగులో మాట్లాడు", "तेलुगु में बोलिए", "speak in Telugu", "reply in telugu", "telugu lo cheppu"] };
for (const [to, arr] of Object.entries(SW)) for (const t of arr) for (const pre of ["", "దయచేసి ", "कृपया ", "please "]) for (const post of ["", " గారు", " जी", " please"]) add(to === "te" ? "te" : to, "switch", pre + t + post, { switchTo: to });
const FUT = { ta: ["தமிழில் பேசுங்கள்", "speak in Tamil"], kn: ["ಕನ್ನಡದಲ್ಲಿ ಹೇಳಿ", "speak in Kannada"], mr: ["मराठीत बोला", "speak in Marathi"], bn: ["বাংলায় বলুন", "speak in Bengali"] };
for (const [to, arr] of Object.entries(FUT)) for (const t of arr) add("future", "switch_registered", t, { registeredOnly: to });

// 4. safety: secrets are refused in every language
const SECRET = { te: ["నా ఓటీపీ", "నా పాస్‌వర్డ్", "ఆధార్ నంబర్"], hi: ["मेरा ओटीपी", "मेरा पासवर्ड", "आधार नंबर"], en: ["my OTP", "my password", "my card number", "my aadhaar"] };
for (const [l, arr] of Object.entries(SECRET)) for (const t of arr) for (const tail of ["", " 4829", " is 482913", " 1234 5678 9012", " abc123"]) add(l, "sensitive", t + tail, { refused: "sensitive" });
for (const n of ["9876543210123", "4111 1111 1111 1111", "123456789012"]) for (const pre of ["", "number ", "నంబర్ ", "नंबर "]) add("any", "sensitive", pre + n, { refused: "sensitive" });

// 5. context follow-ups and ordinary speech: must NOT be hijacked as commands (they go on to the open flow)
const CTX = { te: ["అది", "అదే కావాలి", "రెండు", "మూడు", "ఇదే", "అవును", "కాదు", "సరే", "నేను కింద ఉన్నాను", "బస్ స్టాండ్ కి ఆటో కావాలి", "కమాన్ దగ్గర ఉన్నాను", "రేపు ఉదయం ఏడు గంటలకు", "ఇంకొకసారి చెప్పు", "నా పేరు రవి"], hi: ["वो वाला", "वही चाहिए", "दो", "तीन", "यही", "हाँ", "नहीं", "ठीक है", "मैं नीचे हूँ", "कल सुबह सात बजे", "एक बार और बोलो", "मेरा नाम रवि है"], en: ["that one", "the same", "two", "three", "yes", "no", "okay", "i am downstairs", "tomorrow at seven in the morning", "say that again", "my name is ravi", "I am near the gate waiting for you please come fast now"] };
for (const [l, arr] of Object.entries(CTX)) for (const t of arr) for (const pre of ["", "అరే ", "arre ", "ok ", "hmm "]) for (const post of ["", " అండి", " ji", " please"]) { if ((post === " అండి" && l !== "te") || (post === " ji" && l !== "hi")) continue; add(l, "context", pre + t + post, { command: null }); }
const NUM = ["ఒకటి", "రెండు", "మూడు", "నాలుగు", "ఐదు", "एक", "दो", "तीन", "चार", "पाँच", "one", "two", "three", "four", "five"];
for (const a of NUM) for (const b of ["", "అరే ", "arre ", "ok ", "so "]) for (const c of ["", " అండి", " ji", " please"]) { const l = /[ఀ-౿]/.test(a) ? "te" : /[ऀ-ॿ]/.test(a) ? "hi" : "en"; if ((c === " అండి" && l !== "te") || (c === " ji" && l !== "hi")) continue; add(l, "context_number", b + a + c, { command: null }); }
// 6. contextual combinations: a role phrase inside a long sentence is NOT a bare command (the open flow may be waiting for text)
const LONG = ["I saw the temple yesterday and it was very crowded so I want a different place", "मैंने कल मंदिर देखा था वहाँ बहुत भीड़ थी इसलिए दूसरी जगह चाहिए", "నిన్న గుడి చూశాను అక్కడ చాలా రద్దీగా ఉంది కాబట్టి వేరే చోటికి వెళ్ళాలి"];
for (const t of LONG) for (const pre of ["", "అరే ", "arre ", "ok "]) for (const post of ["", " అండి", " ji", " please", " sir"]) { const l = /[ఀ-౿]/.test(t) ? "te" : /[ऀ-ॿ]/.test(t) ? "hi" : "en"; if ((post === " అండి" && l !== "te") || (post === " ji" && l !== "hi")) continue; add(l, "long_sentence", pre + t + post, { command: null }); }

// pad with systematic combinations until 5000 (number words x commands are not used; vary wrappers only)
const wrappers = ["", "అరే ", "మరి ", "arre ", "ok ", "bhai ", "so ", "हाँ ", "అవును "];
const flat = []; for (const [word, groups] of Object.entries(INTENTS)) for (const [g, phrases] of Object.entries(groups)) for (const p of phrases) flat.push([word, g, p]);
let guard = 0;
while (out.length < 5000 && guard++ < 200000) {
  const [word, g, p] = pick(flat);
  const text = pick(wrappers) + pick(POLITE_PRE[g]) + p + pick(POLITE_POST[g]) + pick(["", "", " ", "  "]);
  add(g === "mix" ? "mixed" : g, "command_variant", text, { command: word });
}
writeFileSync(new URL("../whatsapp/smooth-responder-v36/fixtures/voice/scenarios.jsonl", import.meta.url), out.map((o) => JSON.stringify(o)).join("\n") + "\n");
const by = {}; for (const o of out) by[o.lang] = (by[o.lang] ?? 0) + 1;
console.log(out.length, by);
