// Bharose Business Executive (owner job card, 7 Dec 2026). ONE engine, industry knowledge as data — no separate
// codebases per industry. These are the questions the AI Training Centre asks a business OWNER to learn the business.
// They are questions only: no ready-made answers, prices or content are filled in for any business.
// Topics reuse the bz_kb topics of the bot engine (whatsapp/.../bizvoice.ts) so answers drop into the same table.
// "private" answers (escalation, discount limits) must NEVER go to bz_kb: biz_talk_read shows bz_kb to the public.

export type Lang3 = "te" | "hi" | "en";
export type Say = Record<Lang3, string>;
export type KbTopic = "hours" | "location" | "price" | "contact" | "service" | "policy" | "faq";

export type Industry = "hospital" | "diagnostic" | "pharmacy" | "hotel" | "education" | "realestate" | "automobile" | "retail" | "general";
export const INDUSTRIES: Industry[] = ["hospital", "diagnostic", "pharmacy", "hotel", "education", "realestate", "automobile", "retail", "general"];

export type Question = {
  id: string;
  /** bz_kb topic the answer is saved under; null = private, kept out of the public knowledge base. */
  topic: KbTopic | null;
  required: boolean;
  ask: Say;
};

const q = (id: string, topic: KbTopic | null, required: boolean, te: string, hi: string, en: string): Question =>
  ({ id, topic, required, ask: { te, hi, en } });

/** Asked of every business, whatever the industry. */
export const CORE: Question[] = [
  q("profile", "service", true, "మీ వ్యాపారం పేరు, మీరు ఏం చేస్తారో చెప్పండి.", "अपने व्यवसाय का नाम और आप क्या करते हैं, बताइए।", "Tell me your business name and what you do."),
  q("address", "location", true, "మీ చిరునామా, గుర్తు (ల్యాండ్‌మార్క్) చెప్పండి.", "अपना पता और पास का निशान (लैंडमार्क) बताइए।", "What is your address and a nearby landmark?"),
  q("hours", "hours", true, "మీ పని వేళలు, సెలవు రోజులు చెప్పండి.", "आपके काम के घंटे और छुट्टी के दिन बताइए।", "What are your working hours and holidays?"),
  q("contact", "contact", true, "కస్టమర్లు ఏ నంబర్‌కు ఫోన్ చేయాలి?", "ग्राहक किस नंबर पर फ़ोन करें?", "Which number should customers call?"),
  q("services", "service", true, "మీ సేవలు లేదా ఉత్పత్తులు ఏమిటి?", "आपकी सेवाएँ या उत्पाद क्या हैं?", "What services or products do you offer?"),
  q("prices", "price", true, "ముఖ్యమైన ధరలు, ప్యాకేజీలు చెప్పండి.", "मुख्य दाम और पैकेज बताइए।", "What are your main prices and packages?"),
  q("staff", "service", false, "కస్టమర్లు ఎవరిని కలవచ్చు? (పేరు, విభాగం, సమయం)", "ग्राहक किससे मिल सकते हैं? (नाम, विभाग, समय)", "Who can customers meet? (name, department, time)"),
  q("policies", "policy", false, "అడ్వాన్స్, రద్దు, రీఫండ్ నియమాలు ఏమిటి?", "एडवांस, रद्द करने और रिफ़ंड के नियम क्या हैं?", "What are your advance, cancellation and refund rules?"),
  q("faq", "faq", false, "కస్టమర్లు ఎక్కువగా అడిగే ప్రశ్నలు, వాటి జవాబులు చెప్పండి.", "ग्राहक अक्सर क्या पूछते हैं, और उसका जवाब क्या है?", "What do customers ask most often, and what is the answer?"),
  q("special", "faq", false, "మిగతావారి కంటే మీ ప్రత్యేకత ఏమిటి?", "दूसरों से आप में क्या ख़ास है?", "What makes you different from others?"),
  q("escalation", null, true, "నేను జవాబు చెప్పలేనప్పుడు కస్టమర్‌ను ఎవరికి కలపాలి? (పేరు, నంబర్)", "जब मैं जवाब न दे सकूँ, तो ग्राहक को किससे जोड़ूँ? (नाम, नंबर)", "When I cannot answer, who should I connect the customer to? (name, number)"),
];

