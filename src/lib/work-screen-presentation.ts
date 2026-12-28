// The approved Telugu labels stay precisely as in work-screens.ts. English is the equivalent display label.
import { PAGE_FOR, chatWordFor, directWorkPath, screenById, type WsButton } from "./work-screens";

const WORK_EN: Readonly<Record<string, string>> = {
  "ఉద్యోగాలు • ఉపాధి • వ్యాపారం": "Jobs · Livelihood · Business",
  "భరోసే ఆరోగ్యం": "Bharose Health",
  "దేవాలయాలు": "Temples",
  "ప్రయాణ సహాయం": "Travel help",
  "ఉద్యోగం కావాలి": "Find a job",
  "ఉద్యోగులు కావాలి": "Hire employees",
  "పని కావాలి": "Find work",
  "పనివారు కావాలి": "Hire workers",
  "ఆదాయ అవకాశాలు": "Earning opportunities",
  "నా వ్యాపారం": "My business",
  "ఉద్యోగాలు వెతకండి": "Find jobs",
  "నా వివరాలు": "My details",
  "నా రెస్యూమ్": "My resume",
  "నా దరఖాస్తులు": "My applications",
  "సేవ్ చేసినవి": "Saved",
  "ఉద్యోగ సమాచారం": "Job information",
  "చదువు ఆధారంగా": "By qualification",
  "అనుభవం ఆధారంగా": "By experience",
  "అనుభవం లేకుండా": "No experience",
  "పార్ట్ టైమ్": "Part-time",
  "ఇంటి నుంచి": "From home",
  "దగ్గరలో ఉద్యోగాలు": "Nearby jobs",
  "తయారు చేయండి": "Create",
  "అప్లోడ్": "Upload",
  "సవరించండి": "Edit",
  "డౌన్‌లోడ్": "Download",
  "దరఖాస్తులు": "Applications",
  "షార్ట్‌లిస్ట్": "Shortlist",
  "ఇంటర్వ్యూలు": "Interviews",
  "ఉద్యోగ నిర్ధారణ": "Employment confirmation",
  "ఉద్యోగ ప్రకటన": "Post a job",
  "ఉద్యోగుల వెతుకులాట": "Find employees",
  "నా ప్రకటనలు": "My vacancies",
  "నా సంస్థ": "My organisation",
  "సంస్థ పేరు": "Organisation name",
  "ఉద్యోగం పేరు": "Job title",
  "విద్యార్హత": "Qualification",
  "అనుభవం": "Experience",
  "జీతం": "Salary",
  "పని సమయం": "Working hours",
  "ప్రాంతం": "Area",
  "ప్రకటించండి": "Post",
  "నా వృత్తి": "My trade",
  "పనికి రెడీ": "Ready for work",
  "దగ్గరలో పనులు": "Nearby work",
  "వచ్చిన పనులు": "Work received",
  "చేసిన పనులు": "Work completed",
  "మేస్త్రీ": "Mason",
  "ప్లంబర్": "Plumber",
  "ఎలక్ట్రీషియన్": "Electrician",
  "పెయింటర్": "Painter",
  "డ్రైవర్": "Driver",
  "వంట పని": "Cooking",
  "ఇంటి పని": "Housework",
  "కూలీ": "Labour",
  "వ్యవసాయం": "Agriculture",
  "ఇతర పనులు": "Other work",
  "నా పేరు": "My name",
  "నా వయసు": "My age",
  "నా ఊరు": "My town",
  "నా ఏరియా": "My area",
  "నా అనుభవం": "My experience",
  "🎙️ మాట్లాడండి": "Speak",
  "ఈరోజు రెడీ": "Ready today",
  "రేపు రెడీ": "Ready tomorrow",
  "ఈ వారం రెడీ": "Ready this week",
  "పనిలో ఉన్నాను": "I'm working",
  "పనివారి వెతుకులాట": "Find workers",
  "పని ప్రకటించండి": "Post work",
  "అత్యవసరం": "Emergency",
  "నా పనులు": "My work",
  "రేటింగ్స్": "Ratings",
  "ఏం పని?": "What work?",
  "ఏ ప్రాంతం?": "Which area?",
  "ఎంతమంది?": "How many people?",
  "ఎప్పుడు?": "When?",
  "అంచనా కూలీ": "Estimated wages",
  "పని వ్యవధి": "Duration",
  "అందుబాటులో ఉన్నవారు": "Available workers",
  "పనివారి వివరాలు": "Worker details",
  "ఆహ్వానించండి": "Invite",
  "సంప్రదించండి": "Contact",
  "కొత్త ఆహ్వానం": "New invitation",
  "అంగీకరించండి": "Accept",
  "పని ప్రారంభం": "Start work",
  "పని పూర్తయింది": "Work completed",
  "కమిషన్ పనులు": "Commission work",
  "స్వయం ఉపాధి": "Self-employment",
  "వ్యాపార అవకాశాలు": "Business opportunities",
  "నా ఆసక్తులు": "My interests",
  "ప్రొడక్ట్ ప్రమోషన్": "Product promotion",
  "రిసెల్లింగ్": "Reselling",
  "డిస్ట్రిబ్యూషన్": "Distribution",
  "సేల్స్": "Sales",
  "డెలివరీ": "Delivery",
  "భాగస్వామ్యం": "Partnership",
  "పెట్టుబడి లేకుండా": "No investment",
  "పెట్టుబడితో": "With investment",
  "ఇంటి వంటలు": "Home cooking",
  "టైలరింగ్": "Tailoring",
  "ఆన్‌లైన్ పనులు": "Online work",
  "నా నైపుణ్యంతో": "With my skills",
  "పని వివరాలు": "Work details",
  "పెట్టుబడి": "Investment",
  "అర్హతలు": "Qualifications",
  "షరతులు": "Terms",
  "నాకు ఆసక్తి ఉంది": "I'm interested",
  "ఆఫర్లు": "Offers",
  "మిగిలిన స్టాక్": "Surplus stock",
  "వ్యాపార ప్రచారం": "Business promotion",
  "ఉద్యోగులు": "Employees",
  "పనివారు": "Workers",
  "సప్లయర్స్": "Suppliers",
  "భాగస్వాములు": "Partners",
  "వ్యాపార స్పందన": "Business response",
  "నా వెబ్‌పేజీ": "My webpage",
  "వస్తువు ఫోటో": "Product photo",
  "వస్తువు పేరు": "Product name",
  "పాత ధర": "Old price",
  "ఆఫర్ ధర": "Offer price",
  "స్టాక్": "Stock",
  "చివరి తేదీ": "End date",
  "ప్రమోటర్లు": "Promoters",
  "రిసెల్లర్స్": "Resellers",
  "డిస్ట్రిబ్యూటర్స్": "Distributors",
  "సేల్స్ సిబ్బంది": "Sales staff",
  "వ్యాపార వివరాలు": "Business details",
  "ఉత్పత్తులు": "Products",
  "సేవలు": "Services",
  "ఫోటోలు": "Photos",
  "ప్రత్యేక ఆఫర్లు": "Special offers",
  "షేర్ చేయండి": "Share",
  "నా ఆఫర్లు": "My offers",
  "చూసినవారు": "Views",
  "ఆసక్తి చూపినవారు": "Interested people",
  "వస్తానన్నవారు": "Visitors expected",
  "అమ్ముడైనవి": "Sold",
  "అభ్యర్థనలు": "Requests",
  "వ్యాపారం పేరు": "Business name",
  "లోగో": "Logo",
  "సంప్రదింపు": "Contact information",
  "ఉత్పత్తి కేటగిరీ": "Product category",
  "సప్లయర్స్ వెతకండి": "Find suppliers",
  "ధర వివరాలు": "Price details",
  "అవకాశం ప్రకటించండి": "Post an opportunity",
  "భాగస్వాముల వెతుకులాట": "Find partners",
  "వచ్చిన స్పందనలు": "Responses",
  "వస్తువు వివరాలు": "Product details",
  "నేను వస్తాను": "I'll visit",
  "ఫోన్ చేయండి": "Call",
  "దారి చూడండి": "Directions",
  "నా ఉద్యోగం": "My job",
  "నేను ఇచ్చిన ఉద్యోగాలు": "Jobs I posted",
  "నేను ఇచ్చిన పనులు": "Work I posted",
  "నా సమాచారం": "My information",
  "భాష": "Language",
  "నా వివరాల సవరణ": "Edit my details",
  "సహాయం": "Help",
  "WhatsApp Bot": "WhatsApp Bot",
  "BHAROSE HOME": "Bharose Home",
  "ఉద్యోగాల ఎంపిక": "Job selection",
  "పని ప్రకటన": "Work posting",
  "పనివారి ఎంపిక": "Worker selection",
  "పని స్థితి": "Work status",
  "": "",
  "కొత్త ఆఫర్": "New offer",
  "మన ఊరి ఆఫర్లు": "Local offers",
  "నా వ్యాపార పేజీ": "My business page",
  "ఆఫర్ వివరాలు": "Offer details",
  "నా ప్రొఫైల్": "My profile",
  "సాధారణ సేవలు": "Common services",
  "దుస్తులు": "Clothing",
  "ఫర్నిచర్": "Furniture",
  "మొబైల్స్": "Mobiles",
  "రెస్టారెంట్లు": "Restaurants",
  "సూపర్ మార్కెట్": "Supermarket",
  "ఆటోమొబైల్": "Automobile",
  "ఎలక్ట్రికల్స్": "Electricals",
  "బేకరీలు": "Bakeries",
};
export function workPair(te: string): { te: string; en: string } {
  return { te, en: WORK_EN[te] ?? te };
}

