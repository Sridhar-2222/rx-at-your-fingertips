import type { ReachArea, ReachItem } from "./reach-home";

export type BenefitText = { en: string; te: string };
const p = (en: string, te: string): BenefitText => ({ en, te });

// Display names are separate from stable feature IDs and saved links.
export const AREA_BENEFITS: Record<string, BenefitText> = {
  "chemist-sell": p("Record a sale", "అమ్మకం నమోదు చేయండి"),
  "chemist-buy": p("Save my purchase bill", "కొనుగోలు బిల్లు దాచండి"),
  "chemist-stock": p("Check my stock", "నా సరుకు చూడండి"),
  "chemist-order": p("Order missing medicines", "లేని మందులు తెప్పించండి"),
  "chemist-patients": p("Help my patients", "నా పేషెంట్లకు సహాయం"),
  "chemist-money": p("See my money", "నా డబ్బు లెక్క చూడండి"),
  "chemist-reports": p("See shop activity", "షాప్ పనులు చూడండి"),
  "chemist-staff": p("Manage my staff", "నా సిబ్బంది పనులు"),
  "chemist-documents": p("Find my papers", "నా పత్రాలు వెతకండి"),
  "chemist-learn": p("Watch & learn", "చూసి నేర్చుకోండి"),
  "distributor-orders": p("Fill chemist orders", "కెమిస్ట్ ఆర్డర్లు పంపండి"),
  "distributor-chemists": p("Connect my chemists", "నా కెమిస్టులను కలపండి"),
  "distributor-dues": p("Collect my dues", "నా బాకీలు వసూలు"),
  "distributor-stock": p("Share available stock", "ఉన్న సరుకు చూపండి"),
  "distributor-returns": p("Handle returned items", "తిరిగొచ్చిన సరుకు చూడండి"),
  "distributor-reports": p("See business results", "వ్యాపార లెక్క చూడండి"),
  "distributor-accounts": p("See profit & GST", "లాభం, GST చూడండి"),
  "distributor-learn": p("Watch & learn", "చూసి నేర్చుకోండి"),
  "doctor-profile": p("Let patients find me", "పేషెంట్లకు నా వివరాలు"),
  "doctor-announce": p("Tell my patients", "నా పేషెంట్లకు చెప్పండి"),
  "doctor-videos": p("Share health videos", "ఆరోగ్య వీడియోలు పంచండి"),
  "doctor-referrals": p("Find referral services", "పంపేందుకు సేవలు వెతకండి"),
  "doctor-patient-care": p("Care for my patients", "నా పేషెంట్ల సంరక్షణ"),
  "doctor-documents": p("Find clinic papers", "క్లినిక్ పత్రాలు వెతకండి"),
  "hospital-profile": p("Show hospital details", "ఆసుపత్రి వివరాలు చూపండి"),
  "hospital-announce": p("Tell our patients", "పేషెంట్లకు చెప్పండి"),
  "hospital-accounts": p("See hospital accounts", "ఆసుపత్రి లెక్క చూడండి"),
  "hospital-videos": p("Share health videos", "ఆరోగ్య వీడియోలు పంచండి"),
  "hospital-referrals": p("Find referral services", "పంపేందుకు సేవలు వెతకండి"),
  "hospital-patient-care": p("Help our patients", "పేషెంట్లకు సహాయం"),
  "hospital-departments": p("Run our departments", "విభాగాల పనులు చూడండి"),
  "patient-records": p("Find my reports", "నా రిపోర్టులు వెతకండి"),
  "patient-medicines": p("Manage my medicines", "నా మందులు చూసుకోండి"),
  "patient-order": p("Order my medicines", "నా మందులు తెప్పించండి"),
  "patient-doctors": p("Find a doctor", "డాక్టర్‌ను వెతకండి"),
  "patient-hospitals": p("Find a hospital or lab", "ఆసుపత్రి, ల్యాబ్ వెతకండి"),
  "patient-emergency": p("Get emergency help", "అత్యవసర సహాయం"),
  "patient-health": p("Track my health", "నా ఆరోగ్యం నమోదు"),
  "patient-news": p("See health updates", "ఆరోగ్య సమాచారం చూడండి"),
};

