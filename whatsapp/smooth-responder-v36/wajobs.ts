// v29 (owner, 28 Nov 2026: "instead of click link, I want everything to be operated within bot page" → "Go to build
// it"): jobs entirely inside WhatsApp, no links.
//   Job seeker: JOBS → numbered open jobs → a number → the job → APPLY (needs a HEALTH JOBS profile, hjres.ts).
//   Employer:   POST JOB → role → place → pay → details → 1 Post. Each applicant's details arrive in chat;
//               1 (or SHORTLIST HJ-n) asks the seeker "share your number and proof?"; only on the seeker's 1 Yes do
//               the phone number and proof files go to the employer (owner rule: contact only after shortlist + yes).
// Jobs only, never medicines. A job post may not ask for money or carry links / phone numbers.
// Pure logic: every database call goes through JobsOps (handler.ts implements it with the service role).
import type { Inbound, Lang, Out } from "./bot.ts";
import { GREET, type HjProfile } from "./hjres.ts";
import { OTHER, findJob, groupText, pickGroup, pickSub, subText } from "./jobcats.ts";
import { field, orType, screenOut, type FlowIdFn } from "./screens.ts";

export type Job = { id: string; code: string; title: string; place: string; pay: string; note: string; employer: string; status: string };
export type Draft = { title: string; place: string; pay: string; note: string };
export type JobsState =
  | { a: "browse"; codes: string[]; sel?: string }
  | { a: "post"; step: "title" | "place" | "pay" | "note" | "confirm"; d: Draft; g?: number } // v29e: g = header picked (-1 = typing)
  | { a: "review"; job: string; seeker: string }
  | { a: "share"; job: string }
  | { a: "menu" };
export type Seeker = { number: string; code: string; p: HjProfile; proofs: string[] };
export type MyJob = Job & { applicants: { code: string; status: string }[] };
export type JobsOps = {
  /** this number's jobs step, or null; other = another bot step is waiting (then only explicit words work). */
  state(n: string): Promise<{ st: JobsState | null; other: boolean }>;
  set(n: string, st: JobsState, hours?: number): Promise<void>;
  /** sets a step for ANOTHER number, only if that number has no other bot step waiting. */
  offer(n: string, st: JobsState, hours: number): Promise<boolean>;
  /** clears only this module's step. */
  clear(n: string): Promise<void>;
  open(limit: number): Promise<Job[]>;
  get(code: string): Promise<Job | null>;
  post(n: string, d: Draft): Promise<{ code: string } | "too_many">;
  mine(n: string): Promise<MyJob[]>;
  close(n: string, code: string): Promise<boolean>;
  seeker(n: string): Promise<Seeker | null>;
  apply(n: string, job: Job): Promise<"ok" | "again">;
  /** marks the application shortlisted; null = no such applicant on this employer's open jobs. */
  shortlist(employer: string, seekerCode: string, jobCode: string | null): Promise<{ job: Job; seeker: Seeker } | null>;
  /** the seeker's answer; null = not shortlisted for that job. */
  share(seeker: string, jobCode: string, yes: boolean): Promise<{ job: Job } | null>;
  /** short-lived links for the employer's WhatsApp to fetch the proof files (sent as files, not shown as links). */
  proofLinks(paths: string[]): Promise<string[]>;
  /** v29: Jobs menu "1 – I want a job" starts HEALTH JOBS (hjres.ts) for this number. */
  startResume(n: string, l: Lang): Promise<Out[]>;
  /** v51: full-screen page switch (temple_flows); absent / null = the chat steps only. */
  flowId?: FlowIdFn;
};

const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const say = (text: string): Out[] => [{ text }];