/** Extra questions per industry (asked after CORE). */
export const EXTRA: Record<Industry, Question[]> = {
  hospital: [
    q("doctors", "hours", true, "డాక్టర్ల పేర్లు, విభాగాలు, ఓపీ సమయాలు చెప్పండి.", "डॉक्टरों के नाम, विभाग और ओपीडी समय बताइए।", "Doctors' names, departments and OP timings?"),
    q("emergency", "service", true, "ఎమర్జెన్సీ 24 గంటలు ఉంటుందా? ఏ నంబర్?", "क्या इमरजेंसी 24 घंटे है? कौन सा नंबर?", "Is emergency open 24 hours? Which number?"),
    q("consult_fee", "price", true, "కన్సల్టేషన్ ఫీజు ఎంత?", "परामर्श शुल्क कितना है?", "What is the consultation fee?"),
    q("insurance", "policy", false, "ఏ ఇన్సూరెన్స్‌లు, ఆరోగ్యశ్రీ తీసుకుంటారు?", "कौन से बीमा या सरकारी योजनाएँ लेते हैं?", "Which insurance or government schemes do you accept?"),
  ],
  diagnostic: [
    q("tests", "price", true, "ముఖ్యమైన పరీక్షలు, ధరలు చెప్పండి.", "मुख्य जाँचें और उनके दाम बताइए।", "Main tests and their prices?"),
    q("preparation", "service", true, "పరీక్షకు ముందు మీరు ఆమోదించిన సూచనలు (ఉపవాసం మొదలైనవి) చెప్పండి.", "जाँच से पहले आपके मंज़ूर किए निर्देश (उपवास आदि) बताइए।", "Your approved preparation instructions (fasting etc.)?"),
    q("home_collection", "service", false, "ఇంటికి వచ్చి శాంపిల్ తీసుకుంటారా? ఏ ప్రాంతాలు, ఛార్జ్?", "क्या घर से सैंपल लेते हैं? कौन से इलाके, कितना शुल्क?", "Do you collect samples at home? Which areas, what charge?"),
    q("report_time", "hours", false, "రిపోర్ట్ ఎంత సమయంలో వస్తుంది?", "रिपोर्ट कितने समय में मिलती है?", "How long until reports are ready?"),
  ],
  pharmacy: [
    q("order_how", "policy", true, "కస్టమర్లు మందులు ఎలా ఆర్డర్ చేయాలి? (ఫోన్, లిస్ట్ పంపడం, షాప్‌కు రావడం)", "ग्राहक दवाइयाँ कैसे ऑर्डर करें? (फ़ोन, लिस्ट भेजकर, दुकान पर आकर)", "How should customers order medicines? (call, send a list, visit)"),
    q("delivery", "policy", false, "డోర్ డెలివరీ ఉందా? ఏ ప్రాంతాలు, ఛార్జ్?", "क्या होम डिलीवरी है? कौन से इलाके, कितना शुल्क?", "Do you deliver? Which areas, what charge?"),
    q("generics", "service", false, "జనరిక్ మందులు, సర్జికల్ వస్తువులు ఉన్నాయా?", "क्या जेनेरिक दवाइयाँ और सर्जिकल सामान हैं?", "Do you stock generic medicines and surgical items?"),
    q("health_checks", "service", false, "బీపీ, షుగర్ చెక్ వంటి సేవలు ఉన్నాయా?", "क्या बीपी, शुगर जाँच जैसी सेवाएँ हैं?", "Do you offer BP or sugar checks?"),
  ],
  hotel: [
    q("rooms_halls", "service", true, "గదులు, హాళ్లు, ఎంత మంది పడతారు?", "कमरे और हॉल कौन से हैं, कितने लोग आ सकते हैं?", "Which rooms and halls, and how many people do they hold?"),
    q("tariffs", "price", true, "గది, హాల్ అద్దెలు చెప్పండి.", "कमरे और हॉल का किराया बताइए।", "Room and hall tariffs?"),
    q("food", "price", false, "భోజనం ప్యాకేజీలు, ఒక్కొక్కరికి ధర?", "खाने के पैकेज और प्रति व्यक्ति दाम?", "Food packages and price per plate?"),
    q("events", "service", false, "ఏ కార్యక్రమాలు చేస్తారు? (పెళ్లి, పుట్టినరోజు, మీటింగ్)", "कौन से कार्यक्रम करते हैं? (शादी, जन्मदिन, मीटिंग)", "Which events do you host? (wedding, birthday, meeting)"),
  ],
  education: [
    q("courses", "service", true, "కోర్సులు, అర్హతలు చెప్పండి.", "कोर्स और योग्यता बताइए।", "Courses and eligibility?"),
    q("fees", "price", true, "ఫీజులు, స్కాలర్‌షిప్‌లు చెప్పండి.", "फ़ीस और छात्रवृत्ति बताइए।", "Fees and scholarships?"),
    q("admission", "policy", true, "అడ్మిషన్ ఎలా? ఏ పత్రాలు కావాలి? చివరి తేదీ?", "दाख़िला कैसे? कौन से काग़ज़? आख़िरी तारीख़?", "How do admissions work? Which documents? Last date?"),
    q("hostel_transport", "service", false, "హాస్టల్, బస్సు సౌకర్యం ఉందా?", "क्या हॉस्टल और बस की सुविधा है?", "Is there hostel and transport?"),
  ],
  realestate: [
    q("projects", "service", true, "ప్రాజెక్టులు, ప్రాంతాలు, ప్లాట్/ఫ్లాట్ సైజులు చెప్పండి.", "प्रोजेक्ट, इलाके और प्लॉट/फ़्लैट के साइज़ बताइए।", "Projects, locations and plot/flat sizes?"),
    q("price_range", "price", true, "ఆమోదించిన ధరలు, చెల్లింపు విధానం చెప్పండి.", "मंज़ूर दाम और भुगतान की शर्तें बताइए।", "Approved prices and payment terms?"),
    q("approvals", "policy", false, "అనుమతులు (DTCP/RERA మొదలైనవి) ఏమున్నాయి?", "कौन सी मंज़ूरियाँ (RERA आदि) हैं?", "Which approvals (RERA etc.) do you have?"),
    q("site_visit", "hours", false, "సైట్ విజిట్ ఏ రోజులు, ఏ సమయం?", "साइट विज़िट किन दिनों, किस समय?", "Site visit days and times?"),
  ],
  automobile: [
    q("models", "service", true, "మోడళ్లు, వేరియంట్లు చెప్పండి.", "मॉडल और वेरिएंट बताइए।", "Models and variants?"),
    q("onroad", "price", true, "ఆన్-రోడ్ ధరలు, ఆఫర్లు చెప్పండి.", "ऑन-रोड दाम और ऑफ़र बताइए।", "On-road prices and offers?"),
    q("test_drive", "service", false, "టెస్ట్ డ్రైవ్ ఎలా బుక్ చేయాలి?", "टेस्ट ड्राइव कैसे बुक करें?", "How is a test drive booked?"),
    q("service_centre", "hours", false, "సర్వీస్ సెంటర్ వేళలు, బుకింగ్ విధానం?", "सर्विस सेंटर का समय और बुकिंग का तरीका?", "Service centre hours and booking?"),
  ],
  retail: [
    q("catalogue", "service", true, "మీరు అమ్మే ముఖ్యమైన వస్తువులు, బ్రాండ్లు చెప్పండి.", "आप कौन सी मुख्य चीज़ें और ब्रांड बेचते हैं?", "Main items and brands you sell?"),
    q("delivery", "policy", false, "డోర్ డెలివరీ ఉందా? ఏ ప్రాంతాలు, ఛార్జ్?", "क्या होम डिलीवरी है? कौन से इलाके, कितना शुल्क?", "Do you deliver? Which areas, what charge?"),
    q("bulk", "price", false, "హోల్‌సేల్, బల్క్ ఆర్డర్ ధరలు ఉన్నాయా?", "क्या थोक या बल्क ऑर्डर के दाम हैं?", "Wholesale or bulk order prices?"),
  ],
  general: [],
};

