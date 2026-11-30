// Learn & Teach (owner, 30 Nov 2026): one page, two doors. LEARNERS browse announcements, ask to join, or post what
// they want to learn; TEACHERS & SHARERS (music & dance, school teachers & tutors, video makers, crafts / sports /
// elders, anyone else) keep one card with their own subjects and announce classes, batches, videos and events.
// Database: migration 20261130094117_learn_teach (tables lt_*, functions lt_*, private bucket learn-media).
// Phones are never public: a phone given by a person reaches only the other side of an ACCEPTED request.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { linkOk, textProblem, youtubeEmbed, siteName } from "@/lib/groups";

export { linkOk, textProblem, youtubeEmbed, siteName };

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const KINDS = [
  "music",
  "dance",
  "school",
  "video",
  "craft",
  "sports",
  "elders",
  "other",
] as const;
export type Kind = (typeof KINDS)[number];
export const kindInfo: Record<Kind, { icon: string; name: T; hint: T; tone: string }> = {
  music: {
    icon: "🎵",
    name: p("Music", "సంగీతం"),
    hint: p("Singing, keyboard, guitar, tabla, flute", "పాటలు, కీబోర్డ్, గిటార్, తబలా, వేణువు"),
    tone: "from-rose-100 to-amber-50",
  },
  dance: {
    icon: "💃",
    name: p("Dance", "నృత్యం"),
    hint: p("Classical, folk, film dance", "శాస్త్రీయ, జానపద, సినిమా నృత్యం"),
    tone: "from-fuchsia-100 to-rose-50",
  },
  school: {
    icon: "📚",
    name: p("School & tuition", "బడి & ట్యూషన్"),
    hint: p("Maths, science, spoken English, exams", "గణితం, సైన్స్, స్పోకెన్ ఇంగ్లీష్, పరీక్షలు"),
    tone: "from-sky-100 to-indigo-50",
  },
  video: {
    icon: "🎬",
    name: p("How-to videos", "నేర్పే వీడియోలు"),
    hint: p("Cooking, repairs, farming tips", "వంట, రిపేర్లు, వ్యవసాయ చిట్కాలు"),
    tone: "from-violet-100 to-sky-50",
  },
  craft: {
    icon: "🧵",
    name: p("Crafts & art", "చేతి పనులు & కళ"),
    hint: p("Tailoring, drawing, mehendi, pottery", "కుట్టు, బొమ్మలు, మెహందీ, కుండలు"),
    tone: "from-amber-100 to-orange-50",
  },
  sports: {
    icon: "🏏",
    name: p("Sports & yoga", "ఆటలు & యోగా"),
    hint: p("Cricket, kabaddi, chess, yoga", "క్రికెట్, కబడ్డీ, చదరంగం, యోగా"),
    tone: "from-emerald-100 to-lime-50",
  },
  elders: {
    icon: "👵",
    name: p("Elders' wisdom", "పెద్దల జ్ఞానం"),
    hint: p("Stories, songs, old recipes", "కథలు, పాటలు, పాత వంటలు"),
    tone: "from-orange-100 to-yellow-50",
  },
  other: {
    icon: "✨",
    name: p("Anything else", "ఇంకేదైనా"),
    hint: p("Your own skill", "మీ సొంత నైపుణ్యం"),
    tone: "from-slate-100 to-slate-50",
  },
};
export const asKind = (k: unknown): Kind =>
  (KINDS as readonly string[]).includes(String(k)) ? (k as Kind) : "other";

export const POST_KINDS = ["class", "batch", "video", "event", "free"] as const;
export type PostKind = (typeof POST_KINDS)[number];
export const postKindInfo: Record<PostKind, { icon: string; name: T }> = {
  class: { icon: "🧑‍🏫", name: p("Class", "తరగతి") },
  batch: { icon: "🆕", name: p("New batch", "కొత్త బ్యాచ్") },
  video: { icon: "▶️", name: p("Video", "వీడియో") },
  event: { icon: "🎉", name: p("Event / show", "కార్యక్రమం") },
  free: { icon: "🎁", name: p("Free class", "ఉచిత తరగతి") },
};