export const LIST = /^(jobs?|see jobs|job[ _]list|ఉద్యోగాలు|ఉద్యోగం|ఉద్యోగాలు కావాలి|జాబ్స్|naukri|नौकरी)$/i;
export const POST = /^(post\s*(a\s*)?jobs?|hiring|i\s*am\s*hiring|hire|ఉద్యోగం ఇస్తాను|జాబ్ పోస్ట్|పోస్ట్ జాబ్)$/i;
export const MINE = /^(my\s*jobs|నా ఉద్యోగాలు)$/i;
const APPLY = /^(apply|అప్లై)(?:\s+(jb-?\d{1,7}))?$/i;
const SHORT = /^shortlist\s+(hj-?\d{1,7})(?:\s+(jb-?\d{1,7}))?$/i;
const CLOSE = /^close\s+(jb-?\d{1,7})$/i;
const SHARE = /^(?:share|yes)\s+(jb-?\d{1,7})$/i;
const NOSHARE = /^(?:no|dont share|don't share)\s+(jb-?\d{1,7})$/i;
const CANCEL = /^(0|cancel|stop|రద్దు|menu|మెనూ)$/i;
const SKIP = /^(skip|-|no|none|వద్దు|లేదు)$/i;
/** a job post may not ask for money or carry links / phone numbers (fake-job scams). */
export const BAD_POST = /(https?:\/\/|www\.|\.com\b|\b\d{10}\b|\+\s?91|\bfees?\b|deposit|advance\s*(amount|payment|money)|registration\s*(fee|charge|amount)|pay\s*first|ఫీజు|డిపాజిట్|అడ్వాన్స్)/i;

/** "jb3", "JB-3", "jb-3" → "JB-3" (same for HJ). */
export const codeOf = (s: string) => s.toUpperCase().replace(/^(JB|HJ)-?/, "$1-");
/** any word this module owns (the driver relay never passes these on to a passenger). */
export const isJobsWord = (t: string) => {
  const s = t.trim();
  return LIST.test(s) || POST.test(s) || MINE.test(s) || APPLY.test(s) || SHORT.test(s) || CLOSE.test(s) || SHARE.test(s) || NOSHARE.test(s);
};

/** v29 (owner: "the option should be clear with numbers"): the welcome menu's 9 opens this. */
export const MENU_NO = "9";
export function menuText(l: Lang): string {
  return T(l,
    "💼 *ఉద్యోగాలు* — ఒక సంఖ్య పంపండి:\n1 – 🙋 నాకు ఉద్యోగం కావాలి (రెజ్యూమ్ పంపండి)\n2 – 🔎 ఉద్యోగాలు చూసి అప్లై చేయండి\n3 – 🏢 ఉద్యోగం ఇవ్వాలి (ఉద్యోగ ప్రకటన)\n4 – 📋 నేను పోస్ట్ చేసిన ఉద్యోగాలు\nవెనక్కి: 0",
    "💼 *Jobs* — reply a number:\n1 – 🙋 I want a job (send my resume)\n2 – 🔎 See open jobs and apply\n3 – 🏢 I want to hire (post a job)\n4 – 📋 My posted jobs\nBack: 0");
}

const blank: Draft = { title: "", place: "", pay: "", note: "" };
const dash = (s: string) => (s && s.trim() ? s.trim() : "—");

export function jobLine(j: Job): string {
  return `${j.title} · ${j.place}${j.pay?.trim() ? ` · 💰 ${j.pay.trim()}` : ""}`;
}

export function jobText(j: Job, l: Lang): string {
  return [
    `💼 *${j.code} · ${j.title}*`,
    `📍 ${j.place}`,
    j.pay?.trim() ? `💰 ${j.pay.trim()}` : "",
    j.note ? `📝 ${j.note}` : "",
    "",
    T(l, "అప్లై చేయడానికి *APPLY* పంపండి. జాబితాకు: JOBS", "Reply *APPLY* to apply. Back to the list: JOBS"),
  ].filter((x, i) => x !== "" || i === 4).join("\n");
}

export function draftText(d: Draft, l: Lang): string {
  return [
    T(l, "📋 *మీ ఉద్యోగ ప్రకటన*", "📋 *Your job post*"),
    `💼 ${dash(d.title)}`,
    `📍 ${dash(d.place)}`,
    `💰 ${dash(d.pay)}`,
    `📝 ${dash(d.note)}`,
    "",
    T(l, "1 – పోస్ట్ చేయండి ✅\n2 – రద్దు", "1 – Post it ✅\n2 – Cancel"),
  ].join("\n");
}

/** what the employer sees when someone applies: details, never the phone number or proof. */
export function applicantText(j: Job, s: Seeker, l: Lang): string {
  const p = s.p;
  const exp = p.experience_years === null ? "—" : `${p.experience_years}`;
  return [
    T(l, `📩 *కొత్త దరఖాస్తు* · *${j.code} · ${j.title}*`, `📩 *New applicant* for *${j.code} · ${j.title}*`),
    `👤 ${s.code} · ${dash(p.name)}`,
    `💼 ${dash(p.title)} · 🎓 ${dash(p.qualification)}`,
    T(l, `⏳ అనుభవం: ${exp} సం.`, `⏳ Experience: ${exp} yrs`),
    `🏥 ${dash(p.past_work)}`,
    `📍 ${dash(p.town)} · 💰 ${dash(p.expected_salary)} · 🕐 ${dash(p.shift)}`,
    `🗣 ${dash(p.languages)}`,
    "",
    T(l, `షార్ట్‌లిస్ట్ చేయడానికి *1* పంపండి (లేదా SHORTLIST ${s.code}). వారు ఒప్పుకుంటేనే వారి ఫోన్ నంబర్, ప్రూఫ్ మీకు వస్తాయి.`,
      `Reply *1* to shortlist (or SHORTLIST ${s.code}). Their phone number and proof come to you only if they agree.`),
  ].join("\n");
}

async function list(n: string, l: Lang, ops: JobsOps): Promise<Out[]> {
  const jobs = await ops.open(4);
  if (!jobs.length) {
    await ops.clear(n);
    return say(T(l,
      "💼 ఇంకా ఉద్యోగాలు పోస్ట్ కాలేదు.\n• *HEALTH JOBS* – ఇప్పుడే మీ రెజ్యూమ్ పంపండి; ఉద్యోగం రాగానే అప్లై చేయవచ్చు.\n• *POST JOB* – మీరు ఉద్యోగం ఇస్తుంటే.",
      "💼 No jobs posted yet.\n• *HEALTH JOBS* – send your resume now, so you are ready to apply.\n• *POST JOB* – if you are hiring."));
  }
  await ops.set(n, { a: "browse", codes: jobs.map((j) => j.code) }, 1);
  return say([
    T(l, "💼 *ఉద్యోగాలు*", "💼 *Open jobs*"),
    ...jobs.map((j, i) => `${i + 1} – ${jobLine(j)}`),
    "",
    T(l, "ఉద్యోగం చూడటానికి దాని సంఖ్య పంపండి.\nHEALTH JOBS – మీ రెజ్యూమ్ · POST JOB – ఉద్యోగం ఇవ్వడానికి",
      "Reply a number to see the job.\nHEALTH JOBS – send your resume · POST JOB – to hire"),
  ].join("\n"));
}

async function apply(n: string, code: string, l: Lang, ops: JobsOps): Promise<Out[]> {
  const job = await ops.get(code);
  if (!job || job.status !== "open") return say(T(l, "ఆ ఉద్యోగం మూసివేశారు లేదా దొరకలేదు. JOBS పంపండి.", "That job is closed or not found. Send JOBS."));
  if (job.employer === n) return say(T(l, "ఇది మీరు పోస్ట్ చేసిన ఉద్యోగమే.", "This is your own job post."));
  const s = await ops.seeker(n);
  if (!s) {
    return say(T(l,
      `అప్లై చేయడానికి ముందు మీ రెజ్యూమ్ పంపండి: *HEALTH JOBS* పంపండి. HJ కోడ్ వచ్చాక *APPLY ${job.code}* పంపండి.`,
      `To apply, first send your resume: send *HEALTH JOBS*. When you get your HJ code, send *APPLY ${job.code}*.`));
  }
  const r = await ops.apply(n, job);
  if (r === "again") {
    return say(T(l, `మీరు ఇప్పటికే ${job.code} కి అప్లై చేశారు. షార్ట్‌లిస్ట్ అయితే ఇక్కడ చెబుతాం.`,
      `You already applied to ${job.code}. We'll tell you here if they shortlist you.`));
  }
  // If the employer is mid-way through something else, "1" won't reach us — the text also says SHORTLIST HJ-n.
  await ops.offer(job.employer, { a: "review", job: job.code, seeker: s.code }, 24);
  const toEmployer = applicantText(job, s, l);
  return [
    { text: T(l,
      `✅ *${job.code} · ${job.title}* (${job.place}) కి అప్లై చేశారు.\nఉద్యోగ యజమానికి మీ వివరాలు కనిపిస్తాయి — మీ ఫోన్ నంబర్ కాదు. వారు షార్ట్‌లిస్ట్ చేస్తే, నంబర్, ప్రూఫ్ పంపే ముందు మిమ్మల్ని అడుగుతాం.`,
      `✅ Applied to *${job.code} · ${job.title}* (${job.place}).\nThe employer sees your details — not your phone number. If they shortlist you, we'll ask you before sharing your number and proof.`) },
    { to: job.employer, text: toEmployer },
  ];
}

async function shortlist(employer: string, seekerCode: string, jobCode: string | null, l: Lang, ops: JobsOps): Promise<Out[]> {
  const r = await ops.shortlist(employer, seekerCode, jobCode);
  if (!r) return say(T(l, `మీ ఉద్యోగాలకు ${seekerCode} దరఖాస్తు లేదు. MY JOBS లో మీ దరఖాస్తులు చూడండి.`,
    `${seekerCode} has not applied to your open jobs. MY JOBS shows your applicants.`));
  await ops.clear(employer);
  const offered = await ops.offer(r.seeker.number, { a: "share", job: r.job.code }, 48);
  const ask = T(l,
    `🎉 *${r.job.code} · ${r.job.title}* (${r.job.place}) మిమ్మల్ని షార్ట్‌లిస్ట్ చేశారు!\nమీ ఫోన్ నంబర్, ప్రూఫ్ ఈ ఉద్యోగ యజమానికి పంపమంటారా?\n`
      + (offered ? "1 – అవును ✅\n2 – వద్దు" : `అవును అంటే *SHARE ${r.job.code}*, వద్దు అంటే *NO ${r.job.code}* పంపండి.`),
    `🎉 *${r.job.code} · ${r.job.title}* (${r.job.place}) shortlisted you!\nShare your phone number and proof with this employer?\n`
      + (offered ? "1 – Yes ✅\n2 – No" : `Send *SHARE ${r.job.code}* for yes, or *NO ${r.job.code}*.`));
  return [
    { text: T(l, `✅ ${r.seeker.code} ని ${r.job.code} కి షార్ట్‌లిస్ట్ చేశారు. వారిని అడిగాం; ఒప్పుకుంటే వారి నంబర్ ఇక్కడ వస్తుంది.`,
      `✅ Shortlisted ${r.seeker.code} for ${r.job.code}. We asked them; their number comes here if they agree.`) },
    { to: r.seeker.number, text: ask },
  ];
}

async function share(n: string, jobCode: string, yes: boolean, l: Lang, ops: JobsOps): Promise<Out[]> {
  const r = await ops.share(n, jobCode, yes);
  if (!r) return say(T(l, `${jobCode} కోసం ఏదీ వేచి లేదు.`, `Nothing is waiting for ${jobCode}.`));
  await ops.clear(n);
  const s = await ops.seeker(n);
  const who = s ? `${s.code} · ${dash(s.p.name)}` : `+${n}`;
  if (!yes) {
    return [
      { text: T(l, "సరే, మీ నంబర్ పంపలేదు.", "OK, your number was not shared.") },
      { to: r.job.employer, text: T(l, `${who} ${r.job.code} కోసం నంబర్ పంపడానికి ఒప్పుకోలేదు.`, `${who} chose not to share their number for ${r.job.code}.`) },
    ];
  }
  const links = s ? await ops.proofLinks(s.proofs).catch(() => [] as string[]) : [];
  const files: Out[] = links.map((link, i) => ({
    to: r.job.employer,
    document: { link, filename: `${s!.code}-proof-${i + 1}.${(s!.proofs[i] ?? "").split(".").pop() || "pdf"}`, caption: `${s!.code} · ${r.job.code}` },
  }));
  return [
    { text: T(l, `✅ ${r.job.code} ఉద్యోగ యజమానికి పంపాం. వారు మీకు కాల్ చేయవచ్చు. ఆల్ ది బెస్ట్!`,
      `✅ Shared with the employer of ${r.job.code}. They may call you. All the best!`) },
    { to: r.job.employer, text: T(l, `📞 *${who}* ${r.job.code} కోసం ఒప్పుకున్నారు: +${n}`, `📞 *${who}* agreed for ${r.job.code}: +${n}`) },
    ...files,
  ];
}

async function mine(n: string, l: Lang, ops: JobsOps): Promise<Out[]> {
  const jobs = await ops.mine(n);
  if (!jobs.length) return say(T(l, "మీకు తెరిచిన ఉద్యోగాలు లేవు. పోస్ట్ చేయడానికి POST JOB పంపండి.", "You have no open jobs. Send POST JOB to post one."));
  const st = (s: string) => ({ applied: T(l, "అప్లై", "applied"), shortlisted: T(l, "షార్ట్‌లిస్ట్", "shortlisted"),
    shared: T(l, "నంబర్ ఇచ్చారు", "number shared"), declined: T(l, "వద్దన్నారు", "declined") } as Record<string, string>)[s] ?? s;
  const blocks = jobs.map((j) => [
    `*${j.code}* · ${jobLine(j)}`,
    j.applicants.length
      ? j.applicants.map((a) => `   ${a.code} (${st(a.status)})`).join("\n")
      : T(l, "   ఇంకా దరఖాస్తులు లేవు", "   No applicants yet"),
  ].join("\n"));
  return say([T(l, "📋 *మీ ఉద్యోగాలు*", "📋 *Your jobs*"), ...blocks, "",
    T(l, "SHORTLIST HJ-… · CLOSE JB-… (ఉద్యోగం భర్తీ అయితే)", "SHORTLIST HJ-… · CLOSE JB-… (when filled)")].join("\n"));
}

const LIMITS = { title: 60, place: 40, pay: 30, note: 300 } as const;
function ask(step: "title" | "place" | "pay" | "note", l: Lang): string {
  return {
    title: groupText(l, "employer"), // v29e: header list first, then the jobs under it
    place: T(l, "📍 ఎక్కడ? (ఊరు / ప్రాంతం)", "📍 Where? (town / area)"),
    pay: T(l, "💰 నెల జీతం? (ఉదా: 15000, లేదా 'మాట్లాడుదాం')", "💰 Pay per month? (e.g. 15000, or 'talk')"),
    note: T(l, "🏢 మీ షాప్ / సంస్థ పేరు, ఇతర వివరాలు (సమయం, అనుభవం, చదువు). లేకపోతే SKIP.", "🏢 Your shop / firm name and other details (timings, experience, education). Or SKIP."),
  }[step];
}

/** v51: Post a job as one full-screen page (role, place, pay, details); the chat then shows it for 1 Post / 2 Cancel. */
export async function postScreen(l: Lang, ops: Pick<JobsOps, "flowId">): Promise<Out | null> {
  return await screenOut(ops.flowId, "bharose_job_post", "wj:post", "POST_JOB",
    T(l, `📝 ఉద్యోగం ఒకే స్క్రీన్‌లో పోస్ట్ చేయండి 👇\n${orType(l)}`, `📝 Post the job on ONE screen 👇\n${orType(l)}`), l, {
      title: T(l, "📢 ఉద్యోగం పోస్ట్", "📢 Post a job"),
      intro: T(l, "ఫీజు, లింకులు, ఫోన్ నంబర్లు వద్దు. అప్లై చేసిన వారి వివరాలు ఇక్కడే వస్తాయి.", "No fees, links or phone numbers. Applicants' details come to you here."),
      l_role: T(l, "ఉద్యోగం / పని", "Job / role"), l_place: T(l, "ఊరు / ప్రాంతం", "Town / area"), l_pay: T(l, "నెల జీతం", "Pay per month"),
      l_note: T(l, "షాప్ / సంస్థ పేరు, సమయం, చదువు (ఐచ్ఛికం)", "Shop / firm name, timings, education (optional)"),
    });
}
const startPost = async (n: string, l: Lang, ops: JobsOps): Promise<Out[]> => {
  await ops.set(n, { a: "post", step: "title", d: { ...blank } }, 1);
  const page = await postScreen(l, ops);
  return page ? [page, ...say(ask("title", l))] : say(ask("title", l));
};
/** v51: a filled Post-a-job page → the same draft and 1 Post / 2 Cancel as the typed steps, with the same checks. */
async function onPostScreen(n: string, l: Lang, ops: JobsOps, data: Record<string, string>): Promise<Out[]> {
  const d: Draft = { title: field(data, "role"), place: field(data, "place"), pay: field(data, "pay"), note: field(data, "note") };
  if (d.title.length < 2 || d.place.length < 2 || !d.pay || (Object.keys(LIMITS) as (keyof Draft)[]).some((k) => d[k].length > LIMITS[k])) {
    return say(T(l, "కొన్ని వివరాలు సరిగా లేవు. POST JOB పంపి మళ్ళీ నింపండి.", "Some details were not right. Send POST JOB and fill it again."));
  }
  if (BAD_POST.test(`${d.title} ${d.place} ${d.pay} ${d.note}`)) {
    return say(T(l, "ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ POST JOB పంపండి.",
      "A job post can't ask for money or contain links or phone numbers. Send POST JOB to start again."));
  }
  await ops.set(n, { a: "post", step: "confirm", d }, 1);
  return say(draftText(d, l));
}

/** undefined = not a jobs message (the next handler looks at it). */
export async function handleWaJobs(m: Inbound, lang: Lang, ops: JobsOps): Promise<Out[] | undefined> {
  if (m.flow?.token === "wj:post") return await onPostScreen(m.from, lang, ops, m.flow.data);
  if (m.kind !== "text" && m.kind !== "interactive" && m.kind !== "button") return undefined;
  const text = (m.text || "").trim().replace(/\s+/g, " ");
  if (!text) return undefined;
  const n = m.from;
  let x: RegExpExecArray | null;
  // Explicit words work from anywhere.
  if (LIST.test(text)) return list(n, lang, ops);
  if (POST.test(text)) return startPost(n, lang, ops);
  if (MINE.test(text)) return mine(n, lang, ops);
  if ((x = CLOSE.exec(text))) {
    const code = codeOf(x[1]!);
    return say(await ops.close(n, code) ? T(lang, `${code} మూసివేశాం.`, `Closed ${code}.`)
      : T(lang, `${code} మీ ఉద్యోగం కాదు లేదా దొరకలేదు.`, `${code} is not your open job.`));
  }
  if ((x = SHORT.exec(text))) return shortlist(n, codeOf(x[1]!), x[2] ? codeOf(x[2]) : null, lang, ops);
  if ((x = SHARE.exec(text))) return share(n, codeOf(x[1]!), true, lang, ops);
  if ((x = NOSHARE.exec(text))) return share(n, codeOf(x[1]!), false, lang, ops);
  if ((x = APPLY.exec(text)) && x[2]) return apply(n, codeOf(x[2]), lang, ops);

  const { st, other } = await ops.state(n);
  if (!st && text === MENU_NO && !other) { await ops.set(n, { a: "menu" }, 1); return say(menuText(lang)); }
  if (st?.a === "menu") {
    if (text === "1") { await ops.clear(n); return ops.startResume(n, lang); }
    if (text === "2") return list(n, lang, ops);
    if (text === "3") return startPost(n, lang, ops);
    if (text === "4") { await ops.clear(n); return mine(n, lang, ops); }
    if (/^\d$/.test(text) && text !== "0") return say(menuText(lang));
    await ops.clear(n);
    return undefined;
  }
  if (!st) {
    return APPLY.test(text) ? say(T(lang, "JOBS పంపి, ఉద్యోగం ఎంచుకుని, తర్వాత APPLY పంపండి.", "Send JOBS, pick a job, then send APPLY.")) : undefined;
  }
  if (GREET.test(text)) { await ops.clear(n); return undefined; } // v29c: Hi always leaves a jobs step
  // v29e: inside the job list of one header, 0 goes back to the header list (not stop).
  if (st.a === "post" && st.step === "title" && st.g !== undefined && st.g >= 0 && text === "0") {
    await ops.set(n, { a: "post", step: "title", d: st.d }, 1);
    return say(ask("title", lang));
  }
  if (CANCEL.test(text)) {
    await ops.clear(n);
    return st.a === "post" ? say(T(lang, "సరే, ఆపాం. మళ్ళీ POST JOB పంపవచ్చు.", "OK, stopped. Send POST JOB to start again.")) : undefined;
  }

  if (st.a === "browse") {
    if (/^\d{1,2}$/.test(text)) {
      const code = st.codes[Number(text) - 1];
      if (!code) return say(T(lang, `1 నుండి ${st.codes.length} వరకు ఒక సంఖ్య పంపండి.`, `Reply a number from 1 to ${st.codes.length}.`));
      const job = await ops.get(code);
      if (!job || job.status !== "open") return say(T(lang, "ఆ ఉద్యోగం మూసివేశారు. JOBS పంపండి.", "That job is closed. Send JOBS."));
      await ops.set(n, { ...st, sel: code }, 1);
      return say(jobText(job, lang));
    }
    if (APPLY.test(text) && st.sel) return apply(n, st.sel, lang, ops);
    return undefined;
  }

  if (st.a === "review") {
    if (text === "1") return shortlist(n, st.seeker, st.job, lang, ops);
    return undefined;
  }

  if (st.a === "share") {
    if (text === "1") return share(n, st.job, true, lang, ops);
    if (text === "2") return share(n, st.job, false, lang, ops);
    return undefined;
  }

  // st.a === "post"
  const d = { ...st.d };
  if (st.step === "confirm") {
    if (text === "1") {
      if (BAD_POST.test(`${d.title} ${d.place} ${d.pay} ${d.note}`)) {
        await ops.clear(n);
        return say(T(lang, "ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ POST JOB పంపండి.",
          "A job post can't ask for money or contain links or phone numbers. Send POST JOB to start again."));
      }
      const r = await ops.post(n, d);
      await ops.clear(n);
      if (r === "too_many") return say(T(lang, "మీకు ఇప్పటికే 10 తెరిచిన ఉద్యోగాలు ఉన్నాయి. ముందు ఒకటి CLOSE చేయండి (MY JOBS).",
        "You already have 10 open jobs. CLOSE one first (see MY JOBS)."));
      return say(T(lang,
        `✅ పోస్ట్ అయింది: *${r.code} · ${d.title}*\nJOBS పంపిన వారికి ఇది కనిపిస్తుంది. ఎవరైనా అప్లై చేస్తే వారి వివరాలు ఇక్కడే వస్తాయి.\nMY JOBS – మీ ఉద్యోగాలు · CLOSE ${r.code} – భర్తీ అయితే`,
        `✅ Posted: *${r.code} · ${d.title}*\nPeople who send JOBS will see it. When someone applies, their details come here.\nMY JOBS – your jobs · CLOSE ${r.code} – when filled`));
    }
    if (text === "2") { await ops.clear(n); return say(T(lang, "రద్దు చేశాం.", "Cancelled.")); }
    return say(draftText(d, lang));
  }
  const step = st.step;
  let value = step === "note" && SKIP.test(text) ? "" : text;
  if (step === "title") {
    // v29e: header number → its job list; job number → that job; 9 → type it; a typed name is used as it is.
    const typing = st.g === -1;
    if (!typing && text === OTHER) {
      await ops.set(n, { a: "post", step: "title", d, g: -1 }, 1);
      return say(T(lang, "✍️ ఏ పని? పేరు టైప్ చేయండి.", "✍️ Which job? Type its name."));
    }
    if (st.g === undefined) {
      const g = pickGroup(text);
      if (g !== null) { await ops.set(n, { a: "post", step: "title", d, g }, 1); return say(subText(g, lang)); }
      if (/^\d+$/.test(text)) return say(ask("title", lang));
    } else if (!typing) {
      const job = pickSub(st.g, text, lang);
      if (job) value = job;
      else if (/^\d+$/.test(text)) return say(subText(st.g, lang));
    }
    if (!typing && value === text) value = findJob(text, lang) ?? text;
  }
  if (value.length > LIMITS[step]) {
    return say(T(lang, `దయచేసి చిన్నగా పంపండి (${LIMITS[step]} అక్షరాల లోపు).`, `Please keep it shorter (under ${LIMITS[step]} letters).`));
  }
  if ((step === "title" || step === "place") && value.length < 2) return say(ask(step, lang));
  if (BAD_POST.test(value)) {
    return say(T(lang, "ఉద్యోగ ప్రకటనలో డబ్బు అడగడం, లింకులు, ఫోన్ నంబర్లు ఉండకూడదు. మళ్ళీ పంపండి.",
      "A job post can't ask for money or contain links or phone numbers. Please send it again."));
  }
  d[step] = value;
  const next = ({ title: "place", place: "pay", pay: "note", note: "confirm" } as const)[step];
  await ops.set(n, { a: "post", step: next, d }, 1);
  return say(next === "confirm" ? draftText(d, lang) : ask(next, lang));
}