/** Clinical guard: hospitals and diagnostic centres never diagnose, prescribe or promise clinical results. */
export const NO_CLINICAL_ADVICE: Industry[] = ["hospital", "diagnostic", "pharmacy"];

export function questionsFor(industry: Industry): Question[] {
  return [...CORE, ...EXTRA[industry]];
}

/** Word or phrase from the owner → industry (Telugu, Hindi, English). Unknown → "general". */
export function industryOf(text: string): Industry {
  const t = text.toLowerCase();
  if (/hospital|clinic|ఆసుపత్రి|హాస్పిటల్|క్లినిక్|अस्पताल|क्लिनिक/.test(t)) return "hospital";
  if (/pharmacy|chemist|medical shop|medicals|మెడికల్|ఫార్మసీ|మందుల షాప్|फार्मेसी|दवा की दुकान|मेडिकल/.test(t)) return "pharmacy";
  if (/diagnostic|lab|scan|ల్యాబ్|డయాగ్నస్టిక్|स्कैन|लैब|जाँच/.test(t)) return "diagnostic";
  if (/hotel|lodge|function hall|banquet|హోటల్|ఫంక్షన్ హాల్|లాడ్జ్|होटल|बैंक्वेट/.test(t)) return "hotel";
  if (/school|college|coaching|institute|academy|స్కూల్|కాలేజ్|కోచింగ్|స్కూలు|स्कूल|कॉलेज|कोचिंग/.test(t)) return "education";
  if (/real estate|construction|plot|villa|apartment|builder|రియల్ ఎస్టేట్|ప్లాట్|నిర్మాణ|प्लॉट|बिल्डर|रियल एस्टेट/.test(t)) return "realestate";
  if (/showroom|automobile|car|bike|service centre|service center|షోరూమ్|కార్|బైక్|शोरूम|गाड़ी|कार/.test(t)) return "automobile";
  if (/shop|store|retail|wholesale|mart|traders|షాప్|దుకాణం|హోల్‌సేల్|दुकान|थोक/.test(t)) return "retail";
  return "general";
}

/** Business kind saved in bz_businesses → the industry whose questions the Training Centre asks. */
export function industryOfKind(kind: string): Industry {
  if (kind === "hospital" || kind === "clinic") return "hospital";
  if (kind === "shop") return "retail";
  return (INDUSTRIES as string[]).includes(kind) ? (kind as Industry) : "general";
}
