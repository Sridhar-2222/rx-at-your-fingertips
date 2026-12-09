// Temple Doorway screen (owner, 30 Nov 2026: "temple is going to be the screen work … information on temples and inputs
// in vault … make very devotee lovable"). Same data as the WhatsApp bot (temple.ts in the bot, migration
// 20261130130745_temple_doorway + 20261130141821_temple_screen). Everyone can browse temples, live darshan and poojas;
// a devotee signs in from WhatsApp (bot button "🖥️ Temple screen" → one-time link /temple?c=…) and the page keeps a
// device key on this phone. All writes go through temple_web_* functions with that key. No phone numbers are shown.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { WHATSAPP_BOT_NUMBER } from "@/lib/launch-flags";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type EvType = "darshan" | "video" | "friend_visit" | "family_pooja";
export type EvStatus = "draft" | "scheduled" | "live" | "ended" | "cancelled";
export type TempleRef = {
  id: string;
  name: string;
  town: string | null;
  deity: string | null;
  lat: number | null;
  lng: number | null;
};
export type TempleEvent = {
  code: string | null;
  title: string;
  type: EvType;
  status: EvStatus;
  is_public: boolean;
  starts_at: string | null;
  expires_at: string | null;
  youtube_id: string | null;
  has_video_file: boolean;
  owner_name: string | null;
  temple: TempleRef | null;
  praying: number;
  blessings: number;
  joined?: number;
  watched?: number;
};
export type TempleCard = TempleRef & { timings: string | null; live: number };
export type TempleFull = TempleRef & {
  about: string | null;
  timings: string | null;
  festivals: string | null;
  events?: TempleEvent[];
};
export type Browse = { temples: TempleCard[]; live: TempleEvent[]; soon: TempleEvent[] };
export type Blessing = {
  name?: string | null;
  note: string;
  title: string;
  code: string | null;
  at: string;
};
export type Me = {
  name: string | null;
  role: "watcher" | "uploader";
  language: "en" | "te";
  mine: TempleEvent[];
  joined: TempleEvent[];
  blessings: Blessing[];
  sent: Blessing[];
  temples: TempleFull[];
};

// ---------- words ----------
export const TYPE_INFO: Record<EvType, { icon: string; name: T; tone: string }> = {
  darshan: {
    icon: "🔴",
    name: p("Live darshan", "ప్రత్యక్ష దర్శనం"),
    tone: "from-rose-100 to-amber-50",
  },
  video: {
    icon: "🎥",
    name: p("Temple video", "గుడి వీడియో"),
    tone: "from-amber-100 to-orange-50",
  },
  friend_visit: {
    icon: "🚶",
    name: p("Friend's visit", "మిత్రుల దర్శనం"),
    tone: "from-emerald-50 to-amber-50",
  },
  family_pooja: {
    icon: "🪔",
    name: p("Family pooja", "కుటుంబ పూజ"),
    tone: "from-yellow-100 to-orange-50",
  },
};
export const STATUS_NAME: Record<EvStatus, T> = {
  draft: p("Draft", "సిద్ధం అవుతోంది"),
  scheduled: p("Coming up", "త్వరలో"),
  live: p("Now", "ఇప్పుడు"),
  ended: p("Ended", "ముగిసింది"),
  cancelled: p("Cancelled", "రద్దు"),
};

