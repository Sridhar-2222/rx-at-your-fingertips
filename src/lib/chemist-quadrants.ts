// Chemist AI master structure (owner job card "CHEMIST AI MASTER RESTRUCTURING", 5 Dec 2026).
// Four quadrants outside, eight entry points, and inside each entry the chemist's real problems ("suffering"), their
// usual causes and ALTERNATIVE solutions. A solution either opens an EXISTING screen (`to`) or is honestly marked
// "not built yet" (no `to`). Nothing here reads or writes data; it only connects what exists.
// Tests (chemist-quadrants.test.ts): every `to` is a real route, every old chemist screen is reachable from a quadrant,
// 4 quadrants x 2 entries, every problem has causes and at least two solutions.

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type QuadrantId = "growth" | "stock" | "money" | "support";
export type EntryId = "walk-in" | "reach-out" | "stock-now" | "stock-in" | "income" | "spend" | "my-tools" | "my-network";

export type Quadrant = { id: QuadrantId; icon: string; title: T; tone: string; entries: [EntryId, EntryId] };
export type Entry = { id: EntryId; quadrant: QuadrantId; icon: string; title: T; promise: T; tools: Solution[] };
/** A solution or tool: `to` = an existing screen. No `to` = not built yet (shown, never linked). */
export type Solution = { title: T; how: T; to?: string; owner?: boolean };
export type Problem = { id: string; entry: EntryId; title: T; words: string[]; causes: T[]; solutions: Solution[]; measure: T; lowerIsBetter?: boolean };

/** Dark corporate tones, no yellow (owner, 5 Dec 2026). Used only on the Rx Desk screens. */
export const QUADRANTS: Quadrant[] = [
  { id: "growth", icon: "📈", title: p("Business growth", "వ్యాపార అభివృద్ధి"), tone: "#1f4f8f", entries: ["walk-in", "reach-out"] },
  { id: "stock", icon: "📦", title: p("Inventory management", "స్టాక్ నిర్వహణ"), tone: "#146356", entries: ["stock-now", "stock-in"] },
  { id: "money", icon: "₹", title: p("Accounting intelligence", "ఆర్థిక విశ్లేషణ"), tone: "#6b2346", entries: ["income", "spend"] },
  { id: "support", icon: "🧰", title: p("Business support tools", "వ్యాపార సహాయక సాధనాలు"), tone: "#3b3f7a", entries: ["my-tools", "my-network"] },
];

const s = (en: string, te: string, howEn: string, howTe: string, to?: string, owner?: boolean): Solution => ({ title: p(en, te), how: p(howEn, howTe), ...(to ? { to } : {}), ...(owner ? { owner } : {}) });