export const MODES = ["my_place", "your_home", "online", "group"] as const;
export type Mode = (typeof MODES)[number];
export const modeName: Record<Mode, T> = {
  my_place: p("At my place", "మా దగ్గర"),
  your_home: p("At your home", "మీ ఇంటికి వచ్చి"),
  online: p("Online", "ఆన్‌లైన్"),
  group: p("In a group", "గుంపుగా"),
};

export type Teacher = {
  id: string;
  name: string;
  kind: Kind;
  subjects: string[];
  modes: Mode[];
  town: string | null;
  about: string | null;
  photo_path: string | null;
  kids_ok?: boolean;
};
export type Announcement = {
  id: string;
  kind: PostKind;
  title: string;
  body: string | null;
  subject: string | null;
  town: string | null;
  when_text: string | null;
  link_url: string | null;
  media_path: string | null;
  media_type: string | null;
  seats: number | null;
  is_free: boolean;
  for_kids?: boolean;
  age_from?: number | null;
  age_to?: number | null;
  created_at: string;
  expires_at: string;
  teacher: Teacher;
  mine: boolean;
};
export type Want = {
  id: string;
  name: string;
  subject: string;
  kind: Kind;
  town: string | null;
  for_child: boolean;
  note: string | null;
  created_at: string;
  mine: boolean;
  offered: boolean;
};
export type Status = "waiting" | "accepted" | "declined" | "cancelled";
export type ToMe = {
  id: string;
  direction: "ask" | "offer";
  status: Status;
  learner_name: string;
  for_child: boolean;
  note: string | null;
  created_at: string;
  about: string | null;
  phone: string | null;
};
export type Mine = {
  id: string;
  direction: "ask" | "offer";
  status: Status;
  teacher_name: string;
  teacher_kind: Kind;
  note: string | null;
  created_at: string;
  about: string | null;
  phone: string | null;
};
export type MyTeacher = {
  user_id: string;
  display_name: string;
  kind: Kind;
  subjects: string[];
  town: string | null;
  modes: Mode[];
  about: string | null;
  phone: string | null;
  photo_path: string | null;
  kids_ok?: boolean;
  kids_pledge_at?: string | null;
};
export type My = {
  teacher: MyTeacher | null;
  posts: {
    id: string;
    kind: PostKind;
    title: string;
    when_text: string | null;
    hidden: boolean;
    reports: number;
    expires_at: string;
    created_at: string;
  }[];
  to_me: ToMe[];
  mine: Mine[];
  wants: {
    id: string;
    subject: string;
    kind: Kind;
    town: string | null;
    for_child: boolean;
    expires_at: string;
    hidden: boolean;
  }[];
};

// ---- Children's classes (Kids' Corner) ----
export const AGE_BANDS = {
  "3-5": [3, 5],
  "6-9": [6, 9],
  "10-13": [10, 13],
  "14-17": [14, 17],
} as const;
export type AgeBand = keyof typeof AGE_BANDS;
/** "Ages 6–9" text for a children's class; null when no ages were given. */
export function agesText(
  a: Pick<Announcement, "age_from" | "age_to">,
  lang: "en" | "te",
): string | null {
  const f = a.age_from ?? null;
  const t = a.age_to ?? null;
  if (f == null && t == null) return null;
  const span = f != null && t != null ? `${f}–${t}` : f != null ? `${f}+` : `≤${t}`;
  return lang === "te" ? `వయసు ${span}` : `Ages ${span}`;
}
/** The promise a teacher makes before teaching children. */
export const KIDS_PLEDGE = {
  en: "I will teach children only with a parent's OK. The first class will be with a parent present. I will never ask a child for photos, phone numbers or money, and I will talk about fees and times only with the parent.",
  te: "తల్లిదండ్రుల అనుమతితోనే పిల్లలకు నేర్పిస్తాను. మొదటి తరగతి తల్లిదండ్రుల సమక్షంలోనే. పిల్లలను ఫోటోలు, ఫోన్ నంబర్లు, డబ్బు ఎప్పుడూ అడగను; ఫీజు, సమయాలు తల్లిదండ్రులతోనే మాట్లాడతాను.",
};

