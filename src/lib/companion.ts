// Patient Companion (owner, 19 Nov 2026: "You decide" → built inside Rx Fingertip, not a separate site).
// A patient taps a benefit button, hears a short answer in Telugu/English, picks the next option, gets the result.
// Safety: every answer shown first is FIXED text written here (general education, follow your own doctor).
// "More help (AI)" sends ONLY the topic id + option id + language to the server (no name, record or reading);
// the AI reply is refused unless it passes aiSafe(). Danger words → "Call 108" before anything else.

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type TopicId = "morning" | "meals" | "medicines" | "glucose" | "doctor" | "encourage" | "review" | "tomorrow" | "find";
export type Option = { id: string; label: T; answer: T; danger?: boolean; link?: { to: string; label: T } };
export type Topic = { id: TopicId; icon: string; title: T; first: T; options: Option[] };

const CALL = p("If it is severe or sudden, call 108 now.", "తీవ్రంగా లేదా అకస్మాత్తుగా ఉంటే, ఇప్పుడే 108కి కాల్ చేయండి.");

export const TOPICS: readonly Topic[] = [
  { id: "morning", icon: "🌅", title: p("Start my morning", "నా ఉదయం మొదలు"),
    first: p("Good morning. How are you feeling today?", "శుభోదయం. ఈ రోజు మీకు ఎలా ఉంది?"),
    options: [
      { id: "fine", label: p("I feel fine", "బాగున్నాను"), answer: p("Wonderful. Drink a glass of water, take your morning medicines as your doctor told you, and try a short walk if your doctor allows.", "చాలా సంతోషం. ఒక గ్లాసు నీళ్ళు తాగండి, డాక్టర్ చెప్పినట్లు ఉదయం మందులు వేసుకోండి, డాక్టర్ అనుమతిస్తే కొంచెం నడవండి.") },
      { id: "tired", label: p("I feel tired", "అలసటగా ఉంది"), answer: p("I'm sorry you feel tired. Rest a little, drink water, and eat your breakfast on time. If tiredness continues for days, tell your doctor.", "అలసటగా ఉందంటే బాధగా ఉంది. కొంచెం విశ్రాంతి తీసుకోండి, నీళ్ళు తాగండి, టిఫిన్ సమయానికి తినండి. రోజుల తరబడి అలసట ఉంటే డాక్టర్‌కు చెప్పండి.") },
      { id: "unwell", label: p("I feel unwell", "బాగోలేదు"), danger: true, answer: p("I'm sorry. Chest pain, breathlessness, fainting, confusion or weakness on one side are emergencies — call 108 now. For milder problems, call your doctor or someone at home.", "అయ్యో. ఛాతీ నొప్పి, ఊపిరి ఆడకపోవడం, స్పృహ తప్పడం, అయోమయం, ఒక వైపు బలహీనత అత్యవసరం — ఇప్పుడే 108కి కాల్ చేయండి. తక్కువ ఇబ్బంది అయితే డాక్టర్‌కు లేదా ఇంట్లో వారికి చెప్పండి.") },
    ] },
  { id: "meals", icon: "🍽️", title: p("Help with my meals", "నా భోజనానికి సహాయం"),
    first: p("Which meal shall we plan?", "ఏ భోజనం గురించి చూద్దాం?"),
    options: [
      { id: "breakfast", label: p("Breakfast", "టిఫిన్"), answer: p("A good breakfast: idli, dosa or upma with sambar or vegetables, and less chutney oil. Eat at the same time each day. Avoid sweet drinks.", "మంచి టిఫిన్: ఇడ్లీ, దోశ లేదా ఉప్మా, సాంబార్ లేదా కూరగాయలతో; చట్నీలో నూనె తక్కువ. రోజూ ఒకే సమయానికి తినండి. తీపి పానీయాలు వద్దు.") },
      { id: "lunch", label: p("Lunch", "మధ్యాహ్న భోజనం"), answer: p("Fill half the plate with vegetables, a quarter with dal or curd or egg, and a quarter with rice or roti. Less salt and fried food.", "ప్లేటులో సగం కూరగాయలు, పావు భాగం పప్పు, పెరుగు లేదా గుడ్డు, పావు భాగం అన్నం లేదా రొట్టె. ఉప్పు, వేపుళ్ళు తక్కువ.") },
      { id: "dinner", label: p("Dinner", "రాత్రి భోజనం"), answer: p("Eat a light dinner two to three hours before sleep: roti or a little rice with vegetables and dal. Avoid sweets late at night.", "నిద్రకు రెండు మూడు గంటల ముందు తేలికగా తినండి: రొట్టె లేదా కొంచెం అన్నం, కూరగాయలు, పప్పు. రాత్రి పూట తీపి వద్దు.") },
    ] },
  { id: "medicines", icon: "💊", title: p("Check my medicine routine", "నా మందుల క్రమం"),
    first: p("Let's look at your medicines, as your doctor wrote them.", "డాక్టర్ రాసినట్లు మీ మందులు చూద్దాం."),
    options: [
      { id: "today", label: p("Today's medicines", "ఈ రోజు మందులు"), answer: p("These are today's medicines as you entered them. Tap Taken, Not taken or Not sure for each.", "మీరు నమోదు చేసిన ఈ రోజు మందులు ఇవి. ప్రతి దానికి వేసుకున్నాను, వేసుకోలేదు లేదా గుర్తులేదు నొక్కండి."), link: { to: "/medicine-times", label: p("Set my medicine times", "నా మందుల సమయాలు పెట్టండి") } },
      { id: "list", label: p("Read my list", "నా జాబితా చదువు"), answer: p("Here is the list you saved in the app. Take them exactly as your doctor or the prescription says.", "యాప్‌లో మీరు సేవ్ చేసిన జాబితా ఇది. డాక్టర్ లేదా ప్రిస్క్రిప్షన్ చెప్పినట్లే వేసుకోండి.") },
      { id: "missed", label: p("I missed a dose", "ఒక డోసు మర్చిపోయాను"), answer: p("Don't worry. Do NOT take a double dose. Ask your pharmacist or doctor what to do for this medicine — each medicine is different.", "కంగారు పడకండి. రెండు డోసులు కలిపి వేసుకోవద్దు. ఈ మందుకు ఏం చేయాలో ఫార్మసిస్ట్‌ను లేదా డాక్టర్‌ను అడగండి — ఒక్కో మందుకు ఒక్కో నియమం.") },
      { id: "running_out", label: p("My medicines are running out", "మందులు అయిపోతున్నాయి"), answer: p("Order them before they finish, so you never miss a day. Never stop a medicine without asking your doctor.", "అయిపోకముందే ఆర్డర్ చేయండి, ఒక్క రోజు కూడా మానకుండా. డాక్టర్‌ను అడగకుండా ఏ మందూ ఆపవద్దు."), link: { to: "/talk", label: p("Order by voice", "మాటతో ఆర్డర్") } },
    ] },
  { id: "glucose", icon: "🩸", title: p("My sugar check reminder", "నా షుగర్ చెక్ గుర్తు"),
    first: p("Check your sugar only as your doctor told you. What do you need?", "డాక్టర్ చెప్పినట్లు మాత్రమే షుగర్ చూసుకోండి. మీకు ఏం కావాలి?"),
    options: [
      { id: "record", label: p("Record a reading now", "ఇప్పుడు రీడింగ్ నమోదు"), answer: p("Type or say the number your meter shows. I will read it back before saving.", "మీటర్ చూపిన సంఖ్య టైప్ చేయండి లేదా చెప్పండి. సేవ్ చేసే ముందు చదివి వినిపిస్తాను."), link: { to: "/my-readings", label: p("Record sugar or BP", "షుగర్ లేదా బీపీ నమోదు") } },
      { id: "set", label: p("Doctor told me when", "డాక్టర్ ఎప్పుడో చెప్పారు"), answer: p("Set an alarm on your phone for those times: Clock app → Alarm → add, and name it 'Sugar check'. Write each reading in your health records.", "ఆ సమయాలకు ఫోన్‌లో అలారం పెట్టండి: క్లాక్ యాప్ → అలారం → కొత్తది, పేరు 'షుగర్ చెక్'. ప్రతి రీడింగ్ మీ హెల్త్ రికార్డులో రాయండి."), link: { to: "/my-readings", label: p("Record my reading", "నా రీడింగ్ నమోదు చేయండి") } },
      { id: "unsure", label: p("I'm not sure when", "ఎప్పుడో తెలియదు"), answer: p("Ask your doctor at the next visit: how often, and before or after food. I'll add this to your doctor questions.", "తర్వాత డాక్టర్‌ను అడగండి: ఎంత తరచుగా, భోజనానికి ముందా తర్వాతా. దీన్ని డాక్టర్ ప్రశ్నల్లో చేరుస్తాను.") },
      { id: "very", label: p("My reading is very high or low", "రీడింగ్ చాలా ఎక్కువ/తక్కువ"), danger: true, answer: p("If you feel shaky, sweaty, confused or very drowsy, or the meter shows HI or LO, call 108 or your doctor now. Follow the plan your doctor gave you.", "వణుకు, చెమట, అయోమయం, బాగా మగతగా ఉంటే, లేదా మీటర్ HI లేదా LO చూపిస్తే, ఇప్పుడే 108కి లేదా డాక్టర్‌కు కాల్ చేయండి. డాక్టర్ ఇచ్చిన ప్లాన్ పాటించండి.") },
    ] },
  { id: "doctor", icon: "🩺", title: p("Questions for my doctor", "డాక్టర్‌కు ప్రశ్నలు"),
    first: p("What do you want to ask the doctor about?", "డాక్టర్‌ను దేని గురించి అడగాలి?"),
    options: [
      { id: "new_problem", label: p("A new problem", "కొత్త ఇబ్బంది"), answer: p("Ask: What could this be? Do I need a test? What should I watch for? When should I come back?", "అడగండి: ఇది ఏమై ఉండవచ్చు? పరీక్ష అవసరమా? దేని గురించి జాగ్రత్తగా ఉండాలి? మళ్ళీ ఎప్పుడు రావాలి?") },
      { id: "medicine_doubt", label: p("Doubts about medicines", "మందుల సందేహాలు"), answer: p("Ask: What is each medicine for? Before or after food? What if I miss one? Any side effects to watch? How long should I take it?", "అడగండి: ఒక్కో మందు దేనికి? భోజనానికి ముందా తర్వాతా? మర్చిపోతే ఏం చేయాలి? ఏ దుష్ప్రభావాలు గమనించాలి? ఎంత కాలం వేసుకోవాలి?") },
      { id: "reports", label: p("My test reports", "నా పరీక్ష రిపోర్టులు"), answer: p("Ask: Are my results normal for me? What should improve? When is the next test? Is any change needed in my plan?", "అడగండి: నా రిపోర్టులు నాకు సరైనవేనా? ఏది మెరుగవ్వాలి? తర్వాత పరీక్ష ఎప్పుడు? నా ప్లాన్‌లో ఏదైనా మార్పు అవసరమా?") },
    ] },
  { id: "encourage", icon: "💛", title: p("Encourage me", "నాకు ధైర్యం చెప్పు"),
    first: p("I'm here with you. What is on your mind?", "నేను మీతోనే ఉన్నాను. మీ మనసులో ఏముంది?"),
    options: [
      { id: "tired_of_tablets", label: p("Tired of tablets", "మాత్రలతో విసుగు"), answer: p("It is hard to take tablets every day, and you are doing it. Each day you follow your doctor's plan protects your heart, eyes and kidneys. Well done.", "రోజూ మాత్రలు వేసుకోవడం కష్టమే, అయినా మీరు చేస్తున్నారు. డాక్టర్ ప్లాన్ పాటించే ప్రతి రోజు మీ గుండె, కళ్ళు, కిడ్నీలను కాపాడుతుంది. శభాష్.") },
      { id: "worried", label: p("I feel worried", "భయంగా ఉంది"), answer: p("It's natural to worry. Take three slow breaths. Talk to someone you trust, and write your worries down for your doctor. You are not alone.", "భయం సహజమే. మూడుసార్లు నెమ్మదిగా ఊపిరి తీసుకోండి. నమ్మకమైన వారితో మాట్లాడండి, మీ భయాలను డాక్టర్ కోసం రాసుకోండి. మీరు ఒంటరి కాదు.") },
      { id: "lonely", label: p("I feel lonely", "ఒంటరిగా ఉంది"), answer: p("I'm sorry you feel lonely. Call a family member or a friend today, or sit outside with neighbours for a while. Small talks help a lot.", "ఒంటరిగా అనిపిస్తోందంటే బాధగా ఉంది. ఈ రోజు కుటుంబంలో ఎవరికైనా, స్నేహితులకు ఫోన్ చేయండి, లేదా కాసేపు ఇరుగుపొరుగుతో కూర్చోండి. చిన్న మాటలు చాలా సహాయపడతాయి.") },
    ] },
  { id: "review", icon: "📝", title: p("Review my day", "నా రోజు ఎలా గడిచింది"),
    first: p("How did today go?", "ఈ రోజు ఎలా గడిచింది?"),
    options: [
      { id: "all_good", label: p("I took all my medicines", "అన్ని మందులు వేసుకున్నాను"), answer: p("Excellent! You looked after yourself today. Sleep on time and drink enough water.", "అద్భుతం! ఈ రోజు మిమ్మల్ని మీరు బాగా చూసుకున్నారు. సమయానికి నిద్రపోండి, తగినన్ని నీళ్ళు తాగండి.") },
      { id: "missed_some", label: p("I missed some", "కొన్ని మర్చిపోయాను"), answer: p("That's okay — tomorrow is a new day. Don't double up. Keep tablets near your toothbrush or set a phone alarm so you remember.", "పర్వాలేదు — రేపు కొత్త రోజు. రెండు కలిపి వేసుకోవద్దు. గుర్తుండేలా మాత్రలను బ్రష్ దగ్గర పెట్టండి లేదా ఫోన్ అలారం పెట్టండి.") },
      { id: "felt_unwell", label: p("I felt unwell", "బాగోలేదు"), danger: true, answer: p("Thank you for telling me. Note what you felt and when, and tell your doctor. If it is severe now, call 108.", "చెప్పినందుకు ధన్యవాదాలు. ఏం అనిపించింది, ఎప్పుడు అనేది రాసుకుని డాక్టర్‌కు చెప్పండి. ఇప్పుడు తీవ్రంగా ఉంటే 108కి కాల్ చేయండి.") },
    ] },
  { id: "tomorrow", icon: "🌙", title: p("Prepare for tomorrow", "రేపటికి సిద్ధం"),
    first: p("What is happening tomorrow?", "రేపు ఏముంది?"),
    options: [
      { id: "doctor_visit", label: p("Doctor visit", "డాక్టర్ దగ్గరికి"), answer: p("Keep ready: your prescription, medicine strips, test reports, your sugar or BP notes, and your questions. Go a little early.", "సిద్ధం చేసుకోండి: ప్రిస్క్రిప్షన్, మందుల స్ట్రిప్‌లు, పరీక్ష రిపోర్టులు, షుగర్ లేదా బీపీ నోట్స్, మీ ప్రశ్నలు. కొంచెం ముందే వెళ్ళండి."), link: { to: "/appointments", label: p("My appointments", "నా అపాయింట్‌మెంట్లు") } },
      { id: "refill", label: p("Medicines running out", "మందులు అయిపోతున్నాయి"), answer: p("Order today so they are ready tomorrow. Take the old strip or prescription to the shop.", "రేపటికి సిద్ధంగా ఉండేలా ఈ రోజే ఆర్డర్ చేయండి. పాత స్ట్రిప్ లేదా ప్రిస్క్రిప్షన్ షాపుకు తీసుకెళ్ళండి."), link: { to: "/talk", label: p("Order by voice", "మాటతో ఆర్డర్") } },
      { id: "normal", label: p("A normal day", "మామూలు రోజు"), answer: p("Plan your meals and medicine times, keep water nearby, and try a short walk if your doctor allows. Sleep well tonight.", "భోజనం, మందుల సమయాలు ముందే ప్లాన్ చేసుకోండి, నీళ్ళు దగ్గర పెట్టుకోండి, డాక్టర్ అనుమతిస్తే కొంచెం నడవండి. ఈ రాత్రి బాగా నిద్రపోండి.") },
    ] },
  { id: "find", icon: "🔎", title: p("Find my information", "నా ఆరోగ్య వివరాలు"),
    first: p("What do you want to find? Medicines, sugar readings or past appointments?", "మందులు, షుగర్ రీడింగులు లేదా గత అపాయింట్‌మెంట్లు — ఏవి కావాలి?"),
    options: [
      { id: "medicines", label: p("My medicines", "నా మందులు"), answer: p("Here are your medicines and what you recorded.", "మీ మందులు, మీరు నమోదు చేసినవి ఇవి."), link: { to: "/my-info?c=medicines", label: p("Open my medicines", "నా మందులు తెరవండి") } },
      { id: "readings", label: p("Sugar and BP readings", "షుగర్, బీపీ రీడింగ్‌లు"), answer: p("Here are the readings you saved.", "మీరు సేవ్ చేసిన రీడింగ్‌లు ఇవి."), link: { to: "/my-info?c=readings", label: p("Open my readings", "నా రీడింగ్‌లు తెరవండి") } },
      { id: "appointments", label: p("Appointments and tests", "అపాయింట్‌మెంట్లు, పరీక్షలు"), answer: p("Here are your appointments and tests, past and coming.", "మీ గత, రాబోయే అపాయింట్‌మెంట్లు, పరీక్షలు ఇవి."), link: { to: "/my-info?c=appointments", label: p("Open my appointments", "నా అపాయింట్‌మెంట్లు తెరవండి") } },
      { id: "records", label: p("Reports and records", "రిపోర్టులు, రికార్డులు"), answer: p("Here are the reports and records you saved.", "మీరు సేవ్ చేసిన రిపోర్టులు, రికార్డులు ఇవి."), link: { to: "/my-info?c=records", label: p("Open my records", "నా రికార్డులు తెరవండి") } },
    ] },
];