export const tu = {
  title: p("Temple Circles", "Temple Circles"),
  tagline: p(
    "Darshan, poojas and blessings — from temples near you, on your phone.",
    "దర్శనం, పూజలు, ఆశీర్వాదాలు — మీ దగ్గరి గుడుల నుండి, మీ ఫోన్‌లో.",
  ),
  namaskaram: p("Namaskaram", "నమస్కారం"),
  tabHome: p("Darshan", "దర్శనం"),
  tabTemples: p("Temples", "గుడులు"),
  tabStore: p("My Bharose Store", "నా భరోసే స్టోర్"),
  tabShare: p("Share", "పంచుకోండి"),
  liveNow: p("Live darshan now", "ఇప్పుడు ప్రత్యక్ష దర్శనం"),
  noLive: p(
    "No live darshan right now. Poojas and temples are below 🙏",
    "ఇప్పుడు ప్రత్యక్ష దర్శనం లేదు. పూజలు, గుడులు కింద ఉన్నాయి 🙏",
  ),
  soon: p("Poojas coming up", "రాబోయే పూజలు"),
  temples: p("Temples", "దేవాలయాలు"),
  allTemples: p("All temples", "అన్ని గుడులు"),
  noTemples: p(
    "No temples added yet. Be the first to add your temple.",
    "ఇంకా గుడులు చేర్చలేదు. మీ గుడిని మొదట మీరే చేర్చండి.",
  ),
  haveCode: p("Got an invitation code?", "ఆహ్వాన కోడ్ వచ్చిందా?"),
  codeHint: p("e.g. TD-7KQ2MX", "ఉదా: TD-7KQ2MX"),
  open: p("Open", "తెరవండి"),
  badCode: p("A code looks like TD-7KQ2MX.", "కోడ్ ఇలా ఉంటుంది: TD-7KQ2MX."),
  notFound: p(
    "This event has ended or the code is not right.",
    "ఈ కార్యక్రమం ముగిసింది, లేదా కోడ్ సరైనది కాదు.",
  ),
  watch: p("Watch", "చూడండి"),
  praying: p("I'm praying now", "ఇప్పుడు ప్రార్థిస్తున్నాను"),
  prayingDone: p("You are praying with them 🙏", "మీరు వారితో ప్రార్థిస్తున్నారు 🙏"),
  bless: p("Send a blessing", "ఆశీర్వాదం పంపండి"),
  blessHint: p("Your blessing (up to 300 letters)", "మీ ఆశీర్వాదం (300 అక్షరాల లోపు)"),
  blessSent: p("🌸 Your blessing was sent", "🌸 మీ ఆశీర్వాదం పంపాం"),
  send: p("Send", "పంపండి"),
  prayingCount: p("praying", "మంది ప్రార్థిస్తున్నారు"),
  blessingCount: p("blessings", "ఆశీర్వాదాలు"),
  videoInChat: p(
    "This video is shared in WhatsApp. Open it in the chat:",
    "ఈ వీడియో WhatsApp లో ఉంది. చాట్‌లో తెరవండి:",
  ),
  notStarted: p(
    "Not started yet. You will get a WhatsApp message when it goes live.",
    "ఇంకా మొదలవలేదు. మొదలైనప్పుడు WhatsApp లో సందేశం వస్తుంది.",
  ),
  directions: p("Directions", "దారి చూపించు"),
  map: p("Map", "మ్యాప్"),
  deity: p("Deity", "దైవం"),
  timings: p("Darshan timings", "దర్శన సమయాలు"),
  festivals: p("Festivals", "పండుగలు"),
  about: p("About", "వివరాలు"),
  hereNow: p("Darshan and poojas here", "ఇక్కడి దర్శనం, పూజలు"),
  nothingHere: p("Nothing live here right now.", "ఇక్కడ ఇప్పుడు ఏమీ లేదు."),
  search: p("Search temple, town or deity", "గుడి, ఊరు లేదా దైవం వెతకండి"),
  shareInvite: p("Share invite", "ఆహ్వానం పంపండి"),
  report: p("Report", "రిపోర్ట్"),
  reported: p("Thank you. We will look at it.", "ధన్యవాదాలు. మేము పరిశీలిస్తాం."),
  back: p("Back", "వెనుకకు"),
  // sign in
  signInTitle: p("Your Temple Bharose Store", "మీ గుడి భరోసే స్టోర్"),
  signInWhy: p(
    "Pray with others, send blessings, share your darshan and keep everything in one place.",
    "ఇతరులతో ప్రార్థించండి, ఆశీర్వాదాలు పంపండి, మీ దర్శనం పంచుకోండి — అన్నీ ఒకే చోట.",
  ),
  signInSteps: p(
    "1. Tap the button · 2. Send the message on WhatsApp · 3. Tap the link that comes back",
    "1. బటన్ నొక్కండి · 2. WhatsApp లో సందేశం పంపండి · 3. వచ్చిన లింక్ నొక్కండి",
  ),
  signInButton: p("Sign in with WhatsApp", "WhatsApp తో లాగిన్"),
  noPassword: p(
    "No email, no password. WhatsApp keeps it safe.",
    "ఈమెయిల్, పాస్‌వర్డ్ అవసరం లేదు. WhatsApp భద్రతే చాలు.",
  ),
  signingIn: p("Opening your Temple Bharose Store…", "మీ గుడి భరోసే స్టోర్ తెరుస్తున్నాం…"),
  signedInAs: p("Signed in as", "లాగిన్:"),
  linkUsed: p(
    "This link was already used or has expired. Tap 🖥️ Temple screen in WhatsApp again.",
    "ఈ లింక్ ఇప్పటికే వాడారు లేదా సమయం దాటింది. WhatsApp లో 🖥️ స్క్రీన్‌లో తెరవండి మళ్ళీ నొక్కండి.",
  ),
  signOut: p("Sign out on this phone", "ఈ ఫోన్‌లో లాగ్ అవుట్"),
  // store
  myEvents: p("My darshans & poojas", "నా దర్శనాలు, పూజలు"),
  noMine: p("You have not shared anything yet.", "మీరు ఇంకా ఏమీ పంచుకోలేదు."),
  blessingsReceived: p("Blessings for you", "మీకు వచ్చిన ఆశీర్వాదాలు"),
  noBlessings: p(
    "Blessings you receive will bloom here 🌸",
    "మీకు వచ్చే ఆశీర్వాదాలు ఇక్కడ పూస్తాయి 🌸",
  ),
  blessingsSent: p("Blessings I sent", "నేను పంపిన ఆశీర్వాదాలు"),
  joinedEvents: p("Darshans & poojas I joined", "నేను చేరిన దర్శనాలు, పూజలు"),
  noJoined: p("Invitations you open will be kept here.", "మీరు తెరిచిన ఆహ్వానాలు ఇక్కడ ఉంటాయి."),
  myTemples: p("Temples I added", "నేను చేర్చిన గుడులు"),
  addTemple: p("Add a temple", "గుడిని చేర్చండి"),
  edit: p("Edit", "మార్చండి"),
  profile: p("My details", "నా వివరాలు"),
  name: p("Name", "పేరు"),
  language: p("Language", "భాష"),
  role: p("I mostly", "నేను ఎక్కువగా"),
  watcher: p("🙏 Watch & pray", "🙏 చూసి ప్రార్థిస్తాను"),
  uploader: p("📹 Share darshan", "📹 దర్శనం పంచుకుంటాను"),
  save: p("Save", "భద్రపరచండి"),
  saved: p("Saved ✓", "భద్రపరిచాం ✓"),
  joinedN: p("joined", "మంది చేరారు"),
  watchedN: p("watched", "సార్లు చూశారు"),
  goLive: p("Go live now", "ఇప్పుడు ప్రారంభించండి"),
  end: p("End", "ముగించండి"),
  cancel: p("Cancel event", "రద్దు చేయండి"),
  changeLink: p("Add / change YouTube link", "YouTube లింక్ చేర్చండి / మార్చండి"),
  liveTold: p(
    "Live now — everyone who joined gets a WhatsApp message.",
    "ప్రత్యక్షం మొదలైంది — చేరినవారందరికీ WhatsApp లో సందేశం వెళ్తుంది.",
  ),
  confirmCancel: p(
    "Cancel this event? Its code will stop working.",
    "ఈ కార్యక్రమం రద్దు చేయాలా? కోడ్ ఇక పనిచేయదు.",
  ),
  // share
  shareTitle: p("Share with devotees", "భక్తులతో పంచుకోండి"),
  whatShare: p("What are you sharing?", "ఏమి పంచుకుంటున్నారు?"),
  evTitle: p("Title", "పేరు"),
  evTitleHint: p("e.g. Morning aarti at Sri Rama Temple", "ఉదా: శ్రీ రామాలయం ఉదయం హారతి"),
  whichTemple: p("Temple (optional)", "గుడి (ఐచ్ఛికం)"),
  noTemple: p("— No temple —", "— గుడి లేదు —"),
  ytLink: p("YouTube link", "YouTube లింక్"),
  ytHint: p(
    "Start a YouTube Live (or open your video) and paste its link here",
    "YouTube లైవ్ మొదలుపెట్టి (లేదా వీడియో తెరిచి) దాని లింక్ ఇక్కడ పేస్ట్ చేయండి",
  ),
  ytLater: p(
    "You can add the live link later, when the pooja starts.",
    "పూజ మొదలైనప్పుడు లైవ్ లింక్ తర్వాత చేర్చవచ్చు.",
  ),
  when: p("When", "ఎప్పుడు"),
  whoSees: p("Who can see it?", "ఎవరు చూడాలి?"),
  everyone: p("🌍 Everyone", "🌍 అందరూ"),
  family: p("👨‍👩‍👧 Family & friends (with code)", "👨‍👩‍👧 కుటుంబం, మిత్రులు (కోడ్‌తో)"),
  create: p("Share now", "ఇప్పుడు పంచుకోండి"),
  ready: p("Ready! Your invitation code", "సిద్ధం! మీ ఆహ్వాన కోడ్"),
  forward: p("Send it to family, friends and groups:", "కుటుంబం, మిత్రులు, గ్రూపులకు పంపండి:"),
  signInFirst: p(
    "Sign in with WhatsApp to share, pray and bless.",
    "పంచుకోవడానికి, ప్రార్థించడానికి, ఆశీర్వదించడానికి WhatsApp తో లాగిన్ అవ్వండి.",
  ),
  // temple form
  tName: p("Temple name", "గుడి పేరు"),
  tTown: p("Town / village", "ఊరు / గ్రామం"),
  tDeity: p("Main deity", "ప్రధాన దైవం"),
  tTimings: p("Darshan timings", "దర్శన సమయాలు"),
  tTimingsHint: p("e.g. 6 AM – 12 PM, 4 PM – 8 PM", "ఉదా: ఉదయం 6 – 12, సాయంత్రం 4 – 8"),
  tFestivals: p("Festivals", "పండుగలు"),
  tAbout: p("About the temple", "గుడి గురించి"),
  tLocation: p("Use my location (stand at the temple)", "నా లొకేషన్ వాడండి (గుడి దగ్గర నిలబడి)"),
  tLocated: p("📍 Location added", "📍 లొకేషన్ చేర్చాం"),
  // errors
  errSignIn: p("Please sign in with WhatsApp again.", "దయచేసి WhatsApp తో మళ్ళీ లాగిన్ అవ్వండి."),
  errLink: p(
    "Please paste a YouTube link (youtube.com or youtu.be).",
    "దయచేసి YouTube లింక్ పేస్ట్ చేయండి (youtube.com లేదా youtu.be).",
  ),
  errText: p(
    "Please use plain words — no links or phone numbers.",
    "దయచేసి సాధారణ మాటలు రాయండి — లింక్‌లు, ఫోన్ నంబర్లు వద్దు.",
  ),
  errTitle: p("The title should be 3–80 letters.", "పేరు 3–80 అక్షరాలు ఉండాలి."),
  errTime: p("Please choose a time within the next 60 days.", "రాబోయే 60 రోజుల్లో సమయం ఎంచుకోండి."),
  errMany: p(
    "That's a lot for now — please try again a little later 🙏",
    "ఇప్పటికి చాలు — కొంచెం తర్వాత ప్రయత్నించండి 🙏",
  ),
  errMine: p("Only the person who added it can change it.", "చేర్చినవారు మాత్రమే మార్చగలరు."),
  errGeneral: p(
    "Something went wrong. Please try again.",
    "ఏదో పొరపాటు జరిగింది. మళ్ళీ ప్రయత్నించండి.",
  ),
  lang: p("తెలుగు", "English"),
  langNote: p(
    "Your WhatsApp messages come in this language.",
    "మీ WhatsApp సందేశాలు ఈ భాషలో వస్తాయి.",
  ),
  footer: p(
    "Bharose AI · Temple Circles · WhatsApp +91 78424 49808",
    "భరోసే AI · Temple Circles · WhatsApp +91 78424 49808",
  ),
};