// ---- Rules (the database checks the same) ----
export const MAX_MEDIA = 20 * 1024 * 1024;
export const BUCKET = "learn-media";
export const phoneOk = (v: string) => !v.trim() || /^[0-9+ -]{6,20}$/.test(v.trim());

/** Subjects typed or said in one go ("keyboard, tabla and singing") → clean list, up to 8, no repeats. */
export function splitSubjects(text: string, keep: string[] = []): string[] {
  const out = [...keep];
  for (const raw of text.split(/,|;|\n|\band\b|(?:^|\s)మరియు(?:\s|$)|\//i)) {
    const s = raw.replace(/\s+/g, " ").trim();
    if (s.length < 2 || s.length > 30) continue;
    if (out.some((x) => x.toLowerCase() === s.toLowerCase())) continue;
    out.push(s);
  }
  return out.slice(0, 8);
}

const EXT: Record<string, { kind: "photo" | "clip"; ext: string }> = {
  "image/jpeg": { kind: "photo", ext: "jpg" },
  "image/png": { kind: "photo", ext: "png" },
  "image/webp": { kind: "photo", ext: "webp" },
  "video/mp4": { kind: "clip", ext: "mp4" },
  "video/webm": { kind: "clip", ext: "webm" },
  "video/quicktime": { kind: "clip", ext: "mov" },
  "video/3gpp": { kind: "clip", ext: "3gp" },
};
export function mediaInfo(file: {
  type: string;
  size: number;
}):
  { kind: "photo" | "clip"; ext: string; type: string } | { error: "type" | "too_big" | "empty" } {
  if (!file.size) return { error: "empty" };
  if (file.size > MAX_MEDIA) return { error: "too_big" };
  const base = (file.type || "").split(";")[0]!.toLowerCase();
  const e = EXT[base];
  return e ? { ...e, type: base } : { error: "type" };
}
export const mediaPath = (userId: string, ext: string, id = crypto.randomUUID()) =>
  `${userId}/${id}.${ext}`;

/** wa.me link for an accepted connection (the person's own WhatsApp; the text names only the class). */
export function waLink(phone: string, about: string | null): string {
  let d = phone.replace(/\D/g, "");
  if (d.length === 10) d = `91${d}`;
  const text = about
    ? `Hello, about "${about}" on Fingertip Learn & Teach.`
    : "Hello, from Fingertip Learn & Teach.";
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

export function daysLeft(iso: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / 86_400_000));
}

// ---- Data ----
const db = () => supabase as unknown as SupabaseClient;
const fail = (e: { message?: string } | null) => {
  if (e) throw new Error(e.message || "failed");
};
const clean = (v: string | null | undefined) => (v ?? "").trim() || null;