export const topic = (id: string) => TOPICS.find((t) => t.id === id) ?? null;
export const option = (t: Topic, id: string) => t.options.find((o) => o.id === id) ?? null;

// ---------- AI help (server builds the prompt from ids only) ----------
export type AiRequest = { topic: TopicId; option: string; lang: "en" | "te" };
/** Accepts only known ids — nothing typed by the person ever reaches the AI. */
export function validAiRequest(raw: unknown): AiRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { topic?: unknown; option?: unknown; lang?: unknown };
  const t = typeof r.topic === "string" ? topic(r.topic) : null;
  if (!t || typeof r.option !== "string" || !option(t, r.option)) return null;
  if (r.lang !== "en" && r.lang !== "te") return null;
  return { topic: t.id, option: r.option, lang: r.lang };
}

export function aiPrompt(q: AiRequest): string {
  const t = topic(q.topic)!, o = option(t, q.option)!;
  const lang = q.lang === "te" ? "simple spoken Telugu (Telugu script)" : "simple English";
  return [
    "You are a kind, caring health companion for an elderly Indian patient who may not read well.",
    `The patient tapped "${t.title.en}" and then chose "${o.label.en}".`,
    `Reply in ${lang}, in at most 4 short sentences, warm and respectful. Plain text only: no lists, no symbols, no headings.`,
    "General education and encouragement ONLY. Rules you must follow:",
    "- Never name any medicine, never give any dose, quantity, number, time schedule, or sugar/BP target or value.",
    "- Never suggest starting, stopping, changing, skipping or doubling any medicine. Say to follow their own doctor's instructions.",
    "- Do not diagnose. For anything serious or sudden, tell them to call 108 (the only number you may write).",
    "- Do not say anything was done for them; you only give advice.",
    "- Indian home food and daily life examples are welcome.",
  ].join("\n");
}