// ---------- pure helpers (same rules as the bot and the database) ----------
/** Only real YouTube video / live / shorts links, made into one standard https link. */
export function youtubeOf(t: string): string | null {
  const s = t.trim();
  if (!/^https?:\/\/\S+$/i.test(s)) return null;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0] ?? null;
  else if (
    ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)
  ) {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = /^\/(live|shorts|embed)\/([^/]+)/.exec(u.pathname);
      id = m ? m[2]! : null;
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
}
export const embedOf = (id: string | null) =>
  id && /^[A-Za-z0-9_-]{11}$/.test(id)
    ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`
    : null;
/** Plain words only (blessings, titles, names, temple details): no links, no phone numbers. */
export function textProblem(t: string): "link" | "phone" | null {
  if (/(https?:\/\/|www\.|wa\.me|\.(com|in|net|org|xyz|me|ly)\b)/i.test(t)) return "link";
  if (/(\d[\s-]?){8,}/.test(t)) return "phone";
  return null;
}
export const CODE_RE = /^TD-?[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/;
export function codeOf(t: string): string | null {
  const s = t
    .trim()
    .toUpperCase()
    .replace(/^(TEMPLE\s+)/, "")
    .replace(/\s+/g, "");
  if (!CODE_RE.test(s)) return null;
  return s.startsWith("TD-") ? s : `TD-${s.slice(2)}`;
}
const IST = 5.5 * 3_600_000;
/** "1 Dec, 7:00 AM" in India time. */
export function whenText(iso: string | null): string {
  if (!iso) return "";
  const t = new Date(Date.parse(iso) + IST);
  const h = t.getUTCHours(),
    m = t.getUTCMinutes();
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    t.getUTCMonth()
  ];
  return `${t.getUTCDate()} ${mon}, ${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
/** A datetime-local value ("2026-12-01T07:00") read as India time → ISO. */
export function istLocalToIso(v: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(v);
  if (!m) return null;
  return new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!) - IST).toISOString();
}
export const mapsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
export const directionsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const botLink = (text: string) =>
  `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(text)}`;