export async function browse(kind: Kind | "" = "", q = "", kids = false): Promise<Announcement[]> {
  const { data, error } = await db().rpc("lt_browse", {
    p_kind: kind,
    p_q: q,
    p_limit: 100,
    p_kids: kids,
  });
  fail(error);
  return (data ?? []) as Announcement[];
}
export async function wantsList(kind: Kind | "" = "", q = ""): Promise<Want[]> {
  const { data, error } = await db().rpc("lt_wants_list", { p_kind: kind, p_q: q });
  fail(error);
  return (data ?? []) as Want[];
}
export async function loadMy(): Promise<My | null> {
  const { data, error } = await db().rpc("lt_my");
  fail(error);
  return (data ?? null) as My | null;
}
export type TeacherForm = {
  name: string;
  kind: Kind;
  subjects: string[];
  town: string;
  modes: Mode[];
  about: string;
  phone: string;
  photo_path: string | null;
  kids_ok: boolean;
};
export async function saveTeacher(f: TeacherForm) {
  const { error } = await db().rpc("lt_save_teacher", {
    p_name: f.name.trim(),
    p_kind: f.kind,
    p_subjects: f.subjects,
    p_town: clean(f.town),
    p_modes: f.modes,
    p_about: clean(f.about),
    p_phone: clean(f.phone),
    p_photo_path: f.photo_path,
    p_kids_ok: f.kids_ok,
  });
  fail(error);
}
export type AnnounceForm = {
  kind: PostKind;
  title: string;
  body: string;
  subject: string;
  town: string;
  when: string;
  link: string;
  media_path: string | null;
  media_type: string | null;
  seats: string;
  free: boolean;
  days: number;
  for_kids: boolean;
  ages: AgeBand | null;
};
export async function announce(f: AnnounceForm): Promise<string> {
  const seats = Number.parseInt(f.seats, 10);
  const { data, error } = await db().rpc("lt_announce", {
    p_kind: f.kind,
    p_title: f.title.trim(),
    p_body: clean(f.body),
    p_subject: clean(f.subject),
    p_town: clean(f.town),
    p_when: clean(f.when),
    p_link: clean(f.link),
    p_media_path: f.media_path,
    p_media_type: f.media_type,
    p_seats: Number.isFinite(seats) && seats > 0 ? seats : null,
    p_free: f.free,
    p_days: f.days,
    p_for_kids: f.for_kids,
    p_age_from: f.for_kids && f.ages ? AGE_BANDS[f.ages][0] : null,
    p_age_to: f.for_kids && f.ages ? AGE_BANDS[f.ages][1] : null,
  });
  fail(error);
  return data as string;
}
export async function removePost(id: string) {
  const { data, error } = await db().rpc("lt_remove_post", { p_post: id });
  fail(error);
  if (data) await supabase.storage.from(BUCKET).remove([data as string]);
}
export async function ask(
  postId: string,
  name: string,
  note: string,
  phone: string,
  forChild: boolean,
) {
  const { error } = await db().rpc("lt_ask", {
    p_post: postId,
    p_name: name.trim(),
    p_note: clean(note),
    p_phone: clean(phone),
    p_for_child: forChild,
  });
  fail(error);
}
export async function postWant(
  name: string,
  subject: string,
  kind: Kind,
  town: string,
  forChild: boolean,
  note: string,
) {
  const { error } = await db().rpc("lt_want", {
    p_name: name.trim(),
    p_subject: subject.trim(),
    p_kind: kind,
    p_town: clean(town),
    p_for_child: forChild,
    p_note: clean(note),
  });
  fail(error);
}
export async function removeWant(id: string) {
  const { error } = await db().rpc("lt_remove_want", { p_want: id });
  fail(error);
}
export async function offer(wantId: string, note: string) {
  const { error } = await db().rpc("lt_offer", { p_want: wantId, p_note: clean(note) });
  fail(error);
}
export async function answer(id: string, accept: boolean, phone = "") {
  const { error } = await db().rpc("lt_answer", {
    p_request: id,
    p_accept: accept,
    p_phone: clean(phone),
  });
  fail(error);
}
export async function cancel(id: string) {
  const { error } = await db().rpc("lt_cancel", { p_request: id });
  fail(error);
}
export async function report(id: string, reason: string) {
  const { error } = await db().rpc("lt_report", { p_post: id, p_reason: reason });
  fail(error);
}
export async function uploadMedia(
  userId: string,
  file: File,
  ext: string,
  type: string,
): Promise<string> {
  const path = mediaPath(userId, ext);
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: type, upsert: false });
  fail(error);
  return path;
}
export async function mediaUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

