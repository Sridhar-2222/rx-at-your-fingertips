// Groups (owner, 30 Nov 2026: "Build Groups this way"): interest / town chat threads for youth inside Bharose AI
// Store. Database: migration 20261130040713_groups (tables gr_*, functions gr_*, private bucket group-media).
// Phone-first: text stays online; photos, clips and voice notes pass through group-media for 3 days only, and each
// phone keeps its own copy in IndexedDB (rxf-groups). Safety (low-watch): no phone numbers, no "pay a fee" words,
// video links only from known video sites, 3 reports hide a post, group admins can hide.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type Group = {
  id: string;
  name: string;
  about: string | null;
  topic: string;
  town: string | null;
  is_open: boolean;
  created_by: string | null;
  kind: "circle" | "dm";
  invite_code: string | null;
  pinned_post: string | null;
  frozen_by: string | null;
};
export type Member = {
  group_id: string;
  user_id: string;
  role: "admin" | "member";
  display_name: string;
};
export type PostKind = "text" | "link" | "photo" | "clip" | "voice";
export type Post = {
  id: string;
  group_id: string;
  author_id: string;
  kind: PostKind;
  body: string | null;
  link_url: string | null;
  media_path: string | null;
  media_type: string | null;
  media_bytes: number | null;
  media_until: string | null;
  reply_to: string | null;
  hidden: boolean;
  hidden_reason: string | null;
  reports: number;
  created_at: string;
};
export type Reaction = { post_id: string; user_id: string; emoji: string };

export const EMOJIS = ["👍", "❤️", "😂", "👏", "🔥"] as const;
export const MAX_MEDIA = 8 * 1024 * 1024;
export const MEDIA_DAYS = 3;
export const BUCKET = "group-media";

// ---- Rules (the database checks the same; these give a friendly message before sending) ----
/** "no_phone" | "no_fee" | null — same rule as gr_text_problem in the database. */
export function textProblem(text: string | null | undefined): "no_phone" | "no_fee" | null {
  if (!text) return null;
  if (/[6-9]\d{9}/.test(text.replace(/\D/g, ""))) return "no_phone";
  if (
    /(registration|joining|security|processing|training)\s*(fee|fees|charge|charges|deposit|amount)/i.test(
      text,
    )
  )
    return "no_fee";
  return null;
}
const LINK_RE =
  /^https:\/\/((www|m)\.)?(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.watch|sharechat\.com|mojapp\.in)\/\S*$/i;
/** Video links only from known video sites (same as gr_link_ok). */
export const linkOk = (url: string) => LINK_RE.test(url.trim());
/** First allowed video link inside a message, if any. */
export function findLink(text: string): string | null {
  for (const m of text.match(/https:\/\/\S+/gi) ?? []) if (linkOk(m)) return m;
  return null;
}
/** YouTube id → embeddable player URL (plays inside the thread); other sites open in a new tab. */
export function youtubeEmbed(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/i,
  );
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}
export function siteName(url: string): string {
  const h = url.toLowerCase();
  if (h.includes("instagram")) return "Instagram";
  if (h.includes("youtu")) return "YouTube";
  if (h.includes("facebook") || h.includes("fb.watch")) return "Facebook";
  if (h.includes("sharechat")) return "ShareChat";
  if (h.includes("moj")) return "Moj";
  return "Video";
}

const EXT: Record<string, { kind: Exclude<PostKind, "text" | "link">; ext: string }> = {
  "image/jpeg": { kind: "photo", ext: "jpg" },
  "image/png": { kind: "photo", ext: "png" },
  "image/webp": { kind: "photo", ext: "webp" },
  "video/mp4": { kind: "clip", ext: "mp4" },
  "video/webm": { kind: "clip", ext: "webm" },
  "video/quicktime": { kind: "clip", ext: "mov" },
  "video/3gpp": { kind: "clip", ext: "3gp" },
  "audio/webm": { kind: "voice", ext: "webm" },
  "audio/ogg": { kind: "voice", ext: "ogg" },
  "audio/mp4": { kind: "voice", ext: "m4a" },
  "audio/mpeg": { kind: "voice", ext: "mp3" },
  "audio/aac": { kind: "voice", ext: "aac" },
};
/** What a picked/recorded file becomes, or why it can't be posted. */
export function mediaInfo(
  file: { type: string; size: number },
  recordedVoice = false,
):
  | { kind: "photo" | "clip" | "voice"; ext: string; type: string }
  | { error: "type" | "too_big" | "empty" } {
  if (!file.size) return { error: "empty" };
  if (file.size > MAX_MEDIA) return { error: "too_big" };
  const base = (file.type || "").split(";")[0]!.toLowerCase();
  const e = EXT[base];
  if (!e) return { error: "type" };
  // A voice recording in webm comes as audio/webm; a video file as video/webm.
  if (recordedVoice && e.kind !== "voice") return { error: "type" };
  return { kind: e.kind, ext: e.ext, type: base };
}
export const mediaPath = (groupId: string, userId: string, ext: string, id = crypto.randomUUID()) =>
  `${groupId}/${userId}/${id}.${ext}`;