export const WORK_COLOURS = {
  forest: "#123C32", glass: "#1B5947", mint: "#A8F0C9", check: "#C9A6FF", fill: "#F4C7A1", error: "#FF8275", ink: "#F3FFF8",
} as const;

export const WORK_TABS = [
  { id: "03", te: "ఉద్యోగాలు", en: "Jobs" },
  { id: "07", te: "ఉద్యోగులు", en: "Employers" },
  { id: "09", te: "సేవలు", en: "Services" },
  { id: "17", te: "ఆదాయం", en: "Earning" },
  { id: "21", te: "వ్యాపారం", en: "Business" },
] as const;

export type WorkAction =
  | { kind: "screen"; id: string }
  | { kind: "app"; path: string }
  | { kind: "chat"; word: string }
  | { kind: "unavailable" };

export function workAction(screenId: string, btn: WsButton): WorkAction {
  const direct = directWorkPath(screenId, btn.label);
  if (direct) return { kind: "app", path: direct };
  if (btn.to) return { kind: "screen", id: btn.to };
  const page = PAGE_FOR[btn.label];
  if (page) return { kind: "app", path: page };
  const word = chatWordFor(screenId);
  return word ? { kind: "chat", word } : { kind: "unavailable" };
}

const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

/** Never forwards free text to WhatsApp, to AI, or to a remote URL. Only matches approved button labels. */
export function matchWorkAction(screenId: string, input: string): WorkAction | null {
  const q = normalize(input);
  if (!q) return null;
  const buttons = screenById(screenId).buttons.map(btn => ({ pair: workPair(btn.label), action: workAction(screenId, btn) }));
  const tabs = WORK_TABS.map(tab => ({ pair: tab, action: { kind: "screen", id: tab.id } as WorkAction }));
  const entries = [...buttons, ...tabs];
  const exact = entries.filter(e => [e.pair.te, e.pair.en].some(s => normalize(s) === q));
  // Prefer the current screen over an identically labelled global tab; never guess between two current choices.
  if (exact.length === 1) return exact[0]!.action;
  if (exact.length > 1) {
    const first = exact[0]!.action;
    return exact.every(e => JSON.stringify(e.action) === JSON.stringify(first)) ? first : null;
  }
  const partial = entries.filter(e => [e.pair.te, e.pair.en].some(s => normalize(s).startsWith(q)));
  return partial.length === 1 ? partial[0]!.action : null;
}

/** Only the existing catalogue has a real photo attachment flow. All other upload actions stay explicitly unconnected. */
export const cataloguePhotoPath = (screenId: string): string | undefined =>
  ["21", "24", "27"].includes(screenId) ? "/business-app?section=catalog" : undefined;