export const ENTRIES: Entry[] = [
  {
    id: "walk-in", quadrant: "growth", icon: "🚶", title: p("Patients coming to us", "మన షాపుకు వచ్చే పేషెంట్లు"),
    promise: p("Keep regular customers, turn occasional ones into regulars, and stop losing sales at the counter.", "రెగ్యులర్ కస్టమర్లను నిలుపుకోండి, అప్పుడప్పుడు వచ్చేవారిని రెగ్యులర్‌గా మార్చండి, కౌంటర్ దగ్గర అమ్మకాలు పోకుండా చూడండి."),
    tools: [
      s("Patient orders & refills", "పేషెంట్ ఆర్డర్లు, రీఫిల్స్", "Requests from patients who joined your shop", "మీ షాప్‌లో చేరిన పేషెంట్ల అభ్యర్థనలు", "/patient-orders"),
      s("Patient register", "పేషెంట్ రిజిస్టర్", "Regular patients, with their consent", "రెగ్యులర్ పేషెంట్లు, వారి అనుమతితో", "/patient-register"),
      s("Shortage book", "కొరత పుస్తకం", "Write what was asked and not available", "అడిగి దొరకనివి రాయండి", "/shortages"),
      s("My shop's code", "నా షాపు కోడ్", "Customers enter it once; your shop's name shows on their page", "కస్టమర్లు ఒకసారి నమోదు చేస్తారు; వారి పేజీలో మీ షాపు పేరు కనిపిస్తుంది", "/my-chemist"),
      s("Join poster", "జాయిన్ పోస్టర్", "QR at the counter so patients join your shop", "కౌంటర్ దగ్గర QR, పేషెంట్లు మీ షాప్‌లో చేరడానికి", "/shop-poster"),
      s("Read a prescription", "ప్రిస్క్రిప్షన్ చదవండి", "Read the paper, check every medicine yourself", "కాగితం చదవండి, ప్రతి మందు మీరే సరిచూడండి", "/rx-reading"),
      s("Today's list", "ఈరోజు పనుల జాబితా", "Likely refills, uncollected orders, out-of-stock items that sell", "రీఫిల్ అవకాశాలు, తీసుకెళ్లని ఆర్డర్లు, అమ్ముడయ్యే స్టాక్ లేనివి", "/today"),
      s("Sales slip", "సేల్స్ స్లిప్", "Photo of a handwritten bill", "చేతి బిల్లు ఫోటో", "/sales-bill"),
    ],
  },
  {
    id: "reach-out", quadrant: "growth", icon: "🏠", title: p("Patients we reach", "మనం చేరుకోవాల్సిన పేషెంట్లు"),
    promise: p("Home, hospital and chronic patients, advance prescriptions and buying against confirmed demand — without piling up stock.", "ఇల్లు, ఆసుపత్రి, దీర్ఘకాల పేషెంట్లు, ముందుగానే ప్రిస్క్రిప్షన్లు, నిర్ధారించిన అవసరం మేరకే కొనుగోలు — స్టాక్ పెంచకుండా."),
    tools: [
      s("Pre-orders (advance prescriptions)", "ముందస్తు ఆర్డర్లు", "Patients send the need first; you buy only what is confirmed", "పేషెంట్లు ముందే చెబుతారు; నిర్ధారించినదే కొనండి", "/patient-orders"),
      s("Patient register", "పేషెంట్ రిజిస్టర్", "Chronic and bedridden patients you serve", "మీరు సేవ చేసే దీర్ఘకాల, మంచాన పడిన పేషెంట్లు", "/patient-register"),
      s("Customer Bharose Stores (patient-authorised)", "కస్టమర్ భరోసే స్టోర్‌లు (పేషెంట్ అనుమతితో)", "Papers shared by the patient, only while they allow", "పేషెంట్ అనుమతించినంత వరకే పంచిన కాగితాలు", "/business-app"),
      s("Send order to distributor", "డిస్ట్రిబ్యూటర్‌కు ఆర్డర్", "Order against the confirmed list", "నిర్ధారించిన జాబితా మేరకు ఆర్డర్", "/orders?task=new"),
      s("Home delivery tracking", "హోమ్ డెలివరీ ట్రాకింగ్", "Not built yet", "ఇంకా తయారు కాలేదు"),
      s("Surgical & equipment supply pool", "సర్జికల్, పరికరాల సరఫరా కూటమి", "Not built yet", "ఇంకా తయారు కాలేదు"),
    ],
  },
  {
    id: "stock-now", quadrant: "stock", icon: "🗄️", title: p("Stock in the shop", "షాపులో ఉన్న స్టాక్"),
    promise: p("Find what you have, free blocked money, and stop expiry losses — in the way that suits your shop.", "ఉన్నది దొరికేలా, ఇరుక్కుపోయిన డబ్బు విడుదలయ్యేలా, ఎక్స్‌పైరీ నష్టాలు ఆగేలా — మీ షాపుకు తగిన పద్ధతిలో."),
    tools: [
      s("Expiry Register", "ఎక్స్‌పైరీ రిజిస్టర్", "Shelf walk: one photo per box flap, then check", "షెల్ఫ్ వాక్: ఒక్కో బాక్స్‌కు ఒక ఫోటో, తర్వాత సరిచూడండి", "/expiry-register"),
      s("Products & rack places", "ప్రోడక్ట్స్, ర్యాక్ స్థానాలు", "What you have and where it sits", "ఏం ఉంది, ఎక్కడ ఉంది", "/shop-stock"),
      s("Ask my shop", "నా షాప్‌ను అడగండి", "Rack, MRP, stock and expiry by voice", "ర్యాక్, MRP, స్టాక్, ఎక్స్‌పైరీ — మాటతో", "/rx-desk/shop-ai"),
      s("Expiry", "ఎక్స్‌పైరీ", "Batches near expiry and expired", "దగ్గరలో ఎక్స్‌పైర్ అయ్యేవి, అయిపోయినవి", "/stock-records"),
      s("Stock check (slow & non-moving)", "స్టాక్ చెక్ (నెమ్మదిగా / కదలనివి)", "What has not sold", "అమ్ముడుపోనివి", "/stock-review"),
      s("Stock report", "స్టాక్ రిపోర్ట్", "Stock value and lines", "స్టాక్ విలువ, లైన్లు", "/stock-report"),
      s("Daily stock book", "రోజువారీ స్టాక్ పుస్తకం", "Opening + purchases − sales = closing", "ప్రారంభ + కొనుగోళ్లు − అమ్మకాలు = ముగింపు", "/stock-book"),
      s("Returns & credit notes", "రిటర్న్స్, క్రెడిట్ నోట్స్", "Send back and recover", "తిరిగి పంపి డబ్బు రాబట్టండి", "/orders?task=returns"),
      s("Special-category drug records", "ప్రత్యేక మందుల రికార్డులు", "Schedule records", "షెడ్యూల్ రికార్డులు", "/special-drugs"),
      s("Product photos (bring my shop in)", "ప్రోడక్ట్ ఫోటోలు", "One photo per product, read in the background", "ఒక్కో ప్రోడక్ట్‌కు ఒక ఫోటో", "/photo-pilot"),
      s("Stock list from Excel", "Excel నుంచి స్టాక్ జాబితా", "Bring an existing list", "ఉన్న జాబితాను తీసుకురండి", "/stock-import"),
    ],
  },
  {
    id: "stock-in", quadrant: "stock", icon: "🚚", title: p("Stock we buy", "కొనుగోలు చేసే స్టాక్"),
    promise: p("Buy the right quantity at the right rate, catch duplicates and short expiry before they cost you.", "సరైన పరిమాణం, సరైన రేటుకు కొనండి; డూప్లికేట్, తక్కువ ఎక్స్‌పైరీని ముందే పట్టుకోండి."),
    tools: [
      s("Shortage book", "కొరత పుస్తకం", "Say or photograph the list", "జాబితా చెప్పండి లేదా ఫోటో తీయండి", "/shortages"),
      s("Check before buying", "కొనే ముందు చెక్", "Stock, sales, open orders, last rate, alternatives", "స్టాక్, అమ్మకాలు, ఓపెన్ ఆర్డర్లు, చివరి రేటు, ప్రత్యామ్నాయాలు", "/rx-desk/buy-check"),
      s("Purchase bill photo", "కొనుగోలు బిల్లు ఫోటో", "Read the invoice, you confirm", "ఇన్వాయిస్ చదువుతుంది, మీరు నిర్ధారించండి", "/purchase-invoice"),
      s("GST purchase bill", "GST కొనుగోలు బిల్లు", "Bill photo into the books", "బిల్లు ఫోటో పుస్తకాల్లోకి", "/gst-purchase"),
      s("Send & track orders", "ఆర్డర్ పంపండి, ట్రాక్ చేయండి", "Your distributors, short supply follow-up", "మీ డిస్ట్రిబ్యూటర్లు, తక్కువ సరఫరా ఫాలో-అప్", "/orders"),
      s("Check & confirm photos", "ఫోటోలు సరిచూసి నిర్ధారించండి", "Nothing reaches stock until you confirm", "మీరు నిర్ధారించే వరకు స్టాక్‌లోకి రాదు", "/photo-check"),
      s("My buying rules", "నా కొనుగోలు నియమాలు", "Tell the desk your rules once", "మీ నియమాలు ఒకసారి చెప్పండి", "/rx-desk/rules"),
      s("Composition finder", "కాంపోజిషన్ ఫైండర్", "Verified same-composition products you already stock", "మీ దగ్గర ఉన్న ధృవీకరించిన అదే కాంపోజిషన్", "/rx-desk/products"),
      s("Purchase scheme comparison", "పర్చేజ్ స్కీమ్ పోలిక", "Not built yet", "ఇంకా తయారు కాలేదు"),
    ],
  },
  {
    id: "income", quadrant: "money", icon: "📊", title: p("Income", "ఆదాయం"),
    promise: p("See day, month and year sales trends, seasons, branches and categories from whatever figures you already have.", "మీ దగ్గర ఉన్న లెక్కలతోనే రోజు, నెల, సంవత్సర అమ్మకాల ధోరణులు, సీజన్లు, బ్రాంచీలు, కేటగిరీలు."),
    tools: [
      s("Money check-up (sales trends)", "ఆర్థిక విశ్లేషణ (అమ్మకాల ధోరణి)", "Monthly or daily figures you choose to give", "మీరు ఇవ్వాలనుకున్న నెల/రోజు లెక్కలు", "/rx-desk/money", true),
      s("Daily summary", "రోజువారీ సారాంశం", "Today's numbers", "ఈరోజు లెక్కలు", "/biz/summary"),
      s("Today & accounts", "ఈరోజు & ఖాతాలు", "Bills and day accounts", "బిల్లులు, రోజు ఖాతాలు", "/biz"),
      s("Profit & GST books", "లాభం & GST పుస్తకాలు", "From your GST bills", "మీ GST బిల్లుల నుంచి", "/gst-books"),
      s("GST invoice", "GST ఇన్వాయిస్", "Sale bills with GST", "GST తో అమ్మకపు బిల్లులు", "/gst-invoice"),
    ],
  },
  {
    id: "spend", quadrant: "money", icon: "🧾", title: p("Expenditure", "వ్యయం"),
    promise: p("Purchases and running costs by category and month — and where you can cut.", "కేటగిరీ, నెలవారీగా కొనుగోళ్లు, నడిపే ఖర్చులు — ఎక్కడ తగ్గించవచ్చో."),
    tools: [
      s("Money check-up (expenses & profit)", "ఆర్థిక విశ్లేషణ (ఖర్చులు, లాభం)", "Expenses, gross and operating profit, break-even", "ఖర్చులు, స్థూల, నిర్వహణ లాభం, బ్రేక్-ఈవెన్", "/rx-desk/money", true),
      s("Monthly accounts", "నెలవారీ ఖాతాలు", "Month figures", "నెల లెక్కలు", "/biz/monthly"),
      s("Distributor dues", "డిస్ట్రిబ్యూటర్ బాకీలు", "What you owe and credit days", "మీరు చెల్లించాల్సింది, క్రెడిట్ రోజులు", "/orders?task=dues"),
      s("Benefits tracker", "లాభాల ట్రాకర్", "Savings, estimated and realised apart", "పొదుపు — అంచనా, నిజమైనవి వేర్వేరుగా", "/rx-desk/benefits", true),
    ],
  },
  {
    id: "my-tools", quadrant: "support", icon: "🛠️", title: p("My tools", "నా సహాయక సాధనాలు"),
    promise: p("Every working tool in one place.", "పనిచేసే ప్రతి సాధనం ఒకే చోట."),
    tools: [
      s("Bharose Store (my documents)", "భరోసే స్టోర్ (నా పత్రాలు)", "Keep and find shop papers", "షాప్ కాగితాలు దాచండి, వెతకండి", "/vault"),
      s("Prescription reader", "ప్రిస్క్రిప్షన్ రీడర్", "Read the paper; you check", "కాగితం చదువుతుంది; మీరు సరిచూడండి", "/rx-reading"),
      s("Purchase invoice reader", "కొనుగోలు ఇన్వాయిస్ రీడర్", "Invoice photo to details", "ఇన్వాయిస్ ఫోటో నుంచి వివరాలు", "/purchase-invoice"),
      s("Voice assistant", "వాయిస్ అసిస్టెంట్", "Speak step by step", "అంచెలంచెలుగా మాట్లాడండి", "/talk"),
      s("Medicine information", "మందుల సమాచారం", "Science answers with sources, not verified", "మూలాలతో సమాధానాలు, ధృవీకరించనివి", "/rx-desk/science"),
      s("Photo search", "ఫోటో వెతుకుట", "Find product and bill photos", "ప్రోడక్ట్, బిల్లు ఫోటోలు వెతకండి", "/photo-review"),
      s("Today's briefing", "ఈరోజు బ్రీఫింగ్", "What needs you today", "ఈరోజు మీరు చూడాల్సినవి", "/rx-desk/brief", true),
      s("Reminders & staff work", "రిమైండర్లు, సిబ్బంది పని", "Give a task, check it was done", "పని ఇవ్వండి, పూర్తయిందో చూడండి", "/rx-desk/tasks", true),
      s("Staff", "సిబ్బంది", "Your team and attendance", "మీ బృందం, హాజరు", "/rx-desk/staff-list", true),
      s("Team commands", "టీమ్ కమాండ్స్", "Saved instructions for your team", "బృందానికి సేవ్ చేసిన సూచనలు", "/commands"),
      s("Special-category drug records", "ప్రత్యేక మందుల రికార్డులు", "Schedule records", "షెడ్యూల్ రికార్డులు", "/special-drugs"),
      s("Learning videos", "నేర్చుకునే వీడియోలు", "Short videos for you and staff", "మీకు, సిబ్బందికి చిన్న వీడియోలు", "/learn"),
      s("Ask for something new", "కొత్తది అడగండి", "Tell us what you need", "మీకు ఏమి కావాలో చెప్పండి", "/rx-desk/i-want"),
      s("Counter calculator", "కౌంటర్ కాలిక్యులేటర్", "Not built yet", "ఇంకా తయారు కాలేదు"),
    ],
  },
  {
    id: "my-network", quadrant: "support", icon: "🤝", title: p("My network", "నా వ్యాపార సంబంధాలు"),
    promise: p("Distributors, patients, staff, doctors and hospitals — each connection only with their permission.", "డిస్ట్రిబ్యూటర్లు, పేషెంట్లు, సిబ్బంది, డాక్టర్లు, ఆసుపత్రులు — ప్రతి సంబంధం వారి అనుమతితోనే."),
    tools: [
      s("Distributors", "డిస్ట్రిబ్యూటర్లు", "Link and order (existing ordering)", "లింక్ చేసి ఆర్డర్ (ఉన్న పద్ధతే)", "/orders?task=partners"),
      s("Patients", "పేషెంట్లు", "Joined patients and their requests", "చేరిన పేషెంట్లు, వారి అభ్యర్థనలు", "/patient-orders"),
      s("Customer Bharose Stores", "కస్టమర్ భరోసే స్టోర్‌లు", "Patient-controlled sharing", "పేషెంట్ నియంత్రణలో పంచుకోవడం", "/business-app"),
      s("Employees", "ఉద్యోగులు", "Staff list and work", "సిబ్బంది జాబితా, పని", "/rx-desk/staff-list", true),
      s("Doctors", "డాక్టర్లు", "Doctor directory", "డాక్టర్ల డైరెక్టరీ", "/doctors"),
      s("Health alerts from hospitals", "ఆసుపత్రుల హెల్త్ అలర్ట్స్", "Camps and notices near you", "మీ దగ్గర క్యాంపులు, నోటీసులు", "/announcements"),
      s("Chemist to chemist", "కెమిస్ట్ నుంచి కెమిస్ట్", "Not built yet", "ఇంకా తయారు కాలేదు"),
      s("Chemist circles", "కెమిస్ట్ సర్కిల్స్", "Not built yet", "ఇంకా తయారు కాలేదు"),
      s("Surgical & equipment suppliers", "సర్జికల్, పరికరాల సరఫరాదారులు", "Not built yet", "ఇంకా తయారు కాలేదు"),
    ],
  },
];