export const mediaExpired = (post: Pick<Post, "media_until">, now = Date.now()) =>
  !!post.media_until && Date.parse(post.media_until) < now;

export const TOPICS = ["jobs", "health", "skills", "study", "fun", "town", "other"] as const;
/** Circle kinds (Circles v2). Job circles and youth circles are two spaces; each topic belongs to one. */
export const JOB_TOPICS = [
  "jobs",
  "health",
  "pharmacy",
  "freshers",
  "skilled",
  "interview",
  "alerts",
] as const;
export const YOUTH_TOPICS = [
  "workplace",
  "village",
  "community",
  "activity",
  "friends",
  "college",
  "talent",
  "music",
  "art",
  "skills",
  "games",
  "fun",
  "town",
  "study",
  "live",
  "other",
] as const;
export type Realm = "job" | "youth";
export const realmOf = (topic: string): Realm =>
  (JOB_TOPICS as readonly string[]).includes(topic) ? "job" : "youth";
/** Unread badge text: nothing for 0, "9+" above 9. */
export const badge = (n: number) => (n <= 0 ? "" : n > 9 ? "9+" : String(n));
/** Friend and invite links carry an 8-letter code (no 0 O 1 I). */
export const CODE_RE = /^[A-Z2-9]{8}$/;
export const cleanCode = (s: string) => s.trim().toUpperCase();
export const goodCode = (s: string) => CODE_RE.test(cleanCode(s));
export const inviteLink = (origin: string, code: string) => `${origin}/circles/join/${code}`;
export const friendLink = (origin: string, code: string) => `${origin}/circles/friend/${code}`;
export const topicLabel: Record<string, T> = {
  jobs: p("Jobs", "ఉద్యోగాలు"),
  health: p("Health jobs", "ఆరోగ్య ఉద్యోగాలు"),
  skills: p("Skills", "నైపుణ్యాలు"),
  study: p("Study", "చదువు"),
  fun: p("Fun", "సరదా"),
  town: p("My town", "నా ఊరు"),
  other: p("Other", "ఇతర"),
  pharmacy: p("Pharmacy jobs", "ఫార్మసీ ఉద్యోగాలు"),
  freshers: p("Students & freshers", "విద్యార్థులు, ఫ్రెషర్స్"),
  skilled: p("Skilled workers", "నైపుణ్య కార్మికులు"),
  interview: p("Interview prep", "ఇంటర్వ్యూ సిద్ధత"),
  alerts: p("Job alerts", "ఉద్యోగ సమాచారం"),
  friends: p("Friends", "స్నేహితులు"),
  college: p("College", "కాలేజీ"),
  talent: p("Talent", "ప్రతిభ"),
  music: p("Music", "సంగీతం"),
  workplace: p("My workplace", "నా పని చోటు"),
  village: p("My village", "నా ఊరు (గ్రామం)"),
  community: p("My community", "కులం / సంఘం"),
  activity: p("An activity", "ఒక కార్యకలాపం"),
  art: p("Creativity & art", "కళ"),
  games: p("Games & challenges", "ఆటలు, సవాళ్లు"),
  live: p("Live shows", "ప్రత్యక్ష ప్రదర్శనలు"),
};

// ---- Database ----
const db = () => supabase as unknown as SupabaseClient;
const fail = (e: { message?: string } | null) => {
  if (e) throw new Error(e.message || "failed");
};