// ---- Words ----
const CODES = [
  "no_phone",
  "no_fee",
  "link_not_allowed",
  "too_big",
  "type",
  "already",
  "own",
  "bad_phone",
  "bad_name",
  "bad_title",
  "bad_subject",
  "video_needed",
  "too_many_today",
  "too_many_open",
  "too_many_subjects",
  "not_teacher",
  "sign_in",
  "kids_pledge_needed",
  "bad_ages",
] as const;
export const codeOf = (e: unknown) => {
  const m = String((e as Error)?.message ?? e);
  return CODES.find((c) => m.includes(c)) ?? "other";
};
export const errText = (code: string): T =>
  ({
    no_phone: p(
      "Please don't write phone numbers here. Numbers are shared only after a request is accepted.",
      "ఇక్కడ ఫోన్ నంబర్లు రాయకండి. అంగీకరించాకే నంబర్ చూపిస్తాం.",
    ),
    no_fee: p("Words asking for a fee are not allowed.", "ఫీజు అడిగే మాటలు పెట్టకూడదు."),
    link_not_allowed: p(
      "Only YouTube, Instagram, Facebook, ShareChat or Moj links.",
      "YouTube, Instagram, Facebook, ShareChat, Moj లింకులు మాత్రమే.",
    ),
    too_big: p(
      "Too big (20 MB max). Put it on YouTube and paste the link.",
      "చాలా పెద్దది (20 MB వరకే). YouTube లో పెట్టి లింక్ ఇవ్వండి.",
    ),
    type: p("Only photos or video clips.", "ఫోటోలు లేదా వీడియోలు మాత్రమే."),
    already: p("Already sent — wait for the answer.", "ఇప్పటికే పంపారు — జవాబు కోసం ఆగండి."),
    own: p("That's your own.", "అది మీదే."),
    bad_phone: p("Check the phone number.", "ఫోన్ నంబర్ చూడండి."),
    bad_name: p("Your name should be 2 to 40 letters.", "మీ పేరు 2 నుండి 40 అక్షరాలు ఉండాలి."),
    bad_title: p("Give a short title (3 to 80 letters).", "చిన్న శీర్షిక ఇవ్వండి (3–80 అక్షరాలు)."),
    bad_subject: p("Say what you want to learn.", "ఏం నేర్చుకోవాలో చెప్పండి."),
    video_needed: p("Add a video link or a clip.", "వీడియో లింక్ లేదా క్లిప్ పెట్టండి."),
    too_many_today: p("That's enough for today — try tomorrow.", "ఈరోజుకు చాలు — రేపు మళ్లీ."),
    too_many_open: p(
      "You have many showing already. Remove an old one first.",
      "చాలా ఉన్నాయి. పాతది ఒకటి తీసేయండి.",
    ),
    too_many_subjects: p("Up to 8 subjects.", "8 విషయాల వరకే."),
    not_teacher: p("Make your teacher card first.", "ముందు మీ టీచర్ కార్డ్ చేయండి."),
    sign_in: p("Please sign in first.", "ముందు సైన్ ఇన్ చేయండి."),
    kids_pledge_needed: p(
      'Tick "I teach children" on your card first.',
      'ముందు మీ కార్డ్‌లో "పిల్లలకు నేర్పిస్తాను" టిక్ చేయండి.',
    ),
    bad_ages: p("Pick an age group.", "వయసు గుంపు ఎంచుకోండి."),
  })[code] ??
  p(
    "Could not send. Check the internet and try again.",
    "పంపలేకపోయాం. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.",
  );

