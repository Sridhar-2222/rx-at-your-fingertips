// Rx Desk (owner job card "RX FINGERTIP CUSTOMER-CENTRIC REDESIGN", 4 Dec 2026): the chemist owner's six benefit
// buttons, the employee workspace, delegation with evidence, the Benefits Tracker and the daily briefing.
// Pure rules and text only (tests: rx-desk.test.ts). The database mirrors TASK_KINDS and checkEvidence in
// supabase/migrations/20261204230000_rx_desk_delegation.sql (rxd_kind_spec / rxd_check); change both together.
// Every number shown comes from the shop's own records or from what a person typed; nothing is invented.
import type { Item } from "./morning-list";

export type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

// ---------- the six owner goals ----------
export type GoalId = "sales" | "save" | "losses" | "delegate" | "health" | "time";
export type Tool = { to: string; title: T; does: T } | { soon: true; title: T; does: T };
export type Goal = { id: GoalId; icon: string; title: T; promise: T; tools: Tool[]; delegate: TaskKind[] };

const go = (to: string, title: T, does: T): Tool => ({ to, title, does });
const soon = (title: T, does: T): Tool => ({ soon: true, title, does });

/** Each goal opens EXISTING screens (no duplicated features). "soon" = not built yet, shown honestly, no link. */
export const GOALS: Goal[] = [
  {
    id: "sales", icon: "📈", title: p("Increase sales", "అమ్మకాలు పెంచాలి"),
    promise: p("Fewer customers leave without medicine.", "మందు లేక కస్టమర్ వెనక్కి వెళ్లడం తగ్గుతుంది."),
    tools: [
      go("/shortages", p("Shortage book", "కొరత పుస్తకం"), p("What is running out, ready to order", "అయిపోతున్నవి, ఆర్డర్‌కు సిద్ధం")),
      go("/today", p("Today's list", "ఈరోజు జాబితా"), p("Out of stock items that were selling, likely refills", "అమ్ముడవుతూ అయిపోయినవి, రీఫిల్ అయ్యేవారు")),
      go("/patient-orders", p("Patient orders & refills", "పేషెంట్ ఆర్డర్లు, రీఫిల్స్"), p("Orders waiting, ready but not collected", "వేచి ఉన్నవి, సిద్ధమై తీసుకోనివి")),
      go("/shop-stock", p("Medicine availability", "మందు అందుబాటు"), p("Is it on the shelf?", "అరలో ఉందా?")),
    ],
    delegate: ["unavailable_record", "availability_check", "shortage_photo"],
  },
  {
    id: "save", icon: "💰", title: p("Save money", "డబ్బు ఆదా చేయాలి"),
    promise: p("Less money stuck in slow stock and unpaid credit.", "నెమ్మదిగా కదిలే స్టాక్, రాని క్రెడిట్‌లో డబ్బు తక్కువగా ఇరుక్కుంటుంది."),
    tools: [
      go("/orders?task=dues", p("Distributor accounts", "డిస్ట్రిబ్యూటర్ ఖాతాలు"), p("What you owe and what is due to you", "మీరు ఇవ్వాల్సింది, మీకు రావాల్సింది")),
      go("/orders?task=returns", p("Returns & credit notes", "రిటర్న్‌లు, క్రెడిట్ నోట్లు"), p("Returns sent and credit still pending", "పంపిన రిటర్న్‌లు, రావాల్సిన క్రెడిట్")),
      go("/today", p("Non-moving stock", "కదలని స్టాక్"), p("Items unsold for 30 days and their value", "30 రోజులు అమ్ముడుపోనివి, వాటి విలువ")),
      soon(p("Purchase schemes", "కొనుగోలు స్కీములు"), p("Not built yet: scheme tracking per distributor", "ఇంకా తయారు కాలేదు")),
    ],
    delegate: ["pending_supply", "invoice_photo"],
  },
  {
    id: "losses", icon: "🛡️", title: p("Reduce losses", "నష్టాలు తగ్గాలి"),
    promise: p("Catch expiry, wrong bills and missing stock early.", "ఎక్స్‌పైరీ, తప్పు బిల్లులు, తగ్గిన స్టాక్‌ను ముందే పట్టుకోండి."),
    tools: [
      go("/stock-records", p("Expiry", "ఎక్స్‌పైరీ"), p("Items close to expiry and their value", "ఎక్స్‌పైరీకి దగ్గరగా ఉన్నవి, విలువ")),
      go("/purchase-invoice", p("Invoice check", "ఇన్వాయిస్ తనిఖీ"), p("Photo of the bill, checked against the paper", "బిల్లు ఫోటో, కాగితంతో సరిచూడండి")),
      go("/photo-check", p("Check & confirm photos", "ఫోటోలు సరిచూడండి"), p("Nothing reaches stock until a person confirms", "వ్యక్తి సరిచూసే వరకు స్టాక్‌కు చేరదు")),
      go("/shop-stock", p("Physical stock count", "అరల లెక్క"), p("Weekly count: shelf against the app", "వారపు లెక్క: అర vs యాప్")),
    ],
    delegate: ["expiry_check", "stock_count", "invoice_photo"],
  },
  {
    id: "delegate", icon: "🤝", title: p("Delegate work", "పని అప్పగించాలి"),
    promise: p("Staff do the routine work; you see proof, not promises.", "రోజువారీ పని సిబ్బంది చేస్తారు; మీకు మాటలు కాదు, రుజువు కనిపిస్తుంది."),
    tools: [
      go("/rx-desk/tasks", p("Give a task", "పని ఇవ్వండి"), p("Speak or pick; staff send photos and counts", "చెప్పండి లేదా ఎంచుకోండి; సిబ్బంది ఫోటో, లెక్క పంపుతారు")),
      go("/rx-desk/staff-list", p("My staff", "నా సిబ్బంది"), p("Who can do which work; qualified pharmacist", "ఎవరు ఏ పని చేయగలరు; అర్హత గల ఫార్మసిస్ట్")),
      go("/biz/attendance", p("Attendance", "హాజరు"), p("Staff present each day", "రోజూ హాజరైన సిబ్బంది")),
      go("/commands", p("Team instructions", "బృంద సూచనలు"), p("Saved instructions your staff can reuse", "సిబ్బంది మళ్లీ వాడగల సూచనలు")),
    ],
    delegate: ["custom", "daily_closing"],
  },
  {
    id: "health", icon: "🩺", title: p("Business health", "నా షాప్ పరిస్థితి"),
    promise: p("Sales, purchases, expenses and dues in plain words.", "అమ్మకాలు, కొనుగోళ్లు, ఖర్చులు, బాకీలు సులభమైన మాటల్లో."),
    tools: [
      go("/biz/summary", p("Daily summary", "రోజువారీ సారాంశం"), p("Today's money in and out", "ఈరోజు వచ్చిన, పోయిన డబ్బు")),
      go("/biz/monthly", p("Monthly accounts", "నెల ఖాతాలు"), p("All totals and profit", "అన్ని మొత్తాలు, లాభం")),
      go("/stock-report", p("Stock report", "స్టాక్ రిపోర్ట్"), p("Purchases, sales and closing stock", "కొనుగోళ్లు, అమ్మకాలు, ముగింపు స్టాక్")),
      go("/gst-books", p("Profit & GST books", "లాభం & GST పుస్తకాలు"), p("Only if your shop has GST", "మీ షాప్‌కు GST ఉంటే మాత్రమే")),
    ],
    delegate: ["daily_closing"],
  },
  {
    id: "time", icon: "⏱️", title: p("Free my time", "నాకు సమయం కావాలి"),
    promise: p("One briefing a day; staff close the day for you.", "రోజుకు ఒక సారాంశం; రోజు ముగింపు సిబ్బంది చేస్తారు."),
    tools: [
      go("/rx-desk/brief", p("Today's briefing", "ఈరోజు సారాంశం"), p("Everything important on one screen", "ముఖ్యమైనవన్నీ ఒకే స్క్రీన్‌పై")),
      go("/rx-desk/tasks", p("Pending staff work", "పెండింగ్ సిబ్బంది పని"), p("Waiting for your check, overdue", "మీ తనిఖీ కోసం, ఆలస్యమైనవి")),
      go("/rx-desk/benefits", p("Benefits tracker", "లాభాల ట్రాకర్"), p("What the app has saved you so far", "ఇప్పటివరకు యాప్ ఆదా చేసింది")),
      go("/today", p("Today's list", "ఈరోజు జాబితా"), p("Things to do this morning", "ఈ ఉదయం చేయాల్సినవి")),
    ],
    delegate: ["daily_closing"],
  },
];
export const goalOf = (id: string): Goal | undefined => GOALS.find((g) => g.id === id);