export async function listGroups(): Promise<Group[]> {
  const { data, error } = await db()
    .from("gr_groups")
    .select(
      "id, name, about, topic, town, is_open, created_by, kind, invite_code, pinned_post, frozen_by",
    )
    .order("created_at");
  fail(error);
  return (data ?? []) as Group[];
}
export async function myMemberships(userId: string): Promise<Member[]> {
  const { data, error } = await db()
    .from("gr_members")
    .select("group_id, user_id, role, display_name")
    .eq("user_id", userId);
  fail(error);
  return (data ?? []) as Member[];
}
export async function groupMembers(groupId: string): Promise<Member[]> {
  const { data, error } = await db()
    .from("gr_members")
    .select("group_id, user_id, role, display_name")
    .eq("group_id", groupId);
  fail(error);
  return (data ?? []) as Member[];
}
export async function groupPosts(groupId: string, limit = 200): Promise<Post[]> {
  const { data, error } = await db()
    .from("gr_posts")
    .select(
      "id, group_id, author_id, kind, body, link_url, media_path, media_type, media_bytes, media_until, reply_to, hidden, hidden_reason, reports, created_at",
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(limit);
  fail(error);
  return ((data ?? []) as Post[]).reverse();
}
export async function groupReactions(postIds: string[]): Promise<Reaction[]> {
  if (!postIds.length) return [];
  const { data, error } = await db()
    .from("gr_reactions")
    .select("post_id, user_id, emoji")
    .in("post_id", postIds);
  fail(error);
  return (data ?? []) as Reaction[];
}
export async function createGroup(g: {
  name: string;
  about: string;
  topic: string;
  town: string;
  display: string;
}): Promise<string> {
  const { data, error } = await db().rpc("gr_create_group", {
    p_name: g.name,
    p_about: g.about,
    p_topic: g.topic,
    p_town: g.town,
    p_display: g.display,
  });
  fail(error);
  return data as string;
}
export async function joinGroup(groupId: string, display: string) {
  const { error } = await db().rpc("gr_join", { p_group: groupId, p_display: display });
  fail(error);
}
export async function leaveGroup(groupId: string) {
  const { error } = await db().rpc("gr_leave", { p_group: groupId });
  fail(error);
}
export async function sendPost(
  groupId: string,
  x: {
    kind: PostKind;
    body?: string | null;
    link?: string | null;
    mediaPath?: string | null;
    mediaType?: string | null;
    mediaBytes?: number | null;
    replyTo?: string | null;
  },
): Promise<string> {
  const { data, error } = await db().rpc("gr_post", {
    p_group: groupId,
    p_kind: x.kind,
    p_body: x.body ?? null,
    p_link: x.link ?? null,
    p_media_path: x.mediaPath ?? null,
    p_media_type: x.mediaType ?? null,
    p_media_bytes: x.mediaBytes ?? null,
    p_reply_to: x.replyTo ?? null,
  });
  fail(error);
  return data as string;
}
export async function react(postId: string, emoji: string | null) {
  const { error } = await db().rpc("gr_react", { p_post: postId, p_emoji: emoji });
  fail(error);
}
export async function report(postId: string, reason: string): Promise<number> {
  const { data, error } = await db().rpc("gr_report", { p_post: postId, p_reason: reason });
  fail(error);
  return data as number;
}
export async function hidePost(postId: string, hidden: boolean) {
  const { error } = await db().rpc("gr_hide", { p_post: postId, p_hidden: hidden });
  fail(error);
}
export async function uploadMedia(path: string, file: Blob, type: string) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: type, upsert: false });
  fail(error);
}
export async function removeMedia(path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}
export async function downloadMedia(path: string): Promise<Blob | null> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  return error ? null : data;
}
/** Media older than 3 days: remove the files this member may remove, then clear their paths. */
export async function sweepExpired(posts: Post[], now = Date.now()) {
  const old = posts.filter((x) => x.media_path && mediaExpired(x, now));
  if (!old.length) return 0;
  await supabase.storage.from(BUCKET).remove(old.map((x) => x.media_path!));
  const { data } = await db().rpc("gr_media_gone", { p_posts: old.map((x) => x.id) });
  return (data as number) ?? 0;
}

