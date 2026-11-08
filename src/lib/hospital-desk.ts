// Hospital desk (owner, 8 Nov 2026: departments for hospitals; plan approved "All"). Pure logic and texts for
// departments, OP/Emergency queue + consultation, Lab/Radiology/Pharmacy worklists, IP and follow-ups.
// Data rules live in supabase/migrations/20261108133639_hospital_departments.sql.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type DeptKind =
  "op" | "emergency" | "ip" | "lab" | "radiology" | "pharmacy" | "admin" | "other";
export type OrderKind = "lab" | "radiology" | "pharmacy";
export type VisitStatus =
  "waiting" | "with_doctor" | "done" | "admitted" | "discharged" | "cancelled";
export type Medicine = { name: string; dose: string; days: string; qty: string };
export type IpNote = { at: string; text: string };

export const DEPT_KINDS: DeptKind[] = [
  "op",
  "emergency",
  "ip",
  "lab",
  "radiology",
  "pharmacy",
  "admin",
  "other",
];
export const deptKindName: Record<DeptKind, T> = {
  op: p("OP (outpatient)", "OP (ఔట్‌పేషెంట్)"),
  emergency: p("Emergency", "అత్యవసరం"),
  ip: p("IP (wards & beds)", "IP (వార్డులు & బెడ్లు)"),
  lab: p("Lab", "ల్యాబ్"),
  radiology: p("Radiology (X-ray, scans)", "రేడియాలజీ (X-ray, స్కాన్లు)"),
  pharmacy: p("Pharmacy", "ఫార్మసీ"),
  admin: p("Admin & billing", "అడ్మిన్ & బిల్లింగ్"),
  other: p("Other", "ఇతర"),
};

/** Ready-made departments (owner's choice: OP + Emergency, IP, Lab + Radiology, Pharmacy + Admin). Clinics get a
 * smaller set. Names are the hospital's own and can be changed or added to. */
export function defaultDepartments(kind: string): { kind: DeptKind; name: string }[] {
  if (kind === "clinic")
    return [
      { kind: "op", name: "OP" },
      { kind: "pharmacy", name: "Pharmacy" },
    ];
  return [
    { kind: "op", name: "OP" },
    { kind: "emergency", name: "Emergency" },
    { kind: "ip", name: "IP Ward" },
    { kind: "lab", name: "Lab" },
    { kind: "radiology", name: "Radiology" },
    { kind: "pharmacy", name: "Pharmacy" },
    { kind: "admin", name: "Admin" },
  ];
}
/** Only the ready-made departments a hospital does not have yet (by kind). */
export const missingDefaults = (kind: string, have: { kind: string }[]) =>
  defaultDepartments(kind).filter((d) => !have.some((h) => h.kind === d.kind));

export const blankMedicine = (): Medicine => ({ name: "", dose: "", days: "", qty: "" });
const DOSE = /\b([0-2](?:[-\s][0-2]){2}|once|twice|od|bd|tds|qid|sos|hs)\b/i;
const DAYS = /\b(\d{1,3})\s*(?:days?|d|రోజులు|రోజు)\b/i;
const QTY = /\b(?:x|qty|×)\s*(\d{1,4})\b/i;
/** "Dolo 650 1-0-1 5 days x10" → {name: Dolo 650, dose: 1-0-1, days: 5, qty: 10}. Missing parts stay empty. */
export function parseMedicineLine(line: string): Medicine {
  let s = line.trim();
  const take = (re: RegExp) => {
    const m = re.exec(s);
    if (!m) return "";
    s = (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).trim();
    return m[1]!.replace(/\s/g, "-");
  };
  const qty = take(QTY);
  const days = take(DAYS);
  const dose = take(DOSE);
  return { name: s.replace(/\s+/g, " ").replace(/[,;]$/, "").trim(), dose, days, qty };
}
/** Several medicines said or typed at once, separated by commas, "and" or new lines. */
export const parseMedicines = (text: string): Medicine[] =>
  text
    .split(/\n|,|;|\band\b|\bమరియు\b/i)
    .map(parseMedicineLine)
    .filter((m) => m.name.length > 0)
    .slice(0, 30);