export const SIGN_IN_TEXT = "TEMPLE SCREEN";
/** Forwardable invitation (owner, 9 Dec 2026 batch): content + the event's own page link on the app address. It never
 *  carries the bot number, so a friend who taps it opens the event, not a chat with an unknown number. */
export function inviteText(
  e: Pick<TempleEvent, "code" | "title" | "type" | "starts_at" | "owner_name" | "temple">,
  lang: "en" | "te",
  origin = "https://rx-fingertip.lovable.app",
): string {
  const name = TYPE_INFO[e.type].name[lang];
  const who = e.owner_name
    ? lang === "te"
      ? `${e.owner_name} ఆహ్వానిస్తున్నారు`
      : `${e.owner_name} invites you`
    : lang === "te"
      ? "మీకు ఆహ్వానం"
      : "You are invited";
  const lines = [`🛕 ${who}`, `${TYPE_INFO[e.type].icon} ${name}: ${e.title}`];
  if (e.temple) lines.push(`📍 ${e.temple.name}${e.temple.town ? `, ${e.temple.town}` : ""}`);
  if (e.starts_at) lines.push(`🕰️ ${whenText(e.starts_at)}`);
  if (e.code) lines.push((lang === "te" ? "చూడండి: " : "See it: ") + `${origin.replace(/\/$/, "")}/temple?e=${encodeURIComponent(e.code)}`);
  return lines.join("\n");
}
/** Which words to show for a failed call. */
export function errOf(e: unknown): T {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_signed_in/.test(m)) return tu.errSignIn;
  if (/bad_link/.test(m)) return tu.errLink;
  if (/bad_note|bad_name|no_links_or_phones/.test(m)) return tu.errText;
  if (/bad_title/.test(m)) return tu.errTitle;
  if (/bad_time/.test(m)) return tu.errTime;
  if (/too_many/.test(m)) return tu.errMany;
  if (/not_yours/.test(m)) return tu.errMine;
  if (/not_found/.test(m)) return tu.notFound;
  return tu.errGeneral;
}

