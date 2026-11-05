// Doctor / hospital announcements to patients (care_announcements, migration 20261105000318).
// Pure text and checks for /announcements. The checks mirror publish_care_announcement in SQL so the form
// explains a problem before sending; the database still enforces every rule.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const ANN_KINDS = [
  "free_opd",
  "health_camp",
  "vaccination",
  "seasonal",
  "awareness",
  "emergency",
] as const;
export type AnnKind = (typeof ANN_KINDS)[number];

export const kindLabel: Record<AnnKind, T> = {
  free_opd: p("Free OPD", "ఉచిత OPD"),
  health_camp: p("Health camp", "హెల్త్ క్యాంప్"),
  vaccination: p("Vaccination", "టీకాలు"),
  seasonal: p("Seasonal health", "సీజనల్ ఆరోగ్యం"),
  awareness: p("Awareness", "అవగాహన"),
  emergency: p("EMERGENCY", "అత్యవసరం"),
};

export const isAnnKind = (k: unknown): k is AnnKind =>
  typeof k === "string" && (ANN_KINDS as readonly string[]).includes(k);

/** Longest allowed notice, in days between start and end: emergency 7, others 90 (same as SQL). */
export const maxDays = (kind: AnnKind) => (kind === "emergency" ? 7 : 90);

const PHONE = /^\+?[0-9 -]{3,20}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function dayNumber(iso: string): number | null {
  if (!ISO.test(iso)) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== iso ? null : t / 86_400_000;
}

export type AnnDraft = {
  kind: AnnKind;
  title: string;
  body: string;
  town: string;
  phone: string;
  startsOn: string;
  endsOn: string;
};
export type AnnError =
  | "bad_text"
  | "bad_phone"
  | "bad_dates"
  | "too_long"
  | "not_allowed"
  | "bad_kind"
  | "confirm_emergency"
  | "failed";

/** First problem with a draft, or null when it can be sent. `today` is YYYY-MM-DD. */
export function draftError(d: AnnDraft, today: string, emergencyConfirmed = true): AnnError | null {
  if (!isAnnKind(d.kind)) return "bad_kind";
  const title = d.title.trim();
  const body = d.body.trim();
  if (
    title.length < 3 ||
    title.length > 120 ||
    body.length < 3 ||
    body.length > 1000 ||
    d.town.trim().length > 80
  )
    return "bad_text";
  if (d.phone.trim() && !PHONE.test(d.phone.trim())) return "bad_phone";
  const s = dayNumber(d.startsOn);
  const e = dayNumber(d.endsOn);
  const now = dayNumber(today);
  if (s === null || e === null || now === null || e < s || e < now || s > now + 365)
    return "bad_dates";
  if (e - s > maxDays(d.kind)) return "too_long";
  if (d.kind === "emergency" && !emergencyConfirmed) return "confirm_emergency";
  return null;
}

/** Server error message → one of our keys (unknown errors become "failed"). */
export function serverError(message: string | null | undefined): AnnError {
  const m = message ?? "";
  for (const k of [
    "not_allowed",
    "bad_text",
    "bad_phone",
    "bad_dates",
    "too_long",
    "bad_kind",
  ] as const)
    if (m.includes(k)) return k;
  return "failed";
}

export function addDays(iso: string, days: number): string {
  const n = dayNumber(iso);
  return n === null ? iso : new Date((n + days) * 86_400_000).toISOString().slice(0, 10);
}

/** "12 Nov 2026" or "12 Nov – 15 Nov 2026" (UTC dates, no time zone shifts). */
export function dateRange(start: string, end: string): string {
  const f = (iso: string, year: boolean) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      ...(year ? { year: "numeric" } : {}),
      timeZone: "UTC",
    });
  return start === end ? f(start, true) : `${f(start, false)} – ${f(end, true)}`;
}