// ---------- task kinds (mirror of rxd_kind_spec) ----------
export type TaskKind =
  | "shortage_photo" | "invoice_photo" | "availability_check" | "expiry_check" | "unavailable_record"
  | "pending_supply" | "daily_closing" | "stock_count" | "special_register" | "custom";
export type Field = { id: string; label: T; money?: boolean; required?: boolean };
export type KindSpec = {
  title: T; how: T; photos: number; regulated: boolean; fields: Field[]; text?: "note" | "items_text";
  /** Rough minutes of the owner's own time this task usually takes. Shown only as an ESTIMATE. */
  minutes: number; goal: GoalId;
};
const f = (id: string, en: string, te: string, required = true, money = false): Field => ({ id, label: p(en, te), required, money });

export const TASK_KINDS: Record<TaskKind, KindSpec> = {
  shortage_photo: { title: p("Photograph shortage book", "కొరత పుస్తకం ఫోటో"), how: p("Take a clear photo of today's shortage page.", "ఈరోజు కొరత పేజీని స్పష్టంగా ఫోటో తీయండి."),
    photos: 1, regulated: false, fields: [f("items", "Items on the page", "పేజీలో ఐటమ్స్", false)], minutes: 10, goal: "sales" },
  invoice_photo: { title: p("Photograph purchase invoices", "కొనుగోలు బిల్లుల ఫోటో"), how: p("One photo per invoice. Count them.", "ప్రతి బిల్లుకు ఒక ఫోటో. ఎన్ని ఉన్నాయో లెక్కించండి."),
    photos: 1, regulated: false, fields: [f("invoices", "Invoices", "బిల్లులు")], minutes: 15, goal: "losses" },
  availability_check: { title: p("Verify medicine availability", "మందు అందుబాటు తనిఖీ"), how: p("Check each item on the shelf: available or missing.", "ప్రతి ఐటమ్ అరలో ఉందా లేదా చూడండి."),
    photos: 0, regulated: false, fields: [f("checked", "Items checked", "చూసినవి"), f("available", "Available", "ఉన్నవి"), f("missing", "Missing", "లేనివి")], minutes: 20, goal: "sales" },
  expiry_check: { title: p("Check expiry", "ఎక్స్‌పైరీ తనిఖీ"), how: p("Check dates; photo any item expiring within 90 days.", "తేదీలు చూడండి; 90 రోజుల్లో ఎక్స్‌పైర్ అయ్యేవాటిని ఫోటో తీయండి."),
    photos: 0, regulated: false, fields: [f("checked", "Items checked", "చూసినవి"), f("near_expiry", "Expiring in 90 days", "90 రోజుల్లో ఎక్స్‌పైరీ"), f("value", "Their value ₹ (MRP)", "వాటి విలువ ₹ (MRP)", false, true)], minutes: 30, goal: "losses" },
  unavailable_record: { title: p("Record unavailable medicines", "దొరకని మందులు నమోదు"), how: p("Write what customers asked for that we did not have.", "కస్టమర్లు అడిగి మన దగ్గర లేనివి రాయండి."),
    photos: 0, regulated: false, fields: [f("asked", "Times customers asked", "కస్టమర్లు అడిగిన సార్లు")], text: "items_text", minutes: 10, goal: "sales" },
  pending_supply: { title: p("Verify pending supplies", "రావాల్సిన సరఫరా తనిఖీ"), how: p("For each order: received or still pending.", "ప్రతి ఆర్డర్: వచ్చిందా, ఇంకా రావాలా."),
    photos: 0, regulated: false, fields: [f("checked", "Orders checked", "చూసిన ఆర్డర్లు"), f("received", "Received", "వచ్చినవి"), f("pending", "Still pending", "ఇంకా రావాల్సినవి")], minutes: 15, goal: "save" },
  daily_closing: { title: p("Submit daily closing", "రోజు ముగింపు లెక్క"), how: p("Cash, UPI and expenses for today, and a handover note.", "ఈరోజు నగదు, UPI, ఖర్చులు, అప్పగింత నోట్."),
    photos: 0, regulated: false, fields: [f("cash", "Cash ₹", "నగదు ₹", false, true), f("upi", "UPI ₹", "UPI ₹", false, true), f("expenses", "Expenses ₹", "ఖర్చులు ₹", false, true)], minutes: 20, goal: "time" },
  stock_count: { title: p("Physical stock count", "అరల స్టాక్ లెక్క"), how: p("Count the items; photo any that do not match the app.", "లెక్కించండి; యాప్‌తో సరిపోనివాటిని ఫోటో తీయండి."),
    photos: 0, regulated: false, fields: [f("counted", "Items counted", "లెక్కించినవి"), f("mismatches", "Did not match", "సరిపోనివి")], minutes: 40, goal: "losses" },
  special_register: { title: p("Schedule H/H1 register check", "షెడ్యూల్ H/H1 రిజిస్టర్ తనిఖీ"), how: p("Qualified pharmacist only. Photo of the register page.", "అర్హత గల ఫార్మసిస్ట్ మాత్రమే. రిజిస్టర్ పేజీ ఫోటో."),
    photos: 1, regulated: true, fields: [f("entries", "Entries checked", "చూసిన ఎంట్రీలు"), f("problems", "Entries with problems", "సమస్య ఉన్నవి")], minutes: 20, goal: "losses" },
  custom: { title: p("Other task", "ఇతర పని"), how: p("Do the work, add a photo and a short note.", "పని చేసి, ఫోటో, చిన్న నోట్ పెట్టండి."),
    photos: 1, regulated: false, fields: [], text: "note", minutes: 15, goal: "delegate" },
};
export const KIND_IDS = Object.keys(TASK_KINDS) as TaskKind[];
export const isKind = (k: string): k is TaskKind => (KIND_IDS as string[]).includes(k);