// Problem catalogue: what the chemist suffers, why it usually happens, and alternative ways out (pick one).
/** Measures where a smaller number is the improvement (losses, stuck money, cost ratios). */
const LOWER_IS_BETTER = new Set(["expiry-loss", "dead-stock", "costs-high", "lost-sales"]);
const pr = (id: string, entry: EntryId, title: T, words: string[], causes: T[], solutions: Solution[], measure: T): Problem => ({ id, entry, title, words, causes, solutions, measure, ...(LOWER_IS_BETTER.has(id) ? { lowerIsBetter: true } : {}) });

export const PROBLEMS: Problem[] = [
  // ── Patients coming to us
  pr("regulars-leaving", "walk-in", p("Regular customers are going elsewhere", "రెగ్యులర్ కస్టమర్లు వేరే షాపుకు వెళ్తున్నారు"),
    ["regular", "customers going", "leaving", "losing customers", "రెగ్యులర్", "కస్టమర్లు వెళ్తున్నారు", "కస్టమర్లు తగ్గారు"],
    [p("Medicines not available when they come", "వచ్చినప్పుడు మందులు లేవు"), p("No reminder before their monthly refill", "నెల రీఫిల్ ముందు గుర్తు చేయడం లేదు"), p("Another shop gives a discount or delivers", "ఇంకో షాపు డిస్కౌంట్ లేదా డెలివరీ ఇస్తోంది")],
    [s("Note their refills and keep them ready", "రీఫిల్స్ నోట్ చేసి సిద్ధంగా ఉంచండి", "Register the patient (with consent); Today's list shows likely refills", "పేషెంట్‌ను నమోదు చేయండి (అనుమతితో); ఈరోజు జాబితాలో రీఫిల్స్ కనిపిస్తాయి", "/patient-register"),
     s("Let them order before coming", "రాకముందే ఆర్డర్ చేయనివ్వండి", "Put the join poster at the counter; requests arrive in Patient orders", "కౌంటర్ దగ్గర జాయిన్ పోస్టర్; అభ్యర్థనలు పేషెంట్ ఆర్డర్లలో", "/shop-poster"),
     s("Never say 'not available' twice", "రెండోసారి 'లేదు' అనకండి", "Write every miss in the shortage book and order it", "ప్రతి లోటును కొరత పుస్తకంలో రాసి ఆర్డర్ చేయండి", "/shortages")],
    p("Regular patients who came back this month", "ఈ నెల తిరిగి వచ్చిన రెగ్యులర్ పేషెంట్లు")),
  pr("occasional-to-regular", "walk-in", p("Occasional customers do not come back", "అప్పుడప్పుడు వచ్చేవారు మళ్లీ రావడం లేదు"),
    ["occasional", "one time", "new customers", "come back", "కొత్త కస్టమర్లు", "మళ్లీ రావడం లేదు"],
    [p("They do not know you can keep their medicines ready", "మందులు సిద్ధంగా ఉంచుతారని వారికి తెలియదు"), p("No easy way to reach you", "మిమ్మల్ని సులభంగా చేరే మార్గం లేదు")],
    [s("Ask them to join your shop by QR", "QR తో మీ షాప్‌లో చేరమనండి", "One scan; they can send requests later", "ఒక స్కాన్; తర్వాత అభ్యర్థనలు పంపవచ్చు", "/shop-poster"),
     s("Offer to keep the next month ready", "వచ్చే నెల మందులు సిద్ధంగా ఉంచుతామని చెప్పండి", "Note them in the patient register with consent", "అనుమతితో పేషెంట్ రిజిస్టర్‌లో నోట్ చేయండి", "/patient-register")],
    p("New patients who joined the shop", "షాప్‌లో చేరిన కొత్త పేషెంట్లు")),
  pr("lost-sales", "walk-in", p("We lose sales — 'not available' too often", "అమ్మకాలు పోతున్నాయి — 'లేదు' అని తరచుగా చెబుతున్నాం"),
    ["not available", "lost sale", "lost sales", "shortage", "missing", "దొరకడం లేదు", "లేదు అని", "అమ్మకాలు పోతున్నాయి"],
    [p("Shortages are not written down", "కొరతలు రాయడం లేదు"), p("Stock exists but cannot be found", "స్టాక్ ఉంది కానీ దొరకడం లేదు"), p("Orders reach the distributor late", "ఆర్డర్లు ఆలస్యంగా వెళ్తున్నాయి")],
    [s("Write every miss at the counter", "కౌంటర్ దగ్గర ప్రతి లోటు రాయండి", "Say the list in one sentence", "జాబితా ఒకే వాక్యంలో చెప్పండి", "/shortages"),
     s("Check if it is already in the shop", "షాపులో ఉందేమో చూడండి", "Ask my shop: rack and stock by voice", "నా షాప్‌ను అడగండి: ర్యాక్, స్టాక్ మాటతో", "/rx-desk/shop-ai"),
     s("Send the shortage list as one order", "కొరత జాబితాను ఒకే ఆర్డర్‌గా పంపండి", "Order and follow up short supply", "ఆర్డర్ చేసి తక్కువ సరఫరాను ఫాలో అప్", "/orders?task=new")],
    p("Items written in the shortage book this week", "ఈ వారం కొరత పుస్తకంలో రాసినవి")),
  pr("prescription-fulfilment", "walk-in", p("We cannot fill full prescriptions", "పూర్తి ప్రిస్క్రిప్షన్ ఇవ్వలేకపోతున్నాం"),
    ["prescription", "full prescription", "partly", "ప్రిస్క్రిప్షన్", "పూర్తిగా ఇవ్వలేక"],
    [p("Some brands are not stocked", "కొన్ని బ్రాండ్లు లేవు"), p("Same composition is in stock but not known", "అదే కాంపోజిషన్ ఉంది కానీ తెలియదు")],
    [s("Find verified same-composition stock", "ధృవీకరించిన అదే కాంపోజిషన్ వెతకండి", "Only exact ingredient, strength and form; the doctor decides on substitution", "అదే పదార్థం, బలం, రూపం మాత్రమే; మార్పు డాక్టర్ నిర్ణయం", "/rx-desk/products"),
     s("Take the rest as a pre-order", "మిగతావి ముందస్తు ఆర్డర్‌గా తీసుకోండి", "Patient collects later; you buy only what is confirmed", "పేషెంట్ తర్వాత తీసుకుంటారు; నిర్ధారించినదే కొనండి", "/patient-orders")],
    p("Prescriptions filled completely", "పూర్తిగా ఇచ్చిన ప్రిస్క్రిప్షన్లు")),
  pr("few-walkins", "walk-in", p("Few new walk-in customers", "కొత్త వాక్-ఇన్ కస్టమర్లు తక్కువ"),
    ["walk in", "walk-in", "few customers", "no new", "footfall", "కస్టమర్లు రావడం లేదు", "వాక్ ఇన్"],
    [p("People nearby do not know your services", "దగ్గరి వారికి మీ సేవలు తెలియవు"), p("Doctors and hospitals nearby do not send patients", "దగ్గరి డాక్టర్లు, ఆసుపత్రులు పంపడం లేదు")],
    [s("Put up your join poster", "జాయిన్ పోస్టర్ పెట్టండి", "QR for your shop", "మీ షాప్ QR", "/shop-poster"),
     s("Know the camps and notices nearby", "దగ్గరి క్యాంపులు, నోటీసులు తెలుసుకోండి", "Be stocked when a camp happens", "క్యాంప్ జరిగేటప్పుడు స్టాక్ సిద్ధంగా", "/announcements"),
     s("Connect with doctors nearby", "దగ్గరి డాక్టర్లతో సంబంధం", "Doctor directory", "డాక్టర్ల డైరెక్టరీ", "/doctors")],
    p("New walk-in customers per week", "వారానికి కొత్త వాక్-ఇన్ కస్టమర్లు")),
  // ── Patients we reach
  pr("home-patients", "reach-out", p("I want to serve home and bedridden patients", "ఇంట్లో, మంచాన ఉన్న పేషెంట్లకు సేవ చేయాలి"),
    ["home", "bedridden", "home delivery", "chronic", "elderly", "ఇంటికి", "మంచాన", "హోమ్ డెలివరీ", "దీర్ఘకాల"],
    [p("No list of who needs what each month", "ఎవరికి నెలకు ఏం కావాలో జాబితా లేదు"), p("Buying for them blocks stock", "వారి కోసం కొంటే స్టాక్ ఇరుక్కుపోతుంది")],
    [s("Keep a consented patient list", "అనుమతితో పేషెంట్ జాబితా", "Conditions and monthly needs", "వ్యాధులు, నెలవారీ అవసరాలు", "/patient-register"),
     s("Collect needs in advance", "అవసరాలు ముందుగానే సేకరించండి", "Patients send pre-orders; buy only confirmed demand", "పేషెంట్లు ముందస్తు ఆర్డర్ పంపుతారు; నిర్ధారించినదే కొనండి", "/patient-orders"),
     s("Delivery round planning", "డెలివరీ రౌండ్ ప్లానింగ్", "Not built yet", "ఇంకా తయారు కాలేదు")],
    p("Home patients served this month", "ఈ నెల సేవ చేసిన హోమ్ పేషెంట్లు")),
  pr("advance-demand", "reach-out", p("Buy against confirmed demand, not guesses", "అంచనాతో కాదు, నిర్ధారించిన అవసరం మేరకే కొనాలి"),
    ["advance", "confirmed demand", "pre-order", "pre order", "ముందస్తు", "ముందుగా"],
    [p("Patients tell only at the counter", "పేషెంట్లు కౌంటర్ దగ్గరే చెబుతారు"), p("No place to collect requests", "అభ్యర్థనలు సేకరించే చోటు లేదు")],
    [s("Use pre-orders", "ముందస్తు ఆర్డర్లు వాడండి", "Requests from joined patients", "చేరిన పేషెంట్ల అభ్యర్థనలు", "/patient-orders"),
     s("Order exactly that list", "ఆ జాబితానే ఆర్డర్ చేయండి", "Send to your distributor", "మీ డిస్ట్రిబ్యూటర్‌కు పంపండి", "/orders?task=new")],
    p("Pre-orders received this month", "ఈ నెల వచ్చిన ముందస్తు ఆర్డర్లు")),
  pr("surgical-supply", "reach-out", p("Surgical items, disposables and equipment requests", "సర్జికల్, డిస్పోజబుల్స్, పరికరాల అభ్యర్థనలు"),
    ["surgical", "disposable", "equipment", "wheelchair", "సర్జికల్", "పరికరాలు"],
    [p("Too costly to keep everything", "అన్నీ ఉంచడం ఖర్చు"), p("No supplier link", "సరఫరాదారుతో సంబంధం లేదు")],
    [s("Take it as a pre-order", "ముందస్తు ఆర్డర్‌గా తీసుకోండి", "Buy after the patient confirms", "పేషెంట్ నిర్ధారించాక కొనండి", "/patient-orders"),
     s("Shared local supply pool", "స్థానిక ఉమ్మడి సరఫరా", "Not built yet", "ఇంకా తయారు కాలేదు")],
    p("Surgical requests filled", "పూర్తి చేసిన సర్జికల్ అభ్యర్థనలు")),
  // ── Stock in the shop
  pr("cannot-find", "stock-now", p("Medicines are in the shop but staff cannot find them", "మందులు షాపులో ఉన్నా సిబ్బందికి దొరకడం లేదు"),
    ["cannot find", "can't find", "rack", "messy", "disorganised", "where is", "దొరకడం లేదు", "ర్యాక్", "ఎక్కడ ఉంది"],
    [p("No rack place written for products", "ప్రోడక్ట్స్‌కు ర్యాక్ స్థానం రాయలేదు"), p("New stock put wherever there is space", "కొత్త స్టాక్ ఖాళీ ఉన్న చోట పెట్టారు"), p("Only one person knows the shop", "షాప్ ఒక్కరికే తెలుసు")],
    [s("Write rack places as you go (no full count needed)", "పని చేస్తూ ర్యాక్ స్థానాలు రాయండి (పూర్తి లెక్క అవసరం లేదు)", "Start with fast movers", "వేగంగా అమ్ముడయ్యేవాటితో మొదలు", "/shop-stock"),
     s("Ask the shop by voice", "షాప్‌ను మాటతో అడగండి", "Staff ask 'where is X'; missing places are listed", "సిబ్బంది 'X ఎక్కడ' అని అడుగుతారు; లేని స్థానాలు చూపిస్తుంది", "/rx-desk/shop-ai"),
     s("Alphabetical racks (one option, not a rule)", "అక్షర క్రమంలో ర్యాక్స్ (ఒక ఎంపిక మాత్రమే)", "Give it to staff as a task, a few racks a day", "సిబ్బందికి పనిగా ఇవ్వండి, రోజుకు కొన్ని ర్యాక్స్", "/rx-desk/tasks", true)],
    p("Products with a rack place", "ర్యాక్ స్థానం ఉన్న ప్రోడక్ట్స్")),
  pr("expiry-loss", "stock-now", p("We lose money on expired medicines", "ఎక్స్‌పైరీ మందులతో నష్టం"),
    ["expiry", "expired", "expire", "ఎక్స్‌పైరీ", "గడువు"],
    [p("Near-expiry stock not seen in time", "దగ్గర ఎక్స్‌పైరీ స్టాక్ సమయానికి కనిపించడం లేదు"), p("Over-buying slow items", "నెమ్మదిగా అమ్ముడయ్యేవి ఎక్కువ కొనడం"), p("Returns window missed", "రిటర్న్ గడువు దాటిపోయింది")],
    [s("Expiry Register: shelf walk", "ఎక్స్‌పైరీ రిజిస్టర్: షెల్ఫ్ వాక్", "Photo each box flap, shelf by shelf", "షెల్ఫ్ వారీగా ప్రతి బాక్స్ ఫోటో", "/expiry-register"),
     s("See near-expiry batches", "దగ్గర ఎక్స్‌పైరీ బ్యాచ్‌లు చూడండి", "90 days ahead", "90 రోజుల ముందే", "/stock-records"),
     s("Return before the window closes", "గడువులోపు రిటర్న్ చేయండి", "Returns & credit notes", "రిటర్న్స్, క్రెడిట్ నోట్స్", "/orders?task=returns"),
     s("Check before buying slow items", "నెమ్మదిగా అమ్ముడయ్యేవి కొనే ముందు చెక్", "Stock, sales and near-expiry in one view", "స్టాక్, అమ్మకాలు, ఎక్స్‌పైరీ ఒకే చోట", "/rx-desk/buy-check")],
    p("Value of stock expired this month (₹)", "ఈ నెల ఎక్స్‌పైర్ అయిన స్టాక్ విలువ (₹)")),
  pr("dead-stock", "stock-now", p("Too much money stuck in slow and non-moving stock", "నెమ్మదిగా / కదలని స్టాక్‌లో ఎక్కువ డబ్బు ఇరుక్కుపోయింది"),
    ["non moving", "non-moving", "slow moving", "dead stock", "excess", "blocked", "capital", "కదలని", "ఎక్కువ స్టాక్", "డబ్బు ఇరుక్కుపోయింది"],
    [p("Bought on schemes without demand", "అవసరం లేకుండా స్కీమ్‌లపై కొన్నారు"), p("Doctor stopped prescribing", "డాక్టర్ రాయడం ఆపేశారు"), p("Duplicate purchases", "డూప్లికేట్ కొనుగోళ్లు")],
    [s("List what has not sold in 30 days", "30 రోజులు అమ్ముడుపోనివి చూడండి", "Stock check", "స్టాక్ చెక్", "/stock-review"),
     s("Return or exchange with the distributor", "డిస్ట్రిబ్యూటర్‌తో రిటర్న్ / మార్పిడి", "Recover the money", "డబ్బు రాబట్టండి", "/orders?task=returns"),
     s("Set a buying rule", "కొనుగోలు నియమం పెట్టండి", "e.g. 'no scheme buying above one month's sale'", "ఉదా: 'ఒక నెల అమ్మకానికి మించి స్కీమ్ కొనుగోలు వద్దు'", "/rx-desk/rules", true)],
    p("Value of non-moving stock (₹)", "కదలని స్టాక్ విలువ (₹)")),
  pr("stock-mismatch", "stock-now", p("Stock does not match — I do not trust the numbers", "స్టాక్ సరిపోలడం లేదు — లెక్కలపై నమ్మకం లేదు"),
    ["mismatch", "count", "verification", "missing stock", "theft", "లెక్క సరిపోలడం", "స్టాక్ తేడా"],
    [p("Sales not entered", "అమ్మకాలు నమోదు కాలేదు"), p("Full counts are too heavy, so never done", "పూర్తి లెక్క చాలా పని, అందుకే చేయడం లేదు")],
    [s("Check only selected items (not the whole shop)", "ఎంచుకున్నవి మాత్రమే చెక్ (మొత్తం షాప్ కాదు)", "Give staff a short count task", "సిబ్బందికి చిన్న లెక్క పని", "/rx-desk/tasks", true),
     s("Use the daily stock book", "రోజువారీ స్టాక్ పుస్తకం", "Opening + purchases − sales = closing", "ప్రారంభ + కొనుగోళ్లు − అమ్మకాలు = ముగింపు", "/stock-book")],
    p("Items checked and matching", "చెక్ చేసి సరిపోయినవి")),
  // ── Stock we buy
  pr("duplicate-purchase", "stock-in", p("We buy the same item twice", "ఒకే ఐటమ్ రెండుసార్లు కొంటున్నాం"),
    ["duplicate", "twice", "again", "already ordered", "రెండుసార్లు", "డూప్లికేట్"],
    [p("Open orders are not visible at buying time", "కొనేటప్పుడు ఓపెన్ ఆర్డర్లు కనిపించడం లేదు"), p("Two people order", "ఇద్దరు ఆర్డర్ చేస్తున్నారు")],
    [s("Check before buying", "కొనే ముందు చెక్", "Shows stock and open orders", "స్టాక్, ఓపెన్ ఆర్డర్లు చూపిస్తుంది", "/rx-desk/buy-check"),
     s("One shortage book for the shop", "షాప్‌కు ఒకే కొరత పుస్తకం", "Everyone writes in the same list", "అందరూ ఒకే జాబితాలో రాస్తారు", "/shortages")],
    p("Duplicate purchases caught", "పట్టుకున్న డూప్లికేట్ కొనుగోళ్లు")),
  pr("wrong-quantity", "stock-in", p("How much to buy? We over- or under-buy", "ఎంత కొనాలి? ఎక్కువ లేదా తక్కువ కొంటున్నాం"),
    ["quantity", "how much", "over buy", "under buy", "scheme", "ఎంత కొనాలి", "స్కీమ్"],
    [p("No view of last 30 days' sales", "గత 30 రోజుల అమ్మకాలు కనిపించడం లేదు"), p("Schemes push big quantities", "స్కీమ్‌లు ఎక్కువ పరిమాణం తెప్పిస్తాయి")],
    [s("Check sales and stock before ordering", "ఆర్డర్ ముందు అమ్మకాలు, స్టాక్ చూడండి", "Check before buying", "కొనే ముందు చెక్", "/rx-desk/buy-check"),
     s("Write your scheme rule once", "మీ స్కీమ్ నియమం ఒకసారి రాయండి", "The desk reminds you while buying", "కొనేటప్పుడు గుర్తు చేస్తుంది", "/rx-desk/rules", true)],
    p("Purchase lines checked before ordering", "ఆర్డర్ ముందు చెక్ చేసిన లైన్లు")),
  pr("short-expiry-supply", "stock-in", p("Distributor sends short-expiry stock", "డిస్ట్రిబ్యూటర్ తక్కువ ఎక్స్‌పైరీ స్టాక్ పంపుతున్నారు"),
    ["short expiry", "near expiry supply", "తక్కువ ఎక్స్‌పైరీ"],
    [p("Expiry not checked when goods arrive", "సరుకు వచ్చినప్పుడు ఎక్స్‌పైరీ చూడడం లేదు")],
    [s("Read the invoice photo — expiry shows per line", "ఇన్వాయిస్ ఫోటో చదవండి — ప్రతి లైన్‌కు ఎక్స్‌పైరీ", "Purchase bill photo", "కొనుగోలు బిల్లు ఫోటో", "/purchase-invoice"),
     s("Make it a buying rule", "కొనుగోలు నియమం చేయండి", "e.g. 'refuse under 6 months expiry'", "ఉదా: '6 నెలల కంటే తక్కువ ఎక్స్‌పైరీ వద్దు'", "/rx-desk/rules", true)],
    p("Short-expiry lines refused", "తిరస్కరించిన తక్కువ ఎక్స్‌పైరీ లైన్లు")),
  pr("short-supply", "stock-in", p("Orders come short or late", "ఆర్డర్లు తక్కువగా లేదా ఆలస్యంగా వస్తున్నాయి"),
    ["short supply", "late", "not supplied", "pending order", "తక్కువ సరఫరా", "ఆలస్యం"],
    [p("No follow-up of pending lines", "పెండింగ్ లైన్ల ఫాలో-అప్ లేదు"), p("Only one distributor for the item", "ఆ ఐటమ్‌కు ఒకే డిస్ట్రిబ్యూటర్")],
    [s("Track every order and its short lines", "ప్రతి ఆర్డర్, తక్కువ లైన్లు ట్రాక్ చేయండి", "Send & track orders", "ఆర్డర్ పంపండి, ట్రాక్ చేయండి", "/orders"),
     s("Link a second distributor", "రెండో డిస్ట్రిబ్యూటర్‌ను లింక్ చేయండి", "Distributor links", "డిస్ట్రిబ్యూటర్ లింకులు", "/orders?task=partners")],
    p("Order lines received in full", "పూర్తిగా వచ్చిన ఆర్డర్ లైన్లు")),
  // ── Income
  pr("sales-down", "income", p("Sales are falling", "అమ్మకాలు తగ్గుతున్నాయి"),
    ["sales down", "sales falling", "less sales", "income down", "అమ్మకాలు తగ్గాయి", "ఆదాయం తగ్గింది"],
    [p("Season change", "సీజన్ మార్పు"), p("Regulars moving away", "రెగ్యులర్లు దూరమవుతున్నారు"), p("Shortages at the counter", "కౌంటర్ దగ్గర కొరతలు")],
    [s("Compare this month with last month and last year", "ఈ నెలను గత నెల, గత సంవత్సరంతో పోల్చండి", "Money check-up with the figures you have", "మీ దగ్గర ఉన్న లెక్కలతో", "/rx-desk/money", true),
     s("Look at lost sales", "పోయిన అమ్మకాలు చూడండి", "Shortage book", "కొరత పుస్తకం", "/shortages"),
     s("Bring regulars back", "రెగ్యులర్లను తిరిగి తీసుకురండి", "Likely refills on Today's list", "ఈరోజు జాబితాలో రీఫిల్స్", "/today")],
    p("Month sales vs same month last year (%)", "గత సంవత్సరం అదే నెలతో పోలిస్తే (%)")),
  pr("which-category", "income", p("Which products really earn for me?", "నాకు నిజంగా ఏ ప్రోడక్ట్స్ సంపాదిస్తున్నాయి?"),
    ["category", "generic", "branded", "margin", "profit by", "కేటగిరీ", "జనరిక్", "బ్రాండెడ్", "మార్జిన్"],
    [p("Sales are not split by category", "అమ్మకాలు కేటగిరీగా విడగొట్టలేదు"), p("Cost per category not known", "కేటగిరీ ఖర్చు తెలియదు")],
    [s("Enter sales by category (one category each)", "కేటగిరీ వారీగా అమ్మకాలు (ఒక్కోటి ఒక కేటగిరీలో)", "Money check-up — categories never double-count", "ఆర్థిక విశ్లేషణ — కేటగిరీలు రెండుసార్లు లెక్కించబడవు", "/rx-desk/money", true),
     s("Use your GST books if you bill with GST", "GST బిల్లులు ఉంటే GST పుస్తకాలు వాడండి", "Profit from your GST bills", "మీ GST బిల్లుల నుంచి లాభం", "/gst-books")],
    p("Share of sales from generics (%)", "జనరిక్స్ నుంచి అమ్మకాల వాటా (%)")),
  // ── Expenditure
  pr("no-profit", "spend", p("Good sales but no money left", "అమ్మకాలు బాగున్నా డబ్బు మిగలడం లేదు"),
    ["no profit", "no money", "loss", "profit", "where money goes", "లాభం లేదు", "డబ్బు మిగలడం లేదు", "నష్టం"],
    [p("Money stuck in stock", "డబ్బు స్టాక్‌లో ఇరుక్కుపోయింది"), p("Running costs grew", "నడిపే ఖర్చులు పెరిగాయి"), p("Margins thin on many lines", "చాలా లైన్లలో మార్జిన్ తక్కువ")],
    [s("Work out gross and operating profit", "స్థూల, నిర్వహణ లాభం లెక్కించండి", "Needs cost of goods, not purchases; missing figures stay missing", "కొనుగోళ్లు కాదు, అమ్మిన సరుకు ఖర్చు కావాలి; లేని లెక్కలు లేవనే చూపిస్తుంది", "/rx-desk/money", true),
     s("Free money from slow stock", "నెమ్మదిగా అమ్ముడయ్యే స్టాక్ నుంచి డబ్బు విడుదల", "Stock check", "స్టాక్ చెక్", "/stock-review"),
     s("Check what you owe and when", "ఎవరికి ఎంత, ఎప్పుడు చెల్లించాలి", "Distributor dues", "డిస్ట్రిబ్యూటర్ బాకీలు", "/orders?task=dues")],
    p("Operating profit this month (₹)", "ఈ నెల నిర్వహణ లాభం (₹)")),
  pr("costs-high", "spend", p("Running costs are too high", "నడిపే ఖర్చులు ఎక్కువ"),
    ["expense", "expenses", "cost", "rent", "salary", "electricity", "ఖర్చు", "ఖర్చులు", "అద్దె", "జీతం", "కరెంట్"],
    [p("No category view of costs", "ఖర్చులు కేటగిరీగా కనిపించవు"), p("Costs grow without notice", "ఖర్చులు తెలియకుండా పెరుగుతాయి")],
    [s("Enter monthly expenses by category", "నెల ఖర్చులు కేటగిరీగా రాయండి", "See month-on-month and year-on-year change", "నెల-నెల, సంవత్సరం-సంవత్సరం మార్పు", "/rx-desk/money", true),
     s("Know your break-even sales", "మీ బ్రేక్-ఈవెన్ అమ్మకాలు తెలుసుకోండి", "Needs sales, cost of goods and expenses", "అమ్మకాలు, సరుకు ఖర్చు, ఖర్చులు కావాలి", "/rx-desk/money", true)],
    p("Expenses as % of sales", "అమ్మకాలలో ఖర్చుల శాతం")),
  // ── My tools
  pr("find-document", "my-tools", p("I cannot find a bill or paper when needed", "అవసరమైనప్పుడు బిల్లు / కాగితం దొరకడం లేదు"),
    ["document", "paper", "bill photo", "find bill", "కాగితం", "బిల్లు దొరకడం"],
    [p("Papers kept in many places", "కాగితాలు చాలా చోట్ల")],
    [s("Keep papers in the Bharose Store", "భరోసే స్టోర్‌లో దాచండి", "Search later", "తర్వాత వెతకండి", "/vault"),
     s("Find product and bill photos", "ప్రోడక్ట్, బిల్లు ఫోటోలు వెతకండి", "Photo search", "ఫోటో వెతుకుట", "/photo-review")],
    p("Papers found in under a minute", "నిమిషంలో దొరికిన కాగితాలు")),
  pr("staff-depend", "my-tools", p("Everything depends on me; staff do not follow up", "అంతా నాపైనే; సిబ్బంది ఫాలో అప్ చేయడం లేదు"),
    ["staff", "employee", "delegate", "my time", "సిబ్బంది", "ఉద్యోగులు", "సమయం లేదు"],
    [p("Work given by word of mouth", "పని నోటి మాటగా ఇస్తున్నారు"), p("No check that it was done", "పూర్తయిందో చూసే మార్గం లేదు")],
    [s("Give tasks with proof", "రుజువుతో పనులు ఇవ్వండి", "Staff get only their own work", "సిబ్బందికి వారి పని మాత్రమే", "/rx-desk/tasks", true),
     s("Save team instructions once", "బృంద సూచనలు ఒకసారి సేవ్ చేయండి", "Team commands", "టీమ్ కమాండ్స్", "/commands")],
    p("Staff tasks completed on time", "సమయానికి పూర్తయిన సిబ్బంది పనులు")),
  // ── My network
  pr("distributor-link", "my-network", p("Ordering with distributors takes too much time", "డిస్ట్రిబ్యూటర్లకు ఆర్డర్ చాలా సమయం తీసుకుంటోంది"),
    ["distributor", "stockist", "supplier", "ordering", "డిస్ట్రిబ్యూటర్", "స్టాకిస్ట్"],
    [p("Phone calls and paper lists", "ఫోన్ కాల్స్, కాగితం జాబితాలు")],
    [s("Link your distributors", "మీ డిస్ట్రిబ్యూటర్లను లింక్ చేయండి", "Then send orders in one tap", "తర్వాత ఒక ట్యాప్‌తో ఆర్డర్", "/orders?task=partners"),
     s("Say the whole order", "మొత్తం ఆర్డర్ చెప్పండి", "One sentence, check, send", "ఒక వాక్యం, చెక్, పంపండి", "/orders?task=new")],
    p("Orders sent from the desk", "డెస్క్ నుంచి పంపిన ఆర్డర్లు")),
  pr("patient-records-share", "my-network", p("Patients want me to keep their papers", "పేషెంట్లు తమ కాగితాలు నా దగ్గర ఉంచమంటున్నారు"),
    ["vault", "patient papers", "records", "భరోసే స్టోర్", "రికార్డులు"],
    [p("No safe, permission-based place", "సురక్షితమైన, అనుమతి ఆధారిత చోటు లేదు")],
    [s("Open a customer Bharose Store (patient controls it)", "కస్టమర్ భరోసే స్టోర్ తెరవండి (పేషెంట్ నియంత్రణ)", "They can stop it any time", "ఎప్పుడైనా ఆపవచ్చు", "/business-app"),
     s("Ask them to keep papers in their own Bharose Store", "వారి సొంత భరోసే స్టోర్‌లో ఉంచమనండి", "They share with you only when they want", "వారు కోరినప్పుడే మీతో పంచుకుంటారు", "/vault")],
    p("Patients with an active Bharose Store", "యాక్టివ్ భరోసే స్టోర్ ఉన్న పేషెంట్లు")),
];

