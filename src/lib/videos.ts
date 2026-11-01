export type T = { en: string; te: string };
export const VIDEO_CATEGORIES = ["chemist", "distributor", "doctor", "patient"] as const;
export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];
export const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export type VideoRow = {
  id: string; title_en: string; title_te: string; desc_en: string | null; desc_te: string | null;
  category: VideoCategory; file_path: string; mime_type: string; published: boolean; uploaded_by: string; created_at: string;
};

export const vUi = {
  title: { en: "Learning videos", te: "అవగాహన వీడియోలు" },
  intro: { en: "Short how-to clips inside the app. Clips are added by registered shops. Our own training content is still pending.", te: "యాప్‌లోనే చిన్న వీడియోలు. నమోదైన షాపులు జోడిస్తాయి. మా సొంత శిక్షణ కంటెంట్ ఇంకా రావాలి." },
  all: { en: "All", te: "అన్నీ" },
  chemist: { en: "Chemist", te: "కెమిస్ట్" }, distributor: { en: "Distributor", te: "డిస్ట్రిబ్యూటర్" },
  doctor: { en: "Doctor", te: "డాక్టర్" }, patient: { en: "Patient", te: "రోగి" },
  empty: { en: "No videos published yet in this category.", te: "ఈ విభాగంలో ఇంకా వీడియోలు లేవు." },
  loadFailed: { en: "Could not load videos. Check your internet and try again.", te: "వీడియోలు లోడ్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి." },
  playFailed: { en: "This video could not play.", te: "ఈ వీడియో ప్లే కాలేదు." },
  mute: { en: "Mute", te: "శబ్దం ఆపు" }, unmute: { en: "Sound on", te: "శబ్దం ఆన్" },
  lowData: { en: "Save mobile data", te: "మొబైల్ డేటా ఆదా" },
  lowDataNote: { en: "Published videos load only when you tap Load video.", te: "వీడియో లోడ్ చేయండి నొక్కినప్పుడే ప్రచురించిన వీడియో లోడ్ అవుతుంది." },
  tapToPlay: { en: "Tap to play", te: "ప్లే చేయడానికి నొక్కండి" },
  loadVideo: { en: "Load video, then press Play", te: "వీడియో లోడ్ చేసి, ప్లే నొక్కండి" },
  play: { en: "Play", te: "ప్లే" }, pause: { en: "Pause", te: "ఆపు" }, fullscreen: { en: "Full screen", te: "పూర్తి స్క్రీన్" },
  seek: { en: "Position", te: "స్థానం" }, loading: { en: "Loading…", te: "లోడ్ అవుతోంది…" },
  manage: { en: "Add & manage my videos", te: "నా వీడియోలు జోడించు & నిర్వహించు" },
  manageNote: { en: "Only owners/admins of a registered shop can add videos. Upload only clips you made or have permission to share.", te: "నమోదైన షాప్ ఓనర్/అడ్మిన్ మాత్రమే జోడించగలరు. మీరు చేసిన లేదా అనుమతి ఉన్న వీడియోలే అప్‌లోడ్ చేయండి." },
  notAllowed: { en: "Your account is not an owner/admin of a shop, so it cannot add videos.", te: "మీ ఖాతా షాప్ ఓనర్/అడ్మిన్ కాదు, కాబట్టి వీడియోలు జోడించలేరు." },
  titleEn: { en: "Title (English)", te: "శీర్షిక (ఇంగ్లీష్)" }, titleTe: { en: "Title (Telugu)", te: "శీర్షిక (తెలుగు)" },
  descEn: { en: "Description (English)", te: "వివరణ (ఇంగ్లీష్)" }, descTe: { en: "Description (Telugu)", te: "వివరణ (తెలుగు)" },
  category: { en: "Category", te: "విభాగం" }, file: { en: "Video file (MP4/WebM, max 50 MB)", te: "వీడియో ఫైల్ (MP4/WebM, గరిష్ఠం 50 MB)" },
  rights: { en: "I made this clip or have permission to share it", te: "ఈ వీడియో నేను చేశాను లేదా పంచుకునే అనుమతి ఉంది" },
  upload: { en: "Upload (as draft)", te: "అప్‌లోడ్ (డ్రాఫ్ట్‌గా)" }, uploading: { en: "Uploading…", te: "అప్‌లోడ్ అవుతోంది…" },
  publish: { en: "Publish", te: "ప్రచురించు" }, unpublish: { en: "Unpublish", te: "ప్రచురణ ఆపు" }, del: { en: "Delete", te: "తొలగించు" },
  draft: { en: "Draft", te: "డ్రాఫ్ట్" }, live: { en: "Published", te: "ప్రచురించబడింది" },
  mine: { en: "My videos", te: "నా వీడియోలు" }, saved: { en: "Saved", te: "సేవ్ అయింది" },
  signIn: { en: "Sign in to add videos", te: "వీడియోలు జోడించడానికి సైన్ ఇన్ చేయండి" },
} satisfies Record<string, T>;

export type VideoErr = "bad_title" | "text_too_long" | "bad_category" | "bad_type" | "too_big" | "no_rights" | "no_file";
export const vErr: Record<VideoErr, T> = {
  bad_title: { en: "Enter both titles (English up to 120, Telugu up to 160 letters).", te: "రెండు శీర్షికలు ఇవ్వండి." },
  text_too_long: { en: "Description is too long.", te: "వివరణ చాలా పొడవుగా ఉంది." },
  bad_category: { en: "Choose a category.", te: "విభాగం ఎంచుకోండి." },
  bad_type: { en: "Only MP4 or WebM videos.", te: "MP4 లేదా WebM వీడియోలు మాత్రమే." },
  too_big: { en: "File is larger than 50 MB.", te: "ఫైల్ 50 MB కంటే పెద్దది." },
  no_rights: { en: "Please confirm you have the right to share this clip.", te: "పంచుకునే హక్కు ఉందని నిర్ధారించండి." },
  no_file: { en: "Choose a video file.", te: "వీడియో ఫైల్ ఎంచుకోండి." },
};

export type VideoDraft = { title_en: string; title_te: string; desc_en: string; desc_te: string; category: string; rights: boolean; file?: { type: string; size: number } | null };

export function validateVideo(d: VideoDraft): VideoErr | null {
  const en = d.title_en.trim(), te = d.title_te.trim();
  if (!en || !te || en.length > 120 || te.length > 160) return "bad_title";
  if (d.desc_en.length > 1000 || d.desc_te.length > 1500) return "text_too_long";
  if (!(VIDEO_CATEGORIES as readonly string[]).includes(d.category)) return "bad_category";
  if (!d.file) return "no_file";
  if (!(VIDEO_TYPES as readonly string[]).includes(d.file.type)) return "bad_type";
  if (d.file.size > MAX_VIDEO_BYTES) return "too_big";
  if (!d.rights) return "no_rights";
  return null;
}

export function filterVideos<V extends { category: string; published: boolean }>(rows: V[], cat: string): V[] {
  return rows.filter((r) => r.published && (cat === "" || r.category === cat));
}

export function videoPath(userId: string, id: string, mime: string): string {
  return `${userId}/${id}.${mime === "video/webm" ? "webm" : "mp4"}`;
}

export function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