// ---------- statuses ----------
export type Status = "assigned" | "in_progress" | "submitted" | "verified" | "completed" | "cancelled";
export const STATUS_FLOW: Status[] = ["assigned", "in_progress", "submitted", "verified", "completed"];
export const STATUS_TEXT: Record<Status, T> = {
  assigned: p("Assigned", "అప్పగించారు"),
  in_progress: p("In progress", "జరుగుతోంది"),
  submitted: p("Submitted — check it", "పంపారు — చూడండి"),
  verified: p("Verified", "నిర్ధారించారు"),
  completed: p("Completed", "పూర్తైంది"),
  cancelled: p("Cancelled", "రద్దు"),
};

// ---------- automatic checks (mirror of rxd_check) ----------
export type Evidence = Record<string, number | string | boolean | undefined>;
export type CheckResult = { ok: boolean; problems: string[] };

export function checkEvidence(kind: TaskKind, ev: Evidence, photos: number): CheckResult {
  const spec = TASK_KINDS[kind];
  const probs: string[] = [];
  const num = (k: string) => (typeof ev[k] === "number" ? (ev[k] as number) : undefined);
  for (const fl of spec.fields) {
    const v = num(fl.id);
    if (v !== undefined && v < 0) probs.push(`negative:${fl.id}`);
  }
  for (const fl of spec.fields) if (fl.required && num(fl.id) === undefined) probs.push(`missing:${fl.id}`);
  if (spec.text === "note" && String(ev["note"] ?? "").trim().length < 3) probs.push("note_missing");
  if (spec.text === "items_text" && String(ev["items_text"] ?? "").trim().length < 2) probs.push("items_missing");
  let need = spec.photos;
  if (kind === "expiry_check" && (num("near_expiry") ?? 0) > 0) need = 1;
  if (kind === "stock_count" && (num("mismatches") ?? 0) > 0) need = 1;
  if (photos < need) probs.push("photo_missing");
  const all = (...ks: string[]) => ks.every((k) => num(k) !== undefined);
  const n = (k: string) => num(k) ?? 0;
  if (kind === "availability_check" && all("checked", "available", "missing") && n("available") + n("missing") !== n("checked")) probs.push("counts_dont_add_up");
  if (kind === "pending_supply" && all("checked", "received", "pending") && n("received") + n("pending") !== n("checked")) probs.push("counts_dont_add_up");
  if (kind === "expiry_check" && all("checked", "near_expiry") && n("near_expiry") > n("checked")) probs.push("counts_dont_add_up");
  if (kind === "stock_count" && all("counted", "mismatches") && n("mismatches") > n("counted")) probs.push("counts_dont_add_up");
  if (kind === "special_register" && all("entries", "problems") && n("problems") > n("entries")) probs.push("counts_dont_add_up");
  if (kind === "daily_closing" && num("cash") === undefined && num("upi") === undefined) probs.push("cash_missing");
  if (ev["unsure"] === true) probs.push("staff_unsure");
  return { ok: probs.length === 0, problems: probs };
}

