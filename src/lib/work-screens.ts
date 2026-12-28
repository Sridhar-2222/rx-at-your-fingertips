// Owner's work screens (12 Dec 2026: "use these screens. This will remain as it is in the app. No extra word from you.").
// Words are copied exactly from the owner's 9 screenshots. Where a screenshot was cut off, only what was visible is here
// (screens 15, 16, 19, 20, 23, 24, 31, 32 may have more buttons; 19, 20, 23, 24 titles were not visible).
// `to` = the screen a button opens (only where the button names that screen); other buttons are not connected yet.
export type Tone = "green" | "blue" | "darkgreen" | "purple" | "brown" | "slate" | "teal";
export type WsButton = { label: string; tone?: Tone; to?: string };
export type WsScreen = { id: string; title: string; tone: Tone; buttons: WsButton[] };

const b = (label: string, to?: string, tone?: Tone): WsButton => ({ label, ...(to ? { to } : {}), ...(tone ? { tone } : {}) });

export const SCREENS: WsScreen[] = [
  { id: "01", title: "WhatsApp Bot", tone: "green", buttons: [b("ఉద్యోగాలు • ఉపాధి • వ్యాపారం", "02"), b("భరోసే ఆరోగ్యం"), b("దేవాలయాలు"), b("ప్రయాణ సహాయం")] },
  { id: "02", title: "BHAROSE HOME", tone: "blue", buttons: [
    b("ఉద్యోగం కావాలి", "03", "blue"), b("ఉద్యోగులు కావాలి", "07", "darkgreen"), b("పని కావాలి", "09", "purple"),
    b("పనివారు కావాలి", "13", "brown"), b("ఆదాయ అవకాశాలు", "17", "slate"), b("నా వ్యాపారం", "21", "teal")] },
  { id: "03", title: "ఉద్యోగం కావాలి", tone: "blue", buttons: [b("ఉద్యోగాలు వెతకండి", "04"), b("నా వివరాలు"), b("నా రెస్యూమ్", "05"), b("నా దరఖాస్తులు", "06"), b("సేవ్ చేసినవి"), b("ఉద్యోగ సమాచారం")] },
  { id: "04", title: "ఉద్యోగాల ఎంపిక", tone: "blue", buttons: [b("చదువు ఆధారంగా"), b("అనుభవం ఆధారంగా"), b("అనుభవం లేకుండా"), b("పార్ట్ టైమ్"), b("ఇంటి నుంచి"), b("దగ్గరలో ఉద్యోగాలు")] },
  { id: "05", title: "నా రెస్యూమ్", tone: "blue", buttons: [b("తయారు చేయండి"), b("అప్లోడ్"), b("సవరించండి"), b("డౌన్‌లోడ్")] },
  { id: "06", title: "నా దరఖాస్తులు", tone: "blue", buttons: [b("దరఖాస్తులు"), b("షార్ట్‌లిస్ట్"), b("ఇంటర్వ్యూలు"), b("ఉద్యోగ నిర్ధారణ")] },
  { id: "07", title: "ఉద్యోగులు కావాలి", tone: "darkgreen", buttons: [b("ఉద్యోగ ప్రకటన", "08"), b("ఉద్యోగుల వెతుకులాట"), b("దరఖాస్తులు"), b("నా ప్రకటనలు"), b("ఇంటర్వ్యూలు"), b("నా సంస్థ")] },
  { id: "08", title: "ఉద్యోగ ప్రకటన", tone: "darkgreen", buttons: [b("సంస్థ పేరు"), b("ఉద్యోగం పేరు"), b("విద్యార్హత"), b("అనుభవం"), b("జీతం"), b("పని సమయం"), b("ప్రాంతం"), b("ప్రకటించండి")] },
  { id: "09", title: "పని కావాలి", tone: "purple", buttons: [b("నా వృత్తి", "10"), b("నా వివరాలు", "11"), b("పనికి రెడీ", "12"), b("దగ్గరలో పనులు"), b("వచ్చిన పనులు"), b("చేసిన పనులు")] },
  { id: "10", title: "నా వృత్తి", tone: "purple", buttons: [b("మేస్త్రీ"), b("ప్లంబర్"), b("ఎలక్ట్రీషియన్"), b("పెయింటర్"), b("డ్రైవర్"), b("వంట పని"), b("ఇంటి పని"), b("కూలీ"), b("వ్యవసాయం"), b("ఇతర పనులు")] },
  { id: "11", title: "నా వివరాలు", tone: "purple", buttons: [b("నా పేరు"), b("నా వయసు"), b("నా ఊరు"), b("నా ఏరియా"), b("నా అనుభవం"), b("🎙️ మాట్లాడండి")] },
  { id: "12", title: "పనికి రెడీ", tone: "purple", buttons: [b("ఈరోజు రెడీ"), b("రేపు రెడీ"), b("ఈ వారం రెడీ"), b("పనిలో ఉన్నాను")] },
  { id: "13", title: "పనివారు కావాలి", tone: "brown", buttons: [b("పనివారి వెతుకులాట"), b("పని ప్రకటించండి", "14"), b("అత్యవసరం"), b("ఈరోజు రెడీ"), b("నా పనులు"), b("రేటింగ్స్")] },
  { id: "14", title: "పని ప్రకటన", tone: "brown", buttons: [b("ఏం పని?"), b("ఏ ప్రాంతం?"), b("ఎంతమంది?"), b("ఎప్పుడు?"), b("అంచనా కూలీ"), b("పని వ్యవధి"), b("🎙️ మాట్లాడండి"), b("ప్రకటించండి")] },
  { id: "15", title: "పనివారి ఎంపిక", tone: "brown", buttons: [b("అందుబాటులో ఉన్నవారు"), b("పనివారి వివరాలు"), b("ఆహ్వానించండి"), b("సంప్రదించండి")] },
  { id: "16", title: "పని స్థితి", tone: "purple", buttons: [b("కొత్త ఆహ్వానం"), b("అంగీకరించండి"), b("పని ప్రారంభం"), b("పని పూర్తయింది")] },
  { id: "17", title: "ఆదాయ అవకాశాలు", tone: "slate", buttons: [b("పార్ట్ టైమ్"), b("ఇంటి నుంచి"), b("కమిషన్ పనులు"), b("స్వయం ఉపాధి"), b("వ్యాపార అవకాశాలు", "18"), b("నా ఆసక్తులు")] },
  { id: "18", title: "వ్యాపార అవకాశాలు", tone: "slate", buttons: [b("ప్రొడక్ట్ ప్రమోషన్"), b("రిసెల్లింగ్"), b("డిస్ట్రిబ్యూషన్"), b("సేల్స్"), b("డెలివరీ"), b("భాగస్వామ్యం")] },
  { id: "19", title: "", tone: "slate", buttons: [b("పెట్టుబడి లేకుండా"), b("పెట్టుబడితో"), b("ఇంటి వంటలు"), b("టైలరింగ్"), b("ఆన్‌లైన్ పనులు"), b("నా నైపుణ్యంతో")] },
  { id: "20", title: "", tone: "slate", buttons: [b("పని వివరాలు"), b("పెట్టుబడి"), b("అర్హతలు"), b("షరతులు"), b("నాకు ఆసక్తి ఉంది")] },
  { id: "21", title: "నా వ్యాపారం", tone: "teal", buttons: [b("ఆఫర్లు", "22"), b("మిగిలిన స్టాక్"), b("వ్యాపార ప్రచారం"), b("ఉద్యోగులు", "07"), b("పనివారు", "13"), b("ఆదాయ అవకాశాలు", "17"), b("సప్లయర్స్", "28"), b("భాగస్వాములు", "29"), b("వ్యాపార స్పందన", "25"), b("నా వెబ్‌పేజీ", "27")] },
  { id: "22", title: "కొత్త ఆఫర్", tone: "teal", buttons: [b("వస్తువు ఫోటో"), b("వస్తువు పేరు"), b("పాత ధర"), b("ఆఫర్ ధర"), b("స్టాక్"), b("చివరి తేదీ"), b("ప్రకటించండి")] },
  { id: "23", title: "", tone: "teal", buttons: [b("ప్రమోటర్లు"), b("రిసెల్లర్స్"), b("డిస్ట్రిబ్యూటర్స్"), b("సేల్స్ సిబ్బంది"), b("కమిషన్ పనులు"), b("భాగస్వాములు", "29")] },
  { id: "24", title: "", tone: "teal", buttons: [b("వ్యాపార వివరాలు"), b("ఉత్పత్తులు"), b("సేవలు"), b("ఫోటోలు"), b("ప్రత్యేక ఆఫర్లు"), b("షేర్ చేయండి")] },
  { id: "25", title: "వ్యాపార స్పందన", tone: "teal", buttons: [b("నా ఆఫర్లు"), b("చూసినవారు"), b("ఆసక్తి చూపినవారు"), b("వస్తానన్నవారు"), b("అమ్ముడైనవి"), b("అభ్యర్థనలు")] },
  { id: "26", title: "మన ఊరి ఆఫర్లు", tone: "teal", buttons: ["దుస్తులు", "ఫర్నిచర్", "మొబైల్స్", "రెస్టారెంట్లు", "సూపర్ మార్కెట్", "ఆటోమొబైల్", "ఎలక్ట్రికల్స్", "బేకరీలు"].map((l) => b(l, "30")) },
  { id: "27", title: "నా వ్యాపార పేజీ", tone: "teal", buttons: [b("వ్యాపారం పేరు"), b("లోగో"), b("ఫోటోలు"), b("ఉత్పత్తులు"), b("సేవలు"), b("సంప్రదింపు")] },
  { id: "28", title: "సప్లయర్స్", tone: "teal", buttons: [b("ఉత్పత్తి కేటగిరీ"), b("సప్లయర్స్ వెతకండి"), b("ధర వివరాలు"), b("సంప్రదించండి")] },
  { id: "29", title: "భాగస్వాములు", tone: "teal", buttons: [b("అవకాశం ప్రకటించండి"), b("భాగస్వాముల వెతుకులాట"), b("వచ్చిన స్పందనలు"), b("సంప్రదించండి")] },
  { id: "30", title: "ఆఫర్ వివరాలు", tone: "teal", buttons: [b("వస్తువు వివరాలు"), b("ఆఫర్ ధర"), b("నేను వస్తాను"), b("ఫోన్ చేయండి"), b("దారి చూడండి"), b("షేర్ చేయండి")] },
  { id: "31", title: "నా ప్రొఫైల్", tone: "blue", buttons: [b("నా ఉద్యోగం", "03"), b("నేను ఇచ్చిన ఉద్యోగాలు", "07"), b("నా వృత్తి", "10"), b("నేను ఇచ్చిన పనులు", "13")] },
  { id: "32", title: "సాధారణ సేవలు", tone: "blue", buttons: [b("నా సమాచారం"), b("సేవ్ చేసినవి"), b("భాష"), b("నా వివరాల సవరణ"), b("డౌన్‌లోడ్"), b("సహాయం")] },
];