export const quadrantOf = (id: string) => QUADRANTS.find((q) => q.id === id);
export const entryOf = (id: string) => ENTRIES.find((e) => e.id === id);
export const problemOf = (id: string) => PROBLEMS.find((x) => x.id === id);
export const problemsFor = (entry: EntryId) => PROBLEMS.filter((x) => x.entry === entry);
export const isEntryId = (id: string): id is EntryId => ENTRIES.some((e) => e.id === id);

/** Every existing screen the quadrants open (bot-only mode keeps them open; a test checks each is a real route). */
export const QUADRANT_PATHS: string[] = [...new Set([...ENTRIES.flatMap((e) => e.tools), ...PROBLEMS.flatMap((x) => x.solutions)].flatMap((t) => (t.to ? [t.to.split("?")[0]!] : [])))];

const norm = (t: string) => t.toLowerCase().normalize("NFC").replace(/[.,!?;:'"()]/g, " ").replace(/\s+/g, " ").trim();

/** English words must match whole words ("count" is not in "counter"; "sale" also matches "sales"); Telugu words may
 *  carry endings (మందులు → మందులతో), so they match inside a word. */
function has(text: string, part: string): boolean {
  if (/[^\x00-\x7f]/.test(part)) return text.includes(part);
  const esc = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${esc}(s|es|ed|ing)?([^a-z0-9]|$)`).test(text);
}

/** Rules-only matcher: the chemist's own words (typed or spoken) → best problems. No AI, nothing sent anywhere. */
export function matchProblems(text: string, entry?: EntryId, max = 3): Problem[] {
  const t = ` ${norm(text)} `;
  if (t.trim().length < 2) return [];
  const scored = PROBLEMS.map((x) => {
    let score = 0;
    // A keyword counts when every one of its words is in the text (in any order, with other words between).
    for (const w of x.words) { const parts = norm(w).split(" "); if (parts.every((part) => has(t, part))) score += parts.length + 1; }
    for (const w of norm(x.title.en).split(" ")) if (w.length > 4 && has(t, w)) score += 0.5;
    if (score && entry && x.entry === entry) score += 0.5;
    return { x, score };
  }).filter((r) => r.score >= 1.5).sort((a, b) => b.score - a.score);
  return scored.slice(0, max).map((r) => r.x);
}

/** The eight consultation steps (owner's order). */
export const STEPS: T[] = [
  p("What do you want, or what troubles you?", "మీకు ఏం కావాలి, లేదా ఏం ఇబ్బంది?"),
  p("Why it may be happening", "ఎందుకు జరుగుతుండవచ్చు"),
  p("Ways out — choose one", "పరిష్కారాలు — ఒకటి ఎంచుకోండి"),
  p("Your choice", "మీ ఎంపిక"),
  p("Open the tool", "సాధనం తెరవండి"),
  p("Plan", "ప్రణాళిక"),
  p("Reminder", "రిమైండర్"),
  p("Review the result", "ఫలితం సమీక్ష"),
];

// Optional free AI help when the rules do not understand (only on the chemist's tap; only their words are sent).
export const CONSULT_AI_MAX = 300;
export function consultAiPrompt(text: string): string {
  const list = PROBLEMS.map((x) => `${x.id}: ${x.title.en}`).join("\n");
  return `A pharmacy (chemist shop) owner in India describes a business problem, in Telugu or English. Choose up to 3 matching problem ids from this list, best first. If none fits, reply with an empty list.\n${list}\n\nOwner's words: """${text.slice(0, CONSULT_AI_MAX).replace(/"""/g, "")}"""\n\nReply ONLY with JSON: {"ids": ["..."]}`;
}
/** Keeps only known ids (max 3, no repeats); anything else from the model is dropped. */
export function toProblemIds(v: unknown): string[] {
  const ids = (v as { ids?: unknown })?.ids;
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((x): x is string => typeof x === "string" && PROBLEMS.some((p2) => p2.id === x)))].slice(0, 3);
}