/** Plain words for a check problem code. */
export function problemText(code: string): T {
  const [what, field] = code.split(":");
  const label = (id: string) => KIND_IDS.flatMap((k) => TASK_KINDS[k].fields).find((x) => x.id === id)?.label ?? p(id, id);
  switch (what) {
    case "missing": return p(`${label(field!).en} not given`, `${label(field!).te} ఇవ్వలేదు`);
    case "negative": return p(`${label(field!).en} is below zero`, `${label(field!).te} సున్నా కంటే తక్కువ`);
    case "photo_missing": return p("Photo missing", "ఫోటో లేదు");
    case "note_missing": return p("Note missing", "నోట్ లేదు");
    case "items_missing": return p("Medicine names missing", "మందుల పేర్లు లేవు");
    case "counts_dont_add_up": return p("Numbers do not add up", "లెక్కలు సరిపోవడం లేదు");
    case "cash_missing": return p("Cash or UPI not given", "నగదు లేదా UPI ఇవ్వలేదు");
    case "staff_unsure": return p("Staff marked 'not sure'", "సిబ్బంది 'ఖచ్చితంగా తెలియదు' అన్నారు");
    default: return p(code, code);
  }
}

/** Typed numbers from the evidence form ("1,200", "") → evidence object. Empty fields are left out (not zero). */
export function evidenceFrom(kind: TaskKind, typed: Record<string, string>, extra: { note?: string; items_text?: string; unsure?: boolean }): Evidence | { error: string } {
  const ev: Evidence = {};
  for (const fl of TASK_KINDS[kind].fields) {
    const raw = (typed[fl.id] ?? "").replace(/[,\s₹]/g, "");
    if (!raw) continue;
    if (!/^-?\d+(\.\d{1,2})?$/.test(raw)) return { error: fl.id };
    const v = Number(raw);
    if (!fl.money && !Number.isInteger(v)) return { error: fl.id };
    ev[fl.id] = v;
  }
  if (extra["note"]?.trim()) ev["note"] = extra["note"].trim().slice(0, 1000);
  if (extra["items_text"]?.trim()) ev["items_text"] = extra["items_text"].trim().slice(0, 1000);
  if (extra["unsure"]) ev["unsure"] = true;
  return ev;
}