const TASK_BENEFITS: Record<string, BenefitText> = {
  "Sales slip": p("Save a sales slip", "అమ్మకాల స్లిప్ దాచండి"),
  "GST invoice": p("Make a GST bill", "GST బిల్లు చేయండి"),
  "Purchase bill (GST)": p("Save bill for GST", "GST కోసం బిల్లు దాచండి"),
  "Purchase bill": p("Add bill to my stock", "బిల్లు సరుకు చేర్చండి"),
  "Distributor bills": p("Find supplier bills", "సరఫరాదారు బిల్లులు వెతకండి"),
  "Returns": p("Return items to supplier", "సరుకు తిరిగి పంపండి"),
  "Purchases & sales": p("See stock coming & going", "వచ్చిన, పోయిన సరుకు"),
  "Stock book": p("See today's stock", "ఈరోజు సరుకు లెక్క"),
  "Products": p("Add or count my stock", "సరుకు చేర్చండి, లెక్కించండి"),
  "Quick photos": p("Add stock by photos", "ఫోటోలతో సరుకు చేర్చండి"),
  "Product photos": p("Add many product photos", "చాలా ఉత్పత్తి ఫోటోలు"),
  "Check & confirm": p("Check my photo readings", "ఫోటో వివరాలు తనిఖీ"),
  "Expiry": p("Find expiring medicines", "గడువు దగ్గర మందులు"),
  "Special drugs": p("Record scheduled medicines", "షెడ్యూల్డ్ మందులు నమోదు"),
  "Shortage list": p("List missing medicines", "లేని మందుల జాబితా"),
  "Send & track orders": p("Send or track my order", "ఆర్డర్ పంపండి, చూడండి"),
  "Patient register": p("Add or find a patient", "పేషెంట్ చేర్చండి, వెతకండి"),
  "Read prescription": p("Read a prescription photo", "మందుల చీటీ చదవండి"),
  "Pre-orders": p("See patient requests", "పేషెంట్ అభ్యర్థనలు"),
  "Patient orders": p("See patient requests", "పేషెంట్ అభ్యర్థనలు"),
  "Join poster": p("Let patients join my shop", "పేషెంట్లను షాప్‌లో చేర్చండి"),
  "Today & accounts": p("See cash & expenses", "నగదు, ఖర్చులు చూడండి"),
  "Dues": p("See what I owe suppliers", "ఇవ్వాల్సిన బాకీలు"),
  "Profit & GST": p("See profit & GST", "లాభం, GST చూడండి"),
  "Stock report": p("See stock by date", "తేదీల వారీ సరుకు"),
  "Stock check": p("Find stock differences", "సరుకు తేడాలు వెతకండి"),
  "Team commands": p("Use my saved AI requests", "దాచిన AI సూచనలు వాడండి"),
  "Attendance & advances": p("See attendance & salaries", "హాజరు, జీతాలు చూడండి"),
  "Prescriptions": p("Find prescription photos", "మందుల చీటీలు వెతకండి"),
  "My health": p("Open my health records", "నా ఆరోగ్య పత్రాలు"),
  "New orders": p("Check & fill orders", "ఆర్డర్లు చూసి పంపండి"),
  "My chemists & invites": p("Add or find my chemists", "నా కెమిస్టులను కలపండి"),
  "Outstanding & payments": p("See dues & record payment", "బాకీలు, చెల్లింపులు"),
  "Upload stock": p("Share my stock file", "నా సరుకు ఫైల్ పంచండి"),
  "Returns to decide": p("Accept or reject returns", "రిటర్న్‌లపై నిర్ణయం"),
  "Business analytics": p("Check income & expenses", "ఆదాయం, ఖర్చులు చూడండి"),
  "Business reports": p("Check income & expenses", "ఆదాయం, ఖర్చులు చూడండి"),
  "My profile": p("Update my public details", "నా వివరాలు మార్చండి"),
  "Hospital profile": p("Update hospital details", "ఆసుపత్రి వివరాలు మార్చండి"),
  "New notice": p("Share a health notice", "ఆరోగ్య ప్రకటన పంచండి"),
  "Publish video": p("Share a health video", "ఆరోగ్య వీడియో పంచండి"),
  "Saved records": p("Open my saved reports", "దాచిన రిపోర్టులు తెరవండి"),
  "On WhatsApp": p("Connect my WhatsApp", "నా వాట్సాప్ కలపండి"),
  "My medicines": p("See my medicine list", "నా మందుల జాబితా"),
  "Refill reminders": p("Remind me to refill", "మందులు తెచ్చుకునే గుర్తు"),
  "My shops & orders": p("Order from my chemist", "నా షాప్‌కు ఆర్డర్"),
  "Vital check": p("Record BP, sugar & sleep", "BP, షుగర్, నిద్ర నమోదు"),
  "Diet plan": p("Prepare my food plan", "నా ఆహార ప్రణాళిక"),
  "Videos": p("Watch health videos", "ఆరోగ్య వీడియోలు చూడండి"),
  "Health alerts": p("See camps & health notices", "క్యాంపులు, ఆరోగ్య ప్రకటనలు"),
};