export const screenById = (id: string | undefined) => SCREENS.find((s) => s.id === id) ?? SCREENS[0]!;

/** Back goes to a fixed screen, never out of the page: the first screen whose button opens this one; else 01.
 *  Screens nothing opens yet (15, 16, 19, 20, 23, 24, 26, 30's other parents, 31, 32) go back to 01. */
export function parentOf(id: string): string | null {
  if (id === "01") return null;
  for (const s of SCREENS) if (s.id !== id && s.buttons.some((btn) => btn.to === id)) return s.id;
  return "01";
}

// Owner, 12 Dec 2026 ("connect the buttons to real work"): a button that does not open another screen opens the
// Bharose AI WhatsApp chat with the words that start that screen's real flow (the same words the live bot answers,
// src/lib/work-central.ts). Only the chat words are sent; nothing else is added to the screen.
const WORKER = "నాకు పని కావాలి", SEEKER = "ఉద్యోగం కావాలి", EMPLOYER = "Hi employer",
  NEED = "Hi I need a worker", BIZ = "Hi business", OPP = "Hi business opportunities";
export const SCREEN_CHAT: Record<string, string> = {
  "03": SEEKER, "04": SEEKER, "05": SEEKER, "06": SEEKER,
  "07": EMPLOYER, "08": EMPLOYER,
  "09": WORKER, "10": WORKER, "11": WORKER, "12": WORKER, "16": WORKER,
  "13": NEED, "14": NEED, "15": NEED,
  "17": OPP, "18": OPP, "19": OPP, "20": OPP, "23": OPP, "25": OPP, "26": OPP, "29": OPP, "30": OPP,
  "21": BIZ, "22": BIZ, "24": BIZ, "27": BIZ, "28": BIZ,
  "31": WORKER, "32": WORKER,
};
/** Screen 01 buttons that open an existing page instead of the chat. Health and travel stay unconnected (paused). */
export const PAGE_FOR: Record<string, string> = { "దేవాలయాలు": "/temple/space" };
export function chatWordFor(screenId: string): string | null { return SCREEN_CHAT[screenId] ?? null; }