// ---------- owner speaks a task: rules-based reader (no AI call, nothing sent anywhere) ----------
export type StaffMember = { user_id: string; name: string; role: string; pharmacist: boolean };
export type TaskDraft = { kind: TaskKind | null; assignee: StaffMember | null; due: string; title: string; problems: T[] };

// Order matters: "not available" must win over "available".
const KIND_WORDS: [TaskKind, RegExp][] = [
  ["unavailable_record", /not available|lost sale|asked for|దొరకని|దొరకలేదు|లేని మందు/i],
  ["special_register", /schedule ?h|\bh1\b|register|షెడ్యూల్|రిజిస్టర్/i],
  ["shortage_photo", /shortage|కొరత/i],
  ["invoice_photo", /invoice|purchase bill|bills?\b|ఇన్వాయిస్|బిల్లు/i],
  ["expiry_check", /expir|ఎక్స్‌పైర|ఎక్స్పైర|గడువు/i],
  ["pending_supply", /pending supply|supply|delivery|సరఫరా|రావాల్సిన|డెలివరీ/i],
  ["daily_closing", /closing|close the day|cash|క్లోజింగ్|ముగింపు|నగదు/i],
  ["stock_count", /stock count|count|లెక్కించ|స్టాక్ లెక్క/i],
  ["availability_check", /availab|on the shelf|అందుబాటు|ఉందా/i],
];

const IST = 5.5 * 3600_000;
/** An instant for India-time hh:mm on the India date `daysAhead` from now. */
function indiaAt(now: Date, daysAhead: number, hh: number, mm = 0): string {
  const ist = new Date(now.getTime() + IST);
  const d = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + daysAhead, hh, mm) - IST;
  return new Date(d).toISOString();
}
const indiaHour = (now: Date) => new Date(now.getTime() + IST).getUTCHours();

export function parseTaskSpeech(heard: string, staff: StaffMember[], now: Date = new Date()): TaskDraft {
  const text = heard.normalize("NFC").trim();
  const low = text.toLowerCase();
  const problems: T[] = [];
  const kind = KIND_WORDS.find(([, re]) => re.test(low))?.[0] ?? null;
  if (!kind) problems.push(p("Which work? Pick it below.", "ఏ పని? కింద ఎంచుకోండి."));

  // Staff: a whole word of a staff member's name (first name is enough). Two matches = unclear.
  const words = low.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  const hits = staff.filter((s) => s.name.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1).some((w) => words.includes(w)));
  const assignee = hits.length === 1 ? hits[0]! : null;
  if (hits.length > 1) problems.push(p("More than one staff name heard. Pick one.", "ఒకటి కంటే ఎక్కువ పేర్లు వినిపించాయి. ఒకరిని ఎంచుకోండి."));
  else if (!assignee) problems.push(p("Who should do it? Pick below.", "ఎవరు చేయాలి? కింద ఎంచుకోండి."));

  // When: "by 5 pm" / "5 గంటలకు" / "in 2 hours" / today / tomorrow. Default: today 8 pm, or tomorrow noon after 6 pm.
  let due: string | null = null;
  const tomorrow = /tomorrow|రేపు/.test(low);
  const at = low.match(/(?:by|at|before)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|గంటల|గంటకు)/);
  const inH = low.match(/in\s+(\d{1,2})\s*(?:hours?|hrs?)|(\d{1,2})\s*గంటల్లో/);
  if (inH) due = new Date(now.getTime() + Number(inH[1] ?? inH[2]) * 3600_000).toISOString();
  else if (at) {
    let h = Number(at[1]);
    const m = Number(at[2] ?? 0);
    const pm = at[3] === "pm" || (/సాయంత్రం|మధ్యాహ్నం|రాత్రి/.test(low) && h < 12) || (at[3] !== "am" && h >= 1 && h <= 7);
    if (pm && h < 12) h += 12;
    if (h <= 23 && m <= 59) {
      due = indiaAt(now, tomorrow ? 1 : 0, h, m);
      if (Date.parse(due) < now.getTime()) due = indiaAt(now, 1, h, m); // "by 5 pm" said after 5 pm → tomorrow 5 pm
    }
  }
  if (!due) due = tomorrow ? indiaAt(now, 1, 12) : indiaHour(now) >= 18 ? indiaAt(now, 1, 12) : indiaAt(now, 0, 20);
  if (Date.parse(due) < now.getTime()) due = indiaAt(now, 1, 12);

  if (kind && assignee && TASK_KINDS[kind].regulated && !assignee.pharmacist)
    problems.push(p(`${assignee.name} is not marked as a qualified pharmacist. Pick a pharmacist.`, `${assignee.name} అర్హత గల ఫార్మసిస్ట్‌గా గుర్తించలేదు. ఫార్మసిస్ట్‌ను ఎంచుకోండి.`));

  const title = (kind ? TASK_KINDS[kind].title.en : "Task") + (text ? ` — ${text}` : "");
  return { kind, assignee, due, title: title.slice(0, 160), problems };
}