export const annErrorText: Record<AnnError, T> = {
  bad_text: p(
    "Title needs 3–120 letters and details 3–1000; town up to 80.",
    "శీర్షిక 3–120 అక్షరాలు, వివరాలు 3–1000, పట్టణం 80 వరకు ఉండాలి.",
  ),
  bad_phone: p(
    "Phone number looks wrong. Use digits only, e.g. 0870 123456.",
    "ఫోన్ నంబర్ సరిగా లేదు. అంకెలు మాత్రమే, ఉదా. 0870 123456.",
  ),
  bad_dates: p(
    "Check the dates: the end cannot be before the start or in the past.",
    "తేదీలు చూడండి: ముగింపు ప్రారంభానికి ముందు లేదా గతంలో ఉండకూడదు.",
  ),
  too_long: p(
    "Too long: emergency notices up to 7 days, others up to 90 days.",
    "చాలా ఎక్కువ రోజులు: అత్యవసర ప్రకటన 7 రోజుల వరకు, ఇతరవి 90 రోజుల వరకు.",
  ),
  not_allowed: p(
    "Only the owner or admin of a clinic or hospital can do this.",
    "క్లినిక్ లేదా ఆసుపత్రి యజమాని లేదా అడ్మిన్ మాత్రమే ఇది చేయగలరు.",
  ),
  bad_kind: p("Choose the type of notice.", "ప్రకటన రకం ఎంచుకోండి."),
  confirm_emergency: p(
    "Tick the box to confirm this is a real emergency.",
    "ఇది నిజమైన అత్యవసరమని నిర్ధారించడానికి బాక్స్ టిక్ చేయండి.",
  ),
  failed: p(
    "Could not save. Check your internet and try again.",
    "సేవ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
  ),
};

export const annUi = {
  title: p("Health announcements", "ఆరోగ్య ప్రకటనలు"),
  intro: p(
    "Free OPD, health camps, vaccination drives and emergency notices from doctors and hospitals.",
    "డాక్టర్లు, ఆసుపత్రుల నుండి ఉచిత OPD, హెల్త్ క్యాంపులు, టీకా కార్యక్రమాలు, అత్యవసర ప్రకటనలు.",
  ),
  current: p("Current notices", "ప్రస్తుత ప్రకటనలు"),
  none: p("No current notices.", "ప్రస్తుతం ప్రకటనలు లేవు."),
  by: p("From", "ప్రచురించినవారు"),
  call: p("Call", "కాల్ చేయండి"),
  publishTitle: p("Publish a notice", "ప్రకటన ప్రచురించండి"),
  publishIntro: p(
    "Patients signed in to the app will see it until the end date. Do not include any patient's name or details.",
    "యాప్‌లో సైన్ ఇన్ అయిన పేషెంట్లు ముగింపు తేదీ వరకు చూస్తారు. ఏ పేషెంట్ పేరు లేదా వివరాలు రాయవద్దు.",
  ),
  workspace: p("Clinic / hospital", "క్లినిక్ / ఆసుపత్రి"),
  kind: p("Type", "రకం"),
  noticeTitle: p("Title", "శీర్షిక"),
  body: p("Details", "వివరాలు"),
  town: p("Town (optional)", "పట్టణం (ఐచ్ఛికం)"),
  phone: p("Contact phone (optional)", "సంప్రదింపు ఫోన్ (ఐచ్ఛికం)"),
  starts: p("From", "నుండి"),
  ends: p("Until", "వరకు"),
  emergencyNote: p(
    "Emergency notices show at the top in red, with the date, and end within 7 days.",
    "అత్యవసర ప్రకటనలు ఎరుపు రంగులో పైన తేదీతో కనిపిస్తాయి, 7 రోజుల్లో ముగుస్తాయి.",
  ),
  confirmEmergency: p(
    "I confirm this is a real emergency and I am authorised to declare it.",
    "ఇది నిజమైన అత్యవసరమని, దీనిని ప్రకటించే అధికారం నాకు ఉందని నిర్ధారిస్తున్నాను.",
  ),
  publish: p("Publish", "ప్రచురించండి"),
  publishing: p("Publishing…", "ప్రచురిస్తోంది…"),
  published: p(
    "Published. Patients can see it now.",
    "ప్రచురించబడింది. పేషెంట్లు ఇప్పుడు చూడగలరు.",
  ),
  mine: p("Your notices", "మీ ప్రకటనలు"),
  withdraw: p("Withdraw", "ఉపసంహరించండి"),
  confirmWithdraw: p(
    "Withdraw this notice? Patients will stop seeing it.",
    "ఈ ప్రకటనను ఉపసంహరించాలా? పేషెంట్లకు ఇక కనిపించదు.",
  ),
  withdrawn: p("Withdrawn", "ఉపసంహరించారు"),
  ended: p("Ended", "ముగిసింది"),
  live: p("Showing", "కనిపిస్తోంది"),
  notPublisher: p(
    "Doctors and hospital owners or admins can publish notices here.",
    "డాక్టర్లు, ఆసుపత్రి యజమానులు లేదా అడ్మిన్లు ఇక్కడ ప్రకటనలు ప్రచురించగలరు.",
  ),
};