// ---------- device key (this phone only) ----------
const KEY = "rxf-temple-key";
export function readKey(): string | null {
  try {
    const k = localStorage.getItem(KEY);
    return k && /^[0-9a-f]{64}$/.test(k) ? k : null;
  } catch {
    return null;
  }
}
export function keepKey(k: string | null) {
  try {
    if (k) localStorage.setItem(KEY, k);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

// ---------- data ----------
const db = () => supabase as unknown as SupabaseClient;
async function call<R>(fn: string, args: Record<string, unknown> = {}): Promise<R> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(error.message || "failed");
  return data as R;
}
export const browse = () => call<Browse>("temple_web_browse");
export const templeOf = (id: string) => call<TempleFull | null>("temple_web_temple", { p_id: id });
export const eventOf = (code: string) =>
  call<TempleEvent | null>("temple_web_event", { p_code: code });
export const claim = (code: string) =>
  call<{ token: string; name: string | null }>("temple_web_claim", { p_code: code });
export const loadMe = (key: string) => call<Me>("temple_web_me", { p_token: key });
export const signOut = (key: string) => call<boolean>("temple_web_signout", { p_token: key });
export const saveProfile = (
  key: string,
  name: string,
  language: "en" | "te",
  role: "watcher" | "uploader",
) =>
  call<boolean>("temple_web_profile", {
    p_token: key,
    p_name: name.trim(),
    p_language: language,
    p_role: role,
  });
export const act = (
  key: string,
  code: string,
  action: "watch" | "praying_now" | "blessing" | "report",
  note?: string,
) =>
  call<{ praying: number; blessings: number }>("temple_web_act", {
    p_token: key,
    p_code: code,
    p_action: action,
    p_note: note ?? null,
  });
export const joinEvent = (key: string, code: string) =>
  call<boolean>("temple_web_join", { p_token: key, p_code: code });
export type TempleInput = {
  name: string;
  town: string;
  deity: string;
  about: string;
  timings: string;
  festivals: string;
  lat: number | null;
  lng: number | null;
};
export const saveTemple = (key: string, id: string | null, t: TempleInput) =>
  call<string>("temple_web_save_temple", {
    p_token: key,
    p_id: id,
    p_name: t.name.trim(),
    p_town: t.town,
    p_deity: t.deity,
    p_about: t.about,
    p_timings: t.timings,
    p_festivals: t.festivals,
    p_lat: t.lat,
    p_lng: t.lng,
  });
export const createEvent = (
  key: string,
  x: {
    type: EvType;
    title: string;
    youtube: string | null;
    temple: string | null;
    startsAt: string | null;
    isPublic: boolean;
  },
) =>
  call<string>("temple_web_create_event", {
    p_token: key,
    p_type: x.type,
    p_title: x.title.trim(),
    p_youtube: x.youtube,
    p_temple: x.temple,
    p_starts_at: x.startsAt,
    p_public: x.isPublic,
  });
export const setEvent = (
  key: string,
  code: string,
  status: "live" | "ended" | "cancelled" | "link",
  youtube?: string | null,
) =>
  call<boolean>("temple_web_set_event", {
    p_token: key,
    p_code: code,
    p_status: status,
    p_youtube: youtube ?? null,
  });