// ---- Circles v2: private circles, friend chats, mute, block, unread, pins ----
export async function createCircle(g: {
  name: string;
  about: string;
  topic: string;
  town: string;
  display: string;
  isPrivate: boolean;
}): Promise<string> {
  const { data, error } = await db().rpc("gr_create_circle", {
    p_name: g.name,
    p_about: g.about,
    p_topic: g.topic,
    p_town: g.town,
    p_display: g.display,
    p_private: g.isPrivate,
  });
  fail(error);
  return data as string;
}
export async function joinByCode(code: string, display: string): Promise<string> {
  const { data, error } = await db().rpc("gr_join_code", {
    p_code: cleanCode(code),
    p_display: display,
  });
  fail(error);
  return data as string;
}
export async function rotateInvite(groupId: string): Promise<string> {
  const { data, error } = await db().rpc("gr_rotate_invite", { p_group: groupId });
  fail(error);
  return data as string;
}
export async function makeFriendLink(display: string): Promise<string> {
  const { data, error } = await db().rpc("gr_make_friend_link", { p_display: display });
  fail(error);
  return data as string;
}
export async function friendLinkInfo(code: string): Promise<string | null> {
  const { data, error } = await db().rpc("gr_friend_link_info", { p_code: cleanCode(code) });
  fail(error);
  return (data as string | null) ?? null;
}
export async function acceptFriendLink(code: string, display: string): Promise<string> {
  const { data, error } = await db().rpc("gr_accept_friend_link", {
    p_code: cleanCode(code),
    p_display: display,
  });
  fail(error);
  return data as string;
}
export type Unread = { group_id: string; n: number; muted: boolean };
export async function unreadCounts(): Promise<Unread[]> {
  const { data, error } = await db().rpc("gr_unread");
  fail(error);
  return (data ?? []) as Unread[];
}
export async function markRead(groupId: string) {
  const { error } = await db().rpc("gr_mark_read", { p_group: groupId });
  fail(error);
}
export async function setMuted(groupId: string, muted: boolean) {
  const { error } = await db().rpc("gr_set_muted", { p_group: groupId, p_muted: muted });
  fail(error);
}
export async function pinPost(groupId: string, postId: string | null) {
  const { error } = await db().rpc("gr_pin", { p_group: groupId, p_post: postId });
  fail(error);
}
export async function blockUser(userId: string) {
  const { error } = await db().rpc("gr_block_user", { p_user: userId });
  fail(error);
}
export async function unblockUser(userId: string) {
  const { error } = await db().rpc("gr_unblock_user", { p_user: userId });
  fail(error);
}
export async function myBlocks(): Promise<string[]> {
  const { data, error } = await db().from("gr_blocks").select("blocked_id");
  fail(error);
  return (data ?? []).map((r: { blocked_id: string }) => r.blocked_id);
}
/** The other person's name in a friends chat. */
export const friendName = (members: Member[], me: string) =>
  members.find((m) => m.user_id !== me)?.display_name ?? "Friend";
/** Posts without those authors (blocked people are hidden for me). */
export const withoutBlocked = <T extends { author_id: string }>(posts: T[], blocked: string[]) =>
  blocked.length ? posts.filter((x) => !blocked.includes(x.author_id)) : posts;
/** Search my circles and chats by name (words may be in any order, case ignored). */
export function searchGroups<T extends { name: string }>(
  items: T[],
  q: string,
  nameOf: (g: T) => string = (g) => g.name,
): T[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length
    ? items.filter((g) => words.every((w) => nameOf(g).toLowerCase().includes(w)))
    : items;
}