/** Fail closed: the AI text is refused if it has any digit other than 108, dose words or 'double/stop' advice. */
export function aiSafe(text: string): boolean {
  const s = text.normalize("NFC");
  if (!s.trim() || s.length > 1500) return false;
  const digits = s.replace(/108/g, "").match(/[0-9०-९౦-౯]/g);
  if (digits) return false;
  if (/\b(mg|mcg|ml|units?|iu|mmol|tablets? a day|double (the )?dose|stop taking|skip (the )?dose|increase (the )?dose|reduce (the )?dose)\b/i.test(s)) return false;
  if (/మి\.?గ్రా|రెట్టింపు|డోసు పెంచ|డోసు తగ్గ|మందు ఆపి|మానేయండి/.test(s)) return false;
  return true;
}

// ---------- danger words (typed or spoken by the patient anywhere on the page) ----------
const DANGER = /chest pain|breathless|can'?t breathe|faint|unconscious|fits|seizure|stroke|heavy bleeding|suicide|kill myself|ఛాతీ నొప్పి|ఊపిరి ఆడ|స్పృహ|మూర్ఛ|ఫిట్స్|రక్తస్రావం|చనిపోవాల/i;
export const isDanger = (s: string) => DANGER.test(s.normalize("NFC"));

export const compUi = {
  title: p("My daily companion", "నా రోజువారీ తోడు"),
  open: p("💛 My daily companion", "💛 నా రోజువారీ తోడు"),
  pick: p("What shall we do?", "ఏం చేద్దాం?"),
  emergency: p("🚑 Feeling very unwell? Call 108", "🚑 చాలా బాగోలేదా? 108కి కాల్ చేయండి"),
  replay: p("Replay", "మళ్ళీ వినండి"), stop: p("Stop", "ఆపండి"), mute: p("Mute", "మ్యూట్"), unmute: p("Sound on", "శబ్దం ఆన్"),
  back: p("Back", "వెనక్కి"), home: p("Home", "మొదటికి"),
  more: p("More help (free AI)", "ఇంకా సహాయం (ఉచిత AI)"),
  moreNote: p("Sends only this button's topic to Google's free Gemma AI — never your name, medicines or readings.", "ఈ బటన్ విషయం మాత్రమే గూగుల్ ఉచిత Gemma AIకి వెళ్తుంది — మీ పేరు, మందులు, రీడింగ్‌లు ఎప్పుడూ వెళ్ళవు."),
  thinking: p("Getting more help…", "ఇంకా సహాయం తెస్తున్నాను…"),
  aiFrom: p("From free AI — general advice only. Follow your own doctor.", "ఉచిత AI నుండి — సాధారణ సలహా మాత్రమే. మీ డాక్టర్ మాటే పాటించండి."),
  aiBusy: p("Free AI is busy or not available right now. The advice above is enough for today.", "ఉచిత AI ఇప్పుడు అందుబాటులో లేదు. పై సలహా ఈ రోజుకు సరిపోతుంది."),
  aiRefused: p("The AI answer did not pass our safety check, so it is not shown.", "AI జవాబు మా భద్రతా పరిశీలనలో నెగ్గలేదు, అందుకే చూపించలేదు."),
  noMeds: p("No medicines saved yet. Add them in My medicines.", "ఇంకా మందులు సేవ్ చేయలేదు. 'నా మందులు'లో చేర్చండి."),
  myMeds: p("My medicines", "నా మందులు"),
  noVoice: p("This phone has no voice for this language; please read the text. To hear Telugu: Settings → Text-to-speech → Google → install Telugu.", "ఈ ఫోన్‌లో ఈ భాషకు వాయిస్ లేదు; అక్షరాలు చదవండి. తెలుగు వినాలంటే: సెట్టింగ్స్ → టెక్స్ట్-టు-స్పీచ్ → గూగుల్ → తెలుగు."),
  share: p("Send to WhatsApp", "వాట్సాప్‌కు పంపండి"),
  boundary: p("General help only. It does not replace your doctor. Nothing here changes your treatment.", "సాధారణ సహాయం మాత్రమే. డాక్టర్‌కు బదులు కాదు. ఇక్కడ ఏదీ మీ చికిత్సను మార్చదు."),
};