/** Direct app work: only link to verified backend-backed screens. Existing chat-only functions stay out of this map. */
const DIRECT_WORK: Readonly<Record<string, string>> = {
  "03:నా వివరాలు": "/work/hire?role=seeker&view=resume",
  "04:దగ్గరలో ఉద్యోగాలు": "/work/hire?role=seeker&view=jobs",
  "05:తయారు చేయండి": "/work/hire?role=seeker&view=resume",
  "05:సవరించండి": "/work/hire?role=seeker&view=resume",
  "05:డౌన్‌లోడ్": "/work/hire?role=seeker&view=download",
  "06:దరఖాస్తులు": "/work/hire?role=seeker&view=applied",
  "06:షార్ట్‌లిస్ట్": "/work/hire?role=seeker&view=shortlisted",
  "07:ఉద్యోగ ప్రకటన": "/work/hire?view=post",
  "07:దరఖాస్తులు": "/work/hire?view=posted",
  "07:నా ప్రకటనలు": "/work/hire?view=posted",
  "07:నా సంస్థ": "/business-app?section=settings",
  "08:ప్రకటించండి": "/work/hire?view=post",
  "21:వ్యాపార ప్రచారం": "/business-app?section=catalog",
  "24:వ్యాపార వివరాలు": "/business-app?section=settings",
  "24:ఉత్పత్తులు": "/business-app?section=catalog",
  "24:సేవలు": "/business-app?section=catalog",
  "24:షేర్ చేయండి": "/business-app?section=catalog",
  "25:అభ్యర్థనలు": "/business-app?section=orders",
  "27:వ్యాపారం పేరు": "/business-app?section=settings",
  "27:లోగో": "/business-app?section=settings",
  "27:ఉత్పత్తులు": "/business-app?section=catalog",
  "27:సేవలు": "/business-app?section=catalog",
  "27:సంప్రదింపు": "/business-app?section=settings",
};
export function directWorkPath(screen: string, label: string): string | undefined {
  return DIRECT_WORK[`${screen}:${label}`];
}