/** Can this person be given this kind of work? Regulated duties only for a marked pharmacist. */
export const canDo = (kind: TaskKind, s: StaffMember) => !TASK_KINDS[kind].regulated || s.pharmacist;

// ---------- tasks on screen ----------
export type TaskRow = {
  id: string; business_id: string; kind: string; title: string; note: string | null; assigned_to: string; created_by: string;
  due_at: string; status: Status; evidence: Evidence | null; photos: string[]; check_result: CheckResult | null;
  submitted_at: string | null; reviewed_at: string | null; review_note: string | null; sent_back: number; completed_at: string | null;
};
export const isOverdue = (t: TaskRow, now = Date.now()) => (t.status === "assigned" || t.status === "in_progress") && Date.parse(t.due_at) < now;
export const needsOwner = (t: TaskRow) => t.status === "submitted";
export const isException = (t: TaskRow) => t.status === "submitted" && t.check_result?.ok === false;

/** Owner's task board groups: exceptions first, then ready to verify, overdue, open, verified (to close), done. */
export function boardGroups(tasks: TaskRow[], now = Date.now()) {
  return {
    exceptions: tasks.filter((t) => isException(t)),
    toVerify: tasks.filter((t) => t.status === "submitted" && t.check_result?.ok !== false),
    overdue: tasks.filter((t) => isOverdue(t, now)),
    open: tasks.filter((t) => (t.status === "assigned" || t.status === "in_progress") && !isOverdue(t, now)),
    toClose: tasks.filter((t) => t.status === "verified"),
    done: tasks.filter((t) => t.status === "completed").slice(0, 20),
  };
}

// ---------- benefits ----------
export type BenefitKind = "saving" | "gp_recovered" | "expiry_prevented" | "capital_recovered" | "time_saved";
export const BENEFIT_KINDS: { id: BenefitKind; title: T }[] = [
  { id: "saving", title: p("Verified savings", "నిర్ధారించిన ఆదా") },
  { id: "gp_recovered", title: p("Gross profit recovered", "తిరిగి వచ్చిన స్థూల లాభం") },
  { id: "expiry_prevented", title: p("Expiry losses prevented", "ఆపిన ఎక్స్‌పైరీ నష్టం") },
  { id: "capital_recovered", title: p("Capital recovered", "తిరిగి వచ్చిన పెట్టుబడి") },
  { id: "time_saved", title: p("Owner's time saved", "యజమాని ఆదా అయిన సమయం") },
];
export type BenefitRow = { id: string; kind: BenefitKind; basis: "estimated" | "realised"; amount_paise: number | null; minutes: number | null; task_id: string | null; note: string; created_at: string };
export type BenefitTotals = Record<BenefitKind, { realised: number; estimated: number }>;

/** Realised and estimated are totalled separately and never added together. Rows are de-duplicated by
 *  task + kind (the database allows only one; a stale screen copy could hold two) keeping the realised one. */
export function benefitTotals(rows: BenefitRow[]): BenefitTotals {
  const keep = new Map<string, BenefitRow>();
  for (const r of rows) {
    const key = r.task_id ? `${r.kind}:${r.task_id}` : `id:${r.id}`;
    const cur = keep.get(key);
    if (!cur || (cur.basis === "estimated" && r.basis === "realised")) keep.set(key, r);
  }
  const out = Object.fromEntries(BENEFIT_KINDS.map((k) => [k.id, { realised: 0, estimated: 0 }])) as BenefitTotals;
  for (const r of keep.values()) {
    const v = r.kind === "time_saved" ? (r.minutes ?? 0) : (r.amount_paise ?? 0);
    out[r.kind][r.basis] += v;
  }
  return out;
}

/** Owner time that verified/completed tasks would have taken: an ESTIMATE from TASK_KINDS.minutes, never "realised". */
export function estimatedMinutesSaved(tasks: TaskRow[]): number {
  return tasks.filter((t) => (t.status === "verified" || t.status === "completed") && isKind(t.kind)).reduce((s, t) => s + TASK_KINDS[t.kind as TaskKind].minutes, 0);
}

export const rupeesFromPaise = (paise: number) => "₹" + Math.round(paise / 100).toLocaleString("en-IN");
export const hoursText = (min: number, lang: "en" | "te") =>
  min < 60 ? `${min} ${lang === "te" ? "నిమిషాలు" : "min"}` : `${(min / 60).toFixed(1)} ${lang === "te" ? "గంటలు" : "hours"}`;