// ---- This phone's copy of media (IndexedDB rxf-groups / media, key = post id) ----
const IDB = "rxf-groups";
function openIdb(): Promise<IDBDatabase> {
  return new Promise((ok, bad) => {
    const r = indexedDB.open(IDB, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains("media")) r.result.createObjectStore("media");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
}
export async function phoneGet(postId: string): Promise<Blob | null> {
  try {
    const d = await openIdb();
    const v = await new Promise<Blob | undefined>((ok, bad) => {
      const r = d.transaction("media").objectStore("media").get(postId);
      r.onsuccess = () => ok(r.result as Blob | undefined);
      r.onerror = () => bad(r.error);
    });
    d.close();
    return v ?? null;
  } catch {
    return null;
  }
}
export async function phonePut(postId: string, blob: Blob) {
  try {
    const d = await openIdb();
    await new Promise<void>((ok, bad) => {
      const t = d.transaction("media", "readwrite");
      t.objectStore("media").put(blob, postId);
      t.oncomplete = () => ok();
      t.onerror = () => bad(t.error);
    });
    d.close();
  } catch {
    /* private mode / full: the online copy still works for 3 days */
  }
}

// The name this person uses in groups (kept on this phone).
const NAME_KEY = "rxf-gr-name";
export const savedName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};
export const keepName = (n: string) => {
  try {
    localStorage.setItem(NAME_KEY, n);
  } catch {
    /* fine */
  }
};

// ---- Words ----
export const errText = (code: string): T =>
  ({
    no_phone: p(
      "Phone numbers are not allowed. Talk here; numbers stay private.",
      "ఫోన్ నంబర్లు పెట్టకూడదు. ఇక్కడే మాట్లాడండి; నంబర్లు గోప్యంగా ఉంటాయి.",
    ),
    no_fee: p(
      "Never pay money for a job. Posts asking for fees are blocked.",
      "ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి. ఫీజు అడిగే పోస్టులు ఆపబడతాయి.",
    ),
    link_not_allowed: p(
      "Only YouTube, Instagram, Facebook, ShareChat or Moj video links.",
      "YouTube, Instagram, Facebook, ShareChat, Moj వీడియో లింకులు మాత్రమే.",
    ),
    too_big: p(
      "Too big (8 MB max). Post a YouTube or Instagram link instead.",
      "చాలా పెద్దది (8 MB వరకే). YouTube లేదా Instagram లింక్ పెట్టండి.",
    ),
    type: p("This file type can't be posted.", "ఈ ఫైల్ రకం పెట్టలేరు."),
    too_fast: p(
      "Slow down a little — try again in a few minutes.",
      "కొంచెం ఆగండి — కొన్ని నిమిషాల తర్వాత ప్రయత్నించండి.",
    ),
    not_member: p("Join the group first.", "ముందు గ్రూప్‌లో చేరండి."),
    bad_display: p("Your name should be 2 to 30 letters.", "మీ పేరు 2 నుండి 30 అక్షరాలు ఉండాలి."),
    too_many_groups: p(
      "You can start 3 groups a day.",
      "రోజుకు 3 గ్రూపులు మాత్రమే ప్రారంభించవచ్చు.",
    ),
    frozen: p(
      "This chat is blocked. Unblock to write again.",
      "ఈ చాట్ బ్లాక్ చేయబడింది. మళ్లీ రాయడానికి అన్‌బ్లాక్ చేయండి.",
    ),
    not_found: p("That code or link does not work any more.", "ఆ కోడ్ లేదా లింక్ ఇక పనిచేయదు."),
    own_link: p(
      "That is your own invitation. Send it to a friend.",
      "అది మీ సొంత ఆహ్వానం. స్నేహితునికి పంపండి.",
    ),
    too_many_links: p(
      "You have 5 waiting invitations. Use or wait for them.",
      "5 ఆహ్వానాలు వేచి ఉన్నాయి.",
    ),
    not_allowed: p("Only the circle admin can do that.", "సర్కిల్ అడ్మిన్ మాత్రమే చేయగలరు."),
  })[code] ??
  p(
    "Could not send. Check the internet and try again.",
    "పంపలేకపోయాం. ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.",
  );
export const codeOf = (e: unknown) => {
  const m = String((e as Error)?.message ?? e);
  return (
    [
      "no_phone",
      "no_fee",
      "link_not_allowed",
      "too_big",
      "too_fast",
      "not_member",
      "bad_display",
      "too_many_groups",
      "type",
      "frozen",
      "not_found",
      "own_link",
      "too_many_links",
      "not_allowed",
    ].find((c) => m.includes(c)) ?? "other"
  );
};

export const grUi = {
  title: p("Groups", "గ్రూపులు"),
  safety: p(
    "Numbers stay hidden. Never pay money for a job. Report anything wrong.",
    "నంబర్లు దాచబడతాయి. ఉద్యోగానికి ఎప్పుడూ డబ్బు కట్టకండి. తప్పుగా ఉంటే రిపోర్ట్ చేయండి.",
  ),
  mine: p("My groups", "నా గ్రూపులు"),
  find: p("Join a group", "గ్రూప్‌లో చేరండి"),
  join: p("Join", "చేరండి"),
  open: p("Open", "తెరవండి"),
  yourName: p("Your name in groups (no phone number)", "గ్రూపుల్లో మీ పేరు (ఫోన్ నంబర్ కాదు)"),
  start: p("Start a group", "గ్రూప్ ప్రారంభించండి"),
  groupName: p("Group name", "గ్రూప్ పేరు"),
  about: p("What is it about?", "దేని గురించి?"),
  town: p("Town (optional)", "ఊరు (ఐచ్ఛికం)"),
  topic: p("Kind", "రకం"),
  create: p("Create group", "గ్రూప్ తయారు చేయండి"),
  message: p("Message", "సందేశం"),
  send: p("Send", "పంపండి"),
  photo: p("Photo", "ఫోటో"),
  clip: p("Short clip", "చిన్న వీడియో"),
  voice: p("Voice note", "వాయిస్ నోట్"),
  stop: p("Stop and send", "ఆపి పంపండి"),
  link: p(
    "Paste a YouTube or Instagram link in your message to share a video.",
    "వీడియో పంచుకోవడానికి YouTube లేదా Instagram లింక్‌ను మీ సందేశంలో పెట్టండి.",
  ),
  report: p("Report", "రిపోర్ట్"),
  reported: p("Reported. Thank you.", "రిపోర్ట్ చేశారు. ధన్యవాదాలు."),
  hide: p("Hide", "దాచండి"),
  unhide: p("Show again", "మళ్లీ చూపించండి"),
  remove: p("Remove my post", "నా పోస్ట్ తీసివేయండి"),
  hiddenNote: p("Hidden", "దాచబడింది"),
  gone: p(
    "Expired after 3 days (kept only on phones that opened it).",
    "3 రోజుల తర్వాత తీసివేయబడింది (తెరిచిన ఫోన్లలో మాత్రమే ఉంది).",
  ),
  onPhone: p("Saved on this phone", "ఈ ఫోన్‌లో ఉంది"),
  load: p("Tap to load", "లోడ్ చేయడానికి నొక్కండి"),
  leave: p("Leave group", "గ్రూప్ వదిలేయండి"),
  members: p("members", "సభ్యులు"),
  empty: p("No messages yet. Say hello!", "ఇంకా సందేశాలు లేవు. హలో చెప్పండి!"),
  watch: p("Watch on", "చూడండి:"),
  back: p("All groups", "అన్ని గ్రూపులు"),
  sending: p("Sending…", "పంపుతోంది…"),
  reply: p("Reply", "జవాబు"),
  pin: p("Pin", "పిన్"),
  unpin: p("Unpin", "పిన్ తీసివేయి"),
  pinned: p("Pinned", "పిన్ చేసినది"),
  pinnedMedia: p("Photo, clip or voice note", "ఫోటో, వీడియో లేదా వాయిస్ నోట్"),
  mute: p("Mute", "మ్యూట్"),
  unmute: p("Unmute", "అన్‌మ్యూట్"),
  block: p("Block", "బ్లాక్"),
  unblock: p("Unblock", "అన్‌బ్లాక్"),
  blockAsk: p(
    "Block this person? Their messages will be hidden from you and a 1:1 chat will stop.",
    "ఈ వ్యక్తిని బ్లాక్ చేయాలా? వారి సందేశాలు మీకు కనిపించవు.",
  ),
  blocked: p("Blocked.", "బ్లాక్ చేశారు."),
  dictate: p("Speak to type", "మాట్లాడి రాయండి"),
  invite: p("Invite", "ఆహ్వానం"),
  inviteText: p(
    "Join my private circle on Bharose AI:",
    "భరోసే AI లో నా ప్రైవేట్ సర్కిల్‌లో చేరండి:",
  ),
  copied: p("Link copied", "లింక్ కాపీ అయింది"),
  privateTag: p("Private", "ప్రైవేట్"),
  privateChat: p("Private chat", "ప్రైవేట్ చాట్"),
  newCode: p("Change invite link", "ఆహ్వాన లింక్ మార్చండి"),
  newCodeAsk: p("The old link will stop working. Change it?", "పాత లింక్ పనిచేయదు. మార్చాలా?"),
  newCodeDone: p(
    "New invite ready: tap Invite to share it.",
    "కొత్త ఆహ్వానం సిద్ధం: పంచుకోవడానికి ఆహ్వానం నొక్కండి.",
  ),
};