export const ltUi = {
  title: p("Learn & Teach", "నేర్చుకో & నేర్పించు"),
  tagline: p(
    "Music, dance, school lessons, crafts, sports, stories — from people near you.",
    "సంగీతం, నృత్యం, బడి పాఠాలు, చేతి పనులు, ఆటలు, కథలు — మీ దగ్గరి వాళ్ల నుంచి.",
  ),
  learnDoor: p("I want to learn", "నేను నేర్చుకోవాలి"),
  learnDoorSub: p("For me or my child", "నాకు లేదా నా పిల్లలకు"),
  teachDoor: p("I teach or share", "నేను నేర్పిస్తాను"),
  teachDoorSub: p(
    "Teachers, tutors, video makers, elders",
    "టీచర్లు, ట్యూటర్లు, వీడియోలు చేసేవాళ్లు, పెద్దలు",
  ),
  safety: p(
    "Phone numbers stay hidden until both agree. Never pay before meeting. Report anything wrong.",
    "ఇద్దరూ ఒప్పుకునే వరకు నంబర్లు దాచబడతాయి. కలవకముందు డబ్బు కట్టకండి. తప్పుగా ఉంటే రిపోర్ట్ చేయండి.",
  ),
  fresh: p("New this week", "ఈ వారం కొత్తవి"),
  all: p("All", "అన్నీ"),
  search: p("Search: keyboard, maths, Rekurthi…", "వెతకండి: కీబోర్డ్, గణితం, రేకుర్తి…"),
  nothing: p(
    "Nothing here yet. Be the first — or tell teachers what you want to learn.",
    "ఇంకా ఏమీ లేదు. మీరే మొదలుపెట్టండి — లేదా ఏం నేర్చుకోవాలో చెప్పండి.",
  ),
  askJoin: p("Ask to join", "చేరాలని అడగండి"),
  asked: p("Request sent ✓", "అడిగారు ✓"),
  signIn: p("Sign in to continue", "కొనసాగడానికి సైన్ ఇన్"),
  yourName: p("Your name", "మీ పేరు"),
  forChild: p("This is for my child", "ఇది నా పిల్లల కోసం"),
  note: p("A line for the teacher (optional)", "టీచర్‌కి ఒక మాట (ఐచ్ఛికం)"),
  myPhone: p("My phone (shared only if accepted)", "నా ఫోన్ (అంగీకరిస్తేనే చూపిస్తాం)"),
  send: p("Send", "పంపండి"),
  cancel: p("Cancel", "రద్దు"),
  back: p("Back", "వెనక్కి"),
  wantTitle: p("Tell teachers what you want to learn", "ఏం నేర్చుకోవాలో టీచర్లకు చెప్పండి"),
  wantSubject: p(
    "What to learn (e.g. Keyboard, Spoken English)",
    "ఏం నేర్చుకోవాలి (ఉదా: కీబోర్డ్, స్పోకెన్ ఇంగ్లీష్)",
  ),
  town: p("Town / area", "ఊరు / ప్రాంతం"),
  postWant: p("Post it", "పెట్టండి"),
  myRequests: p("My requests", "నా అభ్యర్థనలు"),
  myWants: p("What I asked for", "నేను అడిగినవి"),
  offersForYou: p("Teachers offered to teach you", "టీచర్లు నేర్పుతామన్నారు"),
  card: p("My teacher card", "నా టీచర్ కార్డ్"),
  makeCard: p("Make my card (1 minute)", "నా కార్డ్ చేయండి (1 నిమిషం)"),
  editCard: p("Change my card", "కార్డ్ మార్చండి"),
  whatITeach: p(
    "What I teach — type or say several at once",
    "నేను నేర్పేవి — ఒకేసారి చాలా చెప్పవచ్చు",
  ),
  addSubject: p("Add", "చేర్చండి"),
  howITeach: p("How I teach", "ఎలా నేర్పిస్తాను"),
  about: p("About me (optional)", "నా గురించి (ఐచ్ఛికం)"),
  myPhoneT: p("My phone (shown only to learners I accept)", "నా ఫోన్ (నేను ఒప్పుకున్న వాళ్లకే)"),
  photo: p("My photo (optional)", "నా ఫోటో (ఐచ్ఛికం)"),
  save: p("Save", "సేవ్"),
  saved: p("Saved ✓", "సేవ్ అయింది ✓"),
  announce: p("Announce", "ప్రకటించండి"),
  announceTitle: p(
    "Title (e.g. Keyboard for beginners)",
    "శీర్షిక (ఉదా: మొదలుపెట్టేవాళ్లకు కీబోర్డ్)",
  ),
  when: p("When (e.g. Sat & Sun 5 pm)", "ఎప్పుడు (ఉదా: శని, ఆది సాయంత్రం 5)"),
  details: p("Details (optional)", "వివరాలు (ఐచ్ఛికం)"),
  videoLink: p("YouTube / Instagram link (optional)", "YouTube / Instagram లింక్ (ఐచ్ఛికం)"),
  addClip: p("Add a photo or short clip (20 MB)", "ఫోటో లేదా చిన్న వీడియో (20 MB)"),
  seats: p("Seats (optional)", "సీట్లు (ఐచ్ఛికం)"),
  free: p("Free", "ఉచితం"),
  showFor: p("Show for", "ఎన్ని రోజులు"),
  days: p("days", "రోజులు"),
  announced: p(
    "Announced ✓ — learners can see it now.",
    "ప్రకటించారు ✓ — ఇప్పుడు అందరికీ కనిపిస్తుంది.",
  ),
  requests: p("Requests to me", "నాకు వచ్చిన అభ్యర్థనలు"),
  noRequests: p(
    "No requests yet. Share your announcement on WhatsApp.",
    "ఇంకా అభ్యర్థనలు లేవు. మీ ప్రకటనను WhatsApp లో పంచుకోండి.",
  ),
  accept: p("Accept", "ఒప్పుకోండి"),
  decline: p("Not now", "ఇప్పుడు కాదు"),
  looking: p("Learners looking", "నేర్చుకోవాలనుకునేవాళ్లు"),
  offerTeach: p("I can teach this", "నేను నేర్పగలను"),
  offered: p("Offered ✓", "చెప్పారు ✓"),
  myPosts: p("My announcements", "నా ప్రకటనలు"),
  remove: p("Remove", "తీసేయండి"),
  report: p("Report", "రిపోర్ట్"),
  reported: p("Thanks — we'll look.", "ధన్యవాదాలు — చూస్తాం."),
  call: p("Call", "కాల్"),
  whatsapp: p("WhatsApp", "WhatsApp"),
  share: p("Share on WhatsApp", "WhatsApp లో పంచుకోండి"),
  childNote: p(
    "Learning for a child? A parent should send the request and go to the first class together.",
    "పిల్లల కోసమా? తల్లిదండ్రులే అడిగి, మొదటి తరగతికి కలిసి వెళ్ళండి.",
  ),
  watchSignIn: p("Sign in to watch this clip", "ఈ వీడియో చూడడానికి సైన్ ఇన్"),
  daysLeft: p("days left", "రోజులు మిగిలాయి"),
  forChildTag: p("for a child", "పిల్లల కోసం"),
  status: {
    waiting: p("Waiting", "ఎదురుచూస్తోంది"),
    accepted: p("Accepted", "ఒప్పుకున్నారు"),
    declined: p("Not now", "ఇప్పుడు కాదు"),
    cancelled: p("Withdrawn", "వెనక్కి తీసుకున్నారు"),
  } as Record<Status, T>,
  withdraw: p("Withdraw", "వెనక్కి తీసుకోండి"),
  hiddenTag: p("Hidden after reports", "రిపోర్టుల వల్ల దాచబడింది"),
  teachKids: p("I teach children", "పిల్లలకు నేర్పిస్తాను"),
  pledgeTitle: p("My promise to parents", "తల్లిదండ్రులకు నా మాట"),
  forKids: p("For children (Kids' Corner)", "పిల్లల కోసం (కిడ్స్ కార్నర్)"),
  ageGroup: p("Age group", "వయసు గుంపు"),
  kidsTag: p("For kids", "పిల్లలకు"),
  kidsTeacher: p("Teaches children", "పిల్లలకు నేర్పిస్తారు"),
};

/** Text for sharing an announcement from the person's own WhatsApp. */
export function shareText(
  a: Pick<Announcement, "title" | "when_text" | "teacher">,
  url: string,
): string {
  return [
    `${kindInfo[asKind(a.teacher.kind)].icon} ${a.title}`,
    a.when_text ? `🗓 ${a.when_text}` : "",
    `👤 ${a.teacher.name}`,
    url,
  ]
    .filter(Boolean)
    .join("\n");
}