/** Rupees typed by the owner → paise, or null when it is not a plain amount. */
export function paiseFrom(typed: string): number | null {
  const s = typed.replace(/[,\s₹]/g, "");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

// ---------- daily briefing ----------
export type BriefInputs = {
  shop: string;
  morning: { items: Item[]; unread: T[] } | null;
  tasks: TaskRow[] | null;
  shortagesOpen: number | null;
  returnsPending: { n: number; credit: number } | null;
  benefits: BenefitTotals | null;
  now?: number;
};
export type BriefLine = { text: T; to?: string | undefined; level: "must" | "should" | "info" };
export type BriefSection = { id: "news" | "money" | "sales" | "staff" | "distributors" | "next"; title: T; lines: BriefLine[] };

const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/** One screen for the owner, built only from what loaded. A source that failed is named under "Could not read". */
export function buildBriefing(x: BriefInputs): { sections: BriefSection[]; unread: T[] } {
  const now = x.now ?? Date.now();
  const unread: T[] = [...(x.morning?.unread ?? [])];
  if (!x.morning) unread.push(p("stock, sales and orders", "స్టాక్, అమ్మకాలు, ఆర్డర్లు"));
  if (!x.tasks) unread.push(p("staff tasks (delegation not switched on yet)", "సిబ్బంది పనులు (ఇంకా ప్రారంభించలేదు)"));
  if (x.shortagesOpen === null) unread.push(p("shortage book", "కొరత పుస్తకం"));
  if (!x.returnsPending) unread.push(p("returns", "రిటర్న్‌లు"));
  const items = x.morning?.items ?? [];
  const by = (...kinds: string[]) => items.filter((i) => kinds.includes(i.kind));
  const lineOf = (i: Item): BriefLine => ({ text: i.text, to: i.action?.to, level: i.level === "must" ? "must" : "should" });

  const news: BriefLine[] = by("yesterday", "orders_waiting", "gst", "season").map(lineOf);
  const money: BriefLine[] = by("expired", "expiring", "slow_movers").map(lineOf);
  if (x.returnsPending && x.returnsPending.n > 0)
    money.push({ level: "should", to: "/orders?task=returns", text: p(`${x.returnsPending.n} returns waiting for the distributor${x.returnsPending.credit > 0 ? `; ${rupee(x.returnsPending.credit)} credit agreed` : ""}`, `${x.returnsPending.n} రిటర్న్‌లు డిస్ట్రిబ్యూటర్ కోసం వేచి ఉన్నాయి${x.returnsPending.credit > 0 ? `; ${rupee(x.returnsPending.credit)} క్రెడిట్ అంగీకరించారు` : ""}`) });
  const sales: BriefLine[] = by("out_of_stock", "running_out", "refills", "uncollected").map(lineOf);
  if (x.shortagesOpen && x.shortagesOpen > 0)
    sales.push({ level: "should", to: "/shortages", text: p(`${x.shortagesOpen} items open in the shortage book`, `కొరత పుస్తకంలో ${x.shortagesOpen} ఐటమ్స్ తెరిచి ఉన్నాయి`) });
  const distributors: BriefLine[] = by("you_owe", "to_collect").map(lineOf);

  const staff: BriefLine[] = [];
  if (x.tasks) {
    const g = boardGroups(x.tasks, now);
    if (g.exceptions.length) staff.push({ level: "must", to: "/rx-desk/tasks", text: p(`${g.exceptions.length} staff submissions need your attention (checks found problems)`, `${g.exceptions.length} సిబ్బంది పనుల్లో సమస్యలు — మీరు చూడాలి`) });
    if (g.toVerify.length) staff.push({ level: "should", to: "/rx-desk/tasks", text: p(`${g.toVerify.length} tasks ready for you to verify`, `${g.toVerify.length} పనులు మీ నిర్ధారణకు సిద్ధం`) });
    if (g.overdue.length) staff.push({ level: "must", to: "/rx-desk/tasks", text: p(`${g.overdue.length} tasks overdue`, `${g.overdue.length} పనులు ఆలస్యం`) });
    if (g.open.length) staff.push({ level: "info", to: "/rx-desk/tasks", text: p(`${g.open.length} tasks in progress`, `${g.open.length} పనులు జరుగుతున్నాయి`) });
  }

  // Next actions: the must-do lines first, then should, at most five, each with its screen.
  const all = [...staff, ...money, ...sales, ...distributors, ...news];
  const next = [...all.filter((l) => l.level === "must"), ...all.filter((l) => l.level === "should")].filter((l) => l.to).slice(0, 5);

  const sections: BriefSection[] = [
    { id: "news", title: p("Important today", "ఈరోజు ముఖ్యమైనవి"), lines: news },
    { id: "money", title: p("Money needing attention", "శ్రద్ధ అవసరమైన డబ్బు"), lines: money },
    { id: "sales", title: p("Lost-sales chances", "కోల్పోతున్న అమ్మకాలు"), lines: sales },
    { id: "staff", title: p("Staff work", "సిబ్బంది పని"), lines: staff },
    { id: "distributors", title: p("Distributors", "డిస్ట్రిబ్యూటర్లు"), lines: distributors },
    { id: "next", title: p("Do next", "తర్వాత చేయండి"), lines: next },
  ];
  return { sections, unread };
}

/** The briefing read aloud: counts and headlines only, in one language. */
export function spokenBriefing(sections: BriefSection[], lang: "en" | "te", shop: string): string {
  const parts = sections.filter((s) => s.id !== "next" && s.lines.length).map((s) => `${s.title[lang]}: ${s.lines.slice(0, 3).map((l) => l.text[lang]).join(". ")}.`);
  const intro = lang === "te" ? `${shop} ఈరోజు సారాంశం.` : `Today's briefing for ${shop}.`;
  return parts.length ? `${intro} ${parts.join(" ")}` : `${intro} ${lang === "te" ? "ఈరోజు అత్యవసరం ఏమీ లేదు." : "Nothing urgent today."}`;
}

// ---------- voice: owner says a goal or a screen ----------
/** A spoken phrase → a goal (by name, Telugu or English, or a key word). null when unclear. */
export function goalFromSpeech(heard: string): GoalId | null {
  const h = heard.normalize("NFC").toLowerCase();
  const rules: [GoalId, RegExp][] = [
    ["sales", /sale|sell|అమ్మకా|పెంచ/],
    ["save", /save|saving|ఆదా|డబ్బు/],
    ["losses", /loss|expir|నష్ట|ఎక్స్‌పైర/],
    ["delegate", /delegat|staff|task|assign|అప్పగ|సిబ్బంది|పని ఇవ్వ/],
    ["health", /health|profit|condition|పరిస్థితి|లాభం/],
    ["time", /time|brief|summary|సమయం|సారాంశం/],
  ];
  const hits = rules.filter(([, re]) => re.test(h)).map(([g]) => g);
  return hits.length === 1 ? hits[0]! : null;
}

// ---------- screen text ----------
export const deskUi = {
  brand: p("Rx Desk", "Rx డెస్క్"),
  hello: p("What do you want today?", "ఈరోజు మీకు ఏం కావాలి?"),
  ask: p("Ask or tell — tap and speak", "అడగండి లేదా చెప్పండి — నొక్కి మాట్లాడండి"),
  listening: p("Listening…", "వింటోంది…"),
  heardTask: p("I understood this task. Check and confirm:", "ఈ పనిని ఇలా అర్థం చేసుకున్నాను. చూసి నిర్ధారించండి:"),
  notUnderstood: p("Not clear. Tap a button below.", "స్పష్టంగా లేదు. కింది బటన్ నొక్కండి."),
  allTools: p("All tools", "అన్ని టూల్స్"),
  brief: p("Today's briefing", "ఈరోజు సారాంశం"),
  benefits: p("Benefits", "లాభాలు"),
  tasks: p("Staff tasks", "సిబ్బంది పనులు"),
  myWork: p("My work", "నా పని"),
  noShop: p("No chemist shop on this account yet.", "ఈ ఖాతాకు ఇంకా కెమిస్ట్ షాప్ లేదు."),
  start: p("Start with one problem", "ఒక సమస్యతో ప్రారంభించండి"),
  notOn: p("Delegation is built but not switched on yet. It starts after the owner approves the database step.", "పని అప్పగింత తయారైంది, కానీ ఇంకా ప్రారంభించలేదు. యజమాని డేటాబేస్ అనుమతి ఇచ్చిన తర్వాత మొదలవుతుంది."),
  notBuilt: p("Not built yet", "ఇంకా తయారు కాలేదు"),
  couldNotRead: p("Could not read", "చదవలేకపోయాం"),
  home: p("Home", "హోమ్"),
  back: p("Back", "వెనక్కి"),
  lang: p("English", "తెలుగు"),
  confirm: p("Yes, give this task", "అవును, ఈ పని ఇవ్వండి"),
  cancel: p("Cancel", "రద్దు"),
  who: p("Who", "ఎవరు"),
  what: p("What work", "ఏ పని"),
  when: p("By when", "ఎప్పటిలోగా"),
  note: p("Note (optional)", "నోట్ (ఐచ్ఛికం)"),
  pharmacist: p("Qualified pharmacist", "అర్హత గల ఫార్మసిస్ట్"),
  estimated: p("Estimated", "అంచనా"),
  realised: p("Realised (checked)", "నిజంగా వచ్చింది (సరిచూసింది)"),
  neverAdded: p("Estimated and realised are shown separately and never added together.", "అంచనా, నిజమైనవి వేర్వేరుగా చూపిస్తాం; ఎప్పుడూ కలపము."),
  staffOnlyAssigned: p("You see only the work given to you.", "మీకు ఇచ్చిన పని మాత్రమే కనిపిస్తుంది."),
};