export const benefitUi = {
  choose: p("What would you like to do?", "మీరు ఏం చేయాలనుకుంటున్నారు?"),
  back: p("Back", "వెనక్కి"),
  home: p("Home", "హోమ్"),
  ask: p("Say or type what I need", "కావలసింది చెప్పండి, రాయండి"),
  findMedicine: p("Find my medicine", "నా మందు వెతకండి"),
  findCare: p("Find medicines or care", "మందులు, వైద్య సేవలు వెతకండి"),
  records: p("Find my saved reports", "దాచిన రిపోర్టులు వెతకండి"),
  health: p("Record BP, sugar & sleep", "BP, షుగర్, నిద్ర నమోదు"),
  reminders: p("Remind me to refill", "మందులు తెచ్చుకునే గుర్తు"),
  more: p("More things I can do", "నేను చేయగల మరిన్ని పనులు"),
  start: p("Choose a task", "ఒక పని ఎంచుకోండి"),
  review: p("Check my order", "నా ఆర్డర్ సరిచూడండి"),
  edit: p("Change details", "వివరాలు మార్చండి"),
  send: p("Send this order", "ఈ ఆర్డర్ పంపండి"),
};

export const areaBenefit = (area: ReachArea): BenefitText => AREA_BENEFITS[area.id] ?? area.title;
export const itemBenefit = (item: Pick<ReachItem, "title">): BenefitText => TASK_BENEFITS[item.title.en] ?? item.title;

export type OrderTask = "orders" | "new" | "dues" | "returns" | "partners" | "stock";
export const ORDER_TASKS: Record<OrderTask, BenefitText> = {
  orders: p("Track orders & bills", "ఆర్డర్లు, బిల్లులు చూడండి"),
  new: p("Send a new order", "కొత్త ఆర్డర్ పంపండి"),
  dues: p("See dues & payments", "బాకీలు, చెల్లింపులు"),
  returns: p("Handle returned items", "రిటర్న్ సరుకు పనులు"),
  partners: p("Connect shops", "షాపులను కలపండి"),
  stock: p("Choose who sees stock", "సరుకు ఎవరికి చూపాలి"),
};
export function orderTask(value: unknown, kind?: string): OrderTask {
  const task = typeof value === "string" && Object.hasOwn(ORDER_TASKS, value) ? value as OrderTask : "orders";
  if ((kind === "chemist" && task === "stock") || (kind === "distributor" && task === "new")) return "orders";
  return task;
}
export type HealthTask = "records" | "health" | "reminders" | "more";
export function healthTask(value: unknown): HealthTask {
  return value === "health" || value === "reminders" || value === "more" ? value : "records";
}

/** Intent travels in the URL, so refresh, sharing and browser Back retain the selected job. */
export function itemSearch(area: ReachArea, item: ReachItem): { task?: OrderTask | HealthTask } {
  if (item.to === "/orders") {
    const name = item.title.en;
    const task: OrderTask = /Returns/.test(name) ? "returns"
      : /Dues|Outstanding/.test(name) ? "dues"
      : /chemists|invites/.test(name) ? "partners" : "orders";
    return { task };
  }
  if (item.to === "/my-records") {
    return { task: item.title.en === "Vital check" ? "health" : item.title.en === "Refill reminders" ? "reminders" : "records" };
  }
  return {};
}

/** Only these UI intents may survive sign-in. No arbitrary query strings or destinations. */
export function privateTask(path: unknown, value: unknown): OrderTask | HealthTask | undefined {
  if (typeof value !== "string") return undefined;
  if (path === "/orders" && Object.hasOwn(ORDER_TASKS, value)) return value as OrderTask;
  if (path === "/my-records" && ["records", "health", "reminders", "more"].includes(value)) return value as HealthTask;
  return undefined;
}