export const medicineLine = (m: Medicine) =>
  [m.name, m.dose, m.days ? `${m.days} days` : "", m.qty ? `× ${m.qty}` : ""]
    .filter(Boolean)
    .join(" · ");

/** Tests ordered: "CBC, sugar, x-ray chest" → lab/radiology by simple words. */
const RADIO = /x-?ray|scan|ct\b|mri|ultra ?sound|usg|ecg|echo|mammo|ఎక్స్|స్కాన్/i;
export function splitTests(text: string): { kind: "lab" | "radiology"; item: string }[] {
  return text
    .split(/\n|,|;|\band\b|\bమరియు\b/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 120)
    .slice(0, 20)
    .map((item) => ({ kind: RADIO.test(item) ? "radiology" : "lab", item }));
}

type PatientBits = { name: string | null; age: number | null; sex: string | null };
type VisitBits = {
  token: number;
  visit_date: string;
  complaints: string | null;
  diagnosis: string | null;
  advice: string | null;
  medicines: Medicine[];
  follow_up: string | null;
};
/** Prescription text for WhatsApp / printing, headed with the hospital's name. */
export function prescriptionText(
  hospital: string,
  pt: PatientBits,
  v: VisitBits,
  tests: string[],
  lang: "en" | "te",
): string {
  const L = (x: T) => (lang === "te" ? x.te : x.en);
  const who = [
    pt.name,
    pt.age != null ? `${pt.age} y` : "",
    pt.sex ? L(ui[pt.sex as "male" | "female" | "other"] ?? p(pt.sex, pt.sex)) : "",
  ]
    .filter(Boolean)
    .join(", ");
  return [
    hospital,
    `${L(ui.prescription)} · ${v.visit_date} · ${L(ui.token)} ${v.token}`,
    who ? `${L(ui.patient)}: ${who}` : "",
    v.complaints ? `${L(ui.complaints)}: ${v.complaints}` : "",
    v.diagnosis ? `${L(ui.diagnosis)}: ${v.diagnosis}` : "",
    v.medicines.length
      ? `${L(ui.medicines)}:\n${v.medicines.map((m, i) => `${i + 1}. ${medicineLine(m)}`).join("\n")}`
      : "",
    tests.length ? `${L(ui.tests)}: ${tests.join(", ")}` : "",
    v.advice ? `${L(ui.advice)}: ${v.advice}` : "",
    v.follow_up ? `${L(ui.followUp)}: ${v.follow_up}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function followUpText(
  hospital: string,
  name: string | null,
  date: string,
  lang: "en" | "te",
): string {
  return lang === "te"
    ? `${hospital}: ${name ?? ""} గారు, మీ ఫాలో-అప్ తేదీ ${date}. దయచేసి రండి లేదా ఫోన్ చేయండి.`
    : `${hospital}: Dear ${name ?? "patient"}, your follow-up visit is on ${date}. Please come or call us.`;
}

/** Fixed question for the Meta AI app to draft a discharge summary from the doctor's own notes (doctor checks it). */
export function dischargePrompt(
  v: VisitBits & { bed: string | null; ip_notes: IpNote[] },
  lang: "en" | "te",
): string {
  const notes = v.ip_notes
    .map((n) => `- ${n.at.slice(0, 16).replace("T", " ")}: ${n.text}`)
    .join("\n");
  return [
    "Draft a short hospital discharge summary from these doctor's notes. Use only what is written; write 'not recorded' for anything missing. Do not add medicines or doses that are not listed. Headings: Reason for admission, Diagnosis, Treatment given, Condition at discharge, Medicines at discharge, Advice, Follow-up.",
    v.complaints ? `Complaints: ${v.complaints}` : "",
    v.diagnosis ? `Diagnosis: ${v.diagnosis}` : "",
    v.medicines.length ? `Medicines: ${v.medicines.map(medicineLine).join("; ")}` : "",
    notes ? `Ward notes:\n${notes}` : "",
    v.advice ? `Advice: ${v.advice}` : "",
    v.follow_up ? `Follow-up: ${v.follow_up}` : "",
    lang === "te" ? "Reply in Telugu and English." : "Reply in English.",
  ]
    .filter(Boolean)
    .join("\n");
}

export const TABS = [
  "departments",
  "op",
  "lab",
  "radiology",
  "pharmacy",
  "ip",
  "followups",
] as const;
export type Tab = (typeof TABS)[number];
export const isTab = (v: unknown): v is Tab =>
  typeof v === "string" && (TABS as readonly string[]).includes(v);

export const ui = {
  title: p("Hospital desk", "ఆసుపత్రి డెస్క్"),
  button: p("Hospital desk (departments)", "ఆసుపత్రి డెస్క్ (విభాగాలు)"),
  testData: p(
    "Test stage: please use made-up patients until the owner switches to real patients.",
    "పరీక్ష దశ: యజమాని అనుమతించే వరకు కల్పిత రోగులనే వాడండి.",
  ),
  tabs: {
    departments: p("Departments", "విభాగాలు"),
    op: p("OP / Emergency", "OP / అత్యవసరం"),
    lab: p("Lab", "ల్యాబ్"),
    radiology: p("Radiology", "రేడియాలజీ"),
    pharmacy: p("Pharmacy", "ఫార్మసీ"),
    ip: p("IP (wards)", "IP (వార్డులు)"),
    followups: p("Follow-ups", "ఫాలో-అప్‌లు"),
  } satisfies Record<Tab, T>,
  noHospital: p(
    "This desk is for hospitals and clinics. Ask your hospital owner to add you as staff.",
    "ఈ డెస్క్ ఆసుపత్రులు, క్లినిక్‌ల కోసం. మిమ్మల్ని సిబ్బందిగా చేర్చమని మీ ఆసుపత్రి యజమానిని అడగండి.",
  ),
  addDefaults: p("Add ready-made departments", "సిద్ధమైన విభాగాలు జోడించండి"),
  addDept: p("Add a department", "విభాగం జోడించండి"),
  deptName: p("Department name", "విభాగం పేరు"),
  deptKind: p("Type", "రకం"),
  phone: p("Phone (optional)", "ఫోన్ (ఐచ్ఛికం)"),
  add: p("Add", "జోడించండి"),
  staffIn: p("Staff in this department", "ఈ విభాగంలో సిబ్బంది"),
  placeStaff: p("Place a staff member", "సిబ్బందిని చేర్చండి"),
  remove: p("Remove", "తీసివేయండి"),
  onlyManagers: p(
    "Only the owner or an admin can add departments and place staff.",
    "విభాగాలు, సిబ్బంది యజమాని లేదా అడ్మిన్ మాత్రమే చేర్చగలరు.",
  ),
  myDepts: p("Your departments", "మీ విభాగాలు"),
  noDept: p(
    "You are not placed in any department yet. Ask the owner to place you (Departments tab).",
    "మీరు ఇంకా ఏ విభాగంలోనూ లేరు. యజమానిని చేర్చమని అడగండి (విభాగాలు ట్యాబ్).",
  ),
  department: p("Department", "విభాగం"),
  today: p("Today's queue", "ఈ రోజు క్యూ"),
  newVisit: p("New patient visit", "కొత్త రోగి సందర్శన"),
  pickPatient: p("Find in patient register", "పేషెంట్ రిజిస్టర్‌లో వెతకండి"),
  quickPatient: p("Or add a new patient", "లేదా కొత్త రోగిని జోడించండి"),
  name: p("Name", "పేరు"),
  age: p("Age", "వయస్సు"),
  consent: p(
    "Patient agreed that the hospital keeps these details (test data: tick for made-up patients).",
    "ఈ వివరాలు ఆసుపత్రి ఉంచేందుకు రోగి అంగీకరించారు (పరీక్ష: కల్పిత రోగులకు టిక్ చేయండి).",
  ),
  giveToken: p("Give token", "టోకెన్ ఇవ్వండి"),
  token: p("Token", "టోకెన్"),
  open: p("Open", "తెరవండి"),
  waiting: p("Waiting", "వేచి ఉన్నారు"),
  with_doctor: p("With doctor", "డాక్టర్ వద్ద"),
  done: p("Done", "పూర్తి"),
  admitted: p("Admitted", "అడ్మిట్"),
  discharged: p("Discharged", "డిశ్చార్జ్"),
  cancelled: p("Cancelled", "రద్దు"),
  consultation: p("Consultation", "కన్సల్టేషన్"),
  speak: p("Speak", "మాట్లాడండి"),
  complaints: p("Complaints", "సమస్యలు"),
  diagnosis: p("Diagnosis", "నిర్ధారణ"),
  medicines: p("Medicines", "మందులు"),
  medHint: p(
    'One per line or say them: "Dolo 650 1-0-1 5 days, Pan 40 1-0-0 10 days"',
    'ఒక్కో లైన్‌లో లేదా చెప్పండి: "Dolo 650 1-0-1 5 days, Pan 40 1-0-0 10 days"',
  ),
  tests: p("Tests (lab / X-ray / scan)", "పరీక్షలు (ల్యాబ్ / X-ray / స్కాన్)"),
  testHint: p("e.g. CBC, sugar, X-ray chest", "ఉదా. CBC, sugar, X-ray chest"),
  advice: p("Advice", "సూచనలు"),
  followUp: p("Follow-up date", "ఫాలో-అప్ తేదీ"),
  save: p("Save consultation", "కన్సల్టేషన్ సేవ్ చేయండి"),
  saved: p(
    "Saved. Tests went to Lab/Radiology and medicines to Pharmacy.",
    "సేవ్ అయింది. పరీక్షలు ల్యాబ్/రేడియాలజీకి, మందులు ఫార్మసీకి వెళ్ళాయి.",
  ),
  sendRx: p("Send prescription (WhatsApp)", "ప్రిస్క్రిప్షన్ పంపండి (WhatsApp)"),
  admit: p("Admit to IP", "IP లో అడ్మిట్ చేయండి"),
  ward: p("Ward", "వార్డు"),
  bed: p("Bed", "బెడ్"),
  close: p("Close", "మూసివేయండి"),
  patient: p("Patient", "రోగి"),
  prescription: p("Prescription", "ప్రిస్క్రిప్షన్"),
  male: p("Male", "పురుషుడు"),
  female: p("Female", "స్త్రీ"),
  other: p("Other", "ఇతర"),
  worklist: p("To do", "చేయాల్సినవి"),
  finished: p("Finished today", "ఈ రోజు పూర్తయినవి"),
  resultNote: p("Result / note", "ఫలితం / నోట్"),
  markDone: p("Mark done", "పూర్తి చేయండి"),
  dispensed: p("Dispensed", "ఇచ్చాం"),
  attach: p("Attach report (photo/PDF)", "రిపోర్ట్ జత చేయండి (ఫోటో/PDF)"),
  viewReport: p("View report", "రిపోర్ట్ చూడండి"),
  shareReport: p("Send report to patient", "రిపోర్ట్ రోగికి పంపండి"),
  nothing: p("Nothing waiting.", "ఏమీ పెండింగ్ లేదు."),
  admittedList: p("Admitted patients", "అడ్మిట్ అయిన రోగులు"),
  addNote: p("Add ward note", "వార్డ్ నోట్ జోడించండి"),
  draftSummary: p(
    "Draft discharge summary with Meta AI",
    "Meta AI తో డిశ్చార్జ్ సారాంశం తయారు చేయండి",
  ),
  summary: p(
    "Discharge summary (paste Meta AI's draft, then check)",
    "డిశ్చార్జ్ సారాంశం (Meta AI డ్రాఫ్ట్ పేస్ట్ చేసి తనిఖీ చేయండి)",
  ),
  discharge: p("Discharge", "డిశ్చార్జ్ చేయండి"),
  sendSummary: p("Send summary (WhatsApp)", "సారాంశం పంపండి (WhatsApp)"),
  dueFollowUps: p("Follow-ups from today", "ఈ రోజు నుండి ఫాలో-అప్‌లు"),
  remind: p("Remind (WhatsApp)", "గుర్తు చేయండి (WhatsApp)"),
  failed: p(
    "Could not save. Check the internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
  notAllowed: p("Not allowed for your department.", "మీ విభాగానికి అనుమతి లేదు."),
};
