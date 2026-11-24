// Talk to a business (owner, 25 Nov 2026: "full voice response ... with lower cost from app linked to bot").
// The phone turns speech into text and reads the answer aloud (both free, in the browser). Answers come only from
// that business's own fixed facts by word matching — no AI call, nothing stored. Demo data is marked as demo.
export type Lang = "en" | "te";
type Pair = { en: string; te: string };
export type Topic = { id: string; words: RegExp; say: Pair };
export type Desk = { id: string; name: Pair; hello: Pair; fallback: Pair; topics: Topic[] };

const HDEMO: Desk = {
  id: "hdemo",
  name: { en: "Sri Sai Hospital (demo)", te: "శ్రీ సాయి హాస్పిటల్ (డెమో)" },
  hello: {
    en: "Namaste. This is Sri Sai Hospital, a demo. Ask me about doctors, timings, costs, health packages, or booking an appointment.",
    te: "నమస్తే. ఇది శ్రీ సాయి హాస్పిటల్, డెమో. డాక్టర్లు, సమయాలు, ధరలు, హెల్త్ ప్యాకేజీలు లేదా అపాయింట్‌మెంట్ గురించి అడగండి.",
  },
  fallback: {
    en: "Sorry, I did not catch that. You can ask about doctors, costs, packages, address, or say book appointment.",
    te: "క్షమించండి, అర్థం కాలేదు. డాక్టర్లు, ధరలు, ప్యాకేజీలు, అడ్రస్ గురించి అడగండి, లేదా అపాయింట్‌మెంట్ అని చెప్పండి.",
  },
  topics: [
    { id: "emergency", words: /emergenc|accident|chest pain|bleed|unconscious|ఎమర్జెన్సీ|ప్రమాదం|ఛాతీ నొప్పి|అత్యవసర|108/i,
      say: { en: "If this is an emergency, call 108 right away. I cannot give medical advice.", te: "ఇది ఎమర్జెన్సీ అయితే వెంటనే 108 కి కాల్ చేయండి. నేను వైద్య సలహా ఇవ్వలేను." } },
    { id: "medicine", words: /tablet|medicine|which drug|dose|మాత్ర|మందు|టాబ్లెట్/i,
      say: { en: "I cannot suggest medicines. Please see the doctor. Say doctors to hear who is available.", te: "నేను మందులు చెప్పలేను. దయచేసి డాక్టర్‌ను చూడండి. ఎవరు ఉన్నారో తెలుసుకోవడానికి డాక్టర్లు అని చెప్పండి." } },
    { id: "bone", words: /bone|ortho|joint|knee|back pain|ఎముక|మోకాలు|కీళ్ళు|నడుము/i,
      say: { en: "Doctor Ravi, bone specialist, sits Monday, Wednesday and Saturday, 10 am to 1 pm. OP fee 300 rupees.", te: "డాక్టర్ రవి, ఎముకల డాక్టర్, సోమ, బుధ, శని ఉదయం 10 నుండి 1 వరకు. OP ఫీజు 300 రూపాయలు." } },
    { id: "gynaec", words: /gyn|pregnan|lady doctor|women|గర్భ|లేడీ డాక్టర్|ఆడవాళ్ళ|స్త్రీ/i,
      say: { en: "Doctor Latha, gynaecologist, sits every day from 11 am to 2 pm.", te: "డాక్టర్ లత, గైనకాలజిస్ట్, ప్రతిరోజు ఉదయం 11 నుండి మధ్యాహ్నం 2 వరకు." } },
    { id: "child", words: /child|baby|kid|paediatr|pediatr|పిల్ల|బిడ్డ|చిన్నారి/i,
      say: { en: "Doctor Suma, children's doctor, sits Monday to Saturday, 10 am to 1 pm.", te: "డాక్టర్ సుమ, పిల్లల డాక్టర్, సోమ నుండి శని ఉదయం 10 నుండి 1 వరకు." } },
    { id: "doctors", words: /doctor|general|fever|timing|available|today|sunday|డాక్టర్|జ్వరం|సమయం|ఈరోజు|ఆదివారం/i,
      say: { en: "Doctors: Doctor Kiran, general medicine, daily 9 to 1 and 5 to 8. Doctor Ravi, bone. Doctor Latha, gynaecology. Doctor Suma, children. OP fee 300 rupees, review free within 7 days.", te: "డాక్టర్లు: డాక్టర్ కిరణ్, జనరల్ మెడిసిన్, ప్రతిరోజు 9 నుండి 1, 5 నుండి 8. డాక్టర్ రవి, ఎముకలు. డాక్టర్ లత, గైనకాలజీ. డాక్టర్ సుమ, పిల్లలు. OP ఫీజు 300, 7 రోజుల్లో మళ్ళీ ఉచితం." } },
    { id: "package", words: /package|check.?up|full body|senior|ప్యాకేజీ|చెకప్|ఫుల్ బాడీ/i,
      say: { en: "Health packages: basic check-up 999 rupees, full body 2,499, senior citizen 3,499. Say book appointment to book.", te: "హెల్త్ ప్యాకేజీలు: బేసిక్ చెకప్ 999, ఫుల్ బాడీ 2,499, సీనియర్ సిటిజన్ 3,499 రూపాయలు. బుక్ చేయడానికి అపాయింట్‌మెంట్ అని చెప్పండి." } },
    { id: "cost", words: /cost|price|fee|charge|how much|x.?ray|scan|ultrasound|ecg|blood test|sugar test|ధర|ఫీజు|ఎంత|ఎక్స్‌రే|స్కాన్|పరీక్ష/i,
      say: { en: "Estimated costs: OP 300, blood test 250, sugar test 80, X-ray 400, ultrasound 1,200, ECG 300 rupees. The final bill depends on the doctor's advice.", te: "అంచనా ధరలు: OP 300, రక్త పరీక్ష 250, షుగర్ పరీక్ష 80, ఎక్స్‌రే 400, అల్ట్రాసౌండ్ 1,200, ECG 300 రూపాయలు. తుది బిల్లు డాక్టర్ సలహాపై ఆధారపడి ఉంటుంది." } },
    { id: "book", words: /book|appointment|slot|అపాయింట్|బుక్/i,
      say: { en: "To book, send H4 to our WhatsApp, and reception will call you within 15 minutes. This is a demo, so no booking is made.", te: "బుక్ చేయడానికి మా వాట్సాప్‌కు H4 పంపండి, రిసెప్షన్ 15 నిమిషాల్లో కాల్ చేస్తారు. ఇది డెమో, కాబట్టి బుకింగ్ జరగదు." } },
    { id: "address", words: /address|where|location|open|close|అడ్రస్|ఎక్కడ|చిరునామా/i,
      say: { en: "We are on Main Road, Karimnagar. OP is open 9 am to 8 pm. This is a demo address.", te: "మెయిన్ రోడ్, కరీంనగర్. OP ఉదయం 9 నుండి రాత్రి 8 వరకు. ఇది డెమో అడ్రస్." } },
    { id: "bye", words: /^(bye|thank|thanks|ok bye|stop)|ధన్యవాదాలు|సరే బై/i,
      say: { en: "Thank you. Take care.", te: "ధన్యవాదాలు. జాగ్రత్తగా ఉండండి." } },
  ],
};

export const DESKS: Record<string, Desk> = { hdemo: HDEMO };

/** The first topic whose words appear in what was said (order = priority: safety first), else null. */
export function answer(desk: Desk, heard: string): Topic | null {
  const s = heard.trim();
  if (!s) return null;
  return desk.topics.find((t) => t.words.test(s)) ?? null;
}
