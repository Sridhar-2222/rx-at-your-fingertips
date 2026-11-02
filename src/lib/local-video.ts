type Text = { en: string; te: string };

export const LOCAL_VIDEO_ACCEPT = "video/*,.mp4,.webm,.mov,.m4v";
export type LocalVideoError = "empty" | "type" | "unavailable";
export const localVideoUi = {
  title: { en: "Play a video from this phone", te: "ఈ ఫోన్‌లోని వీడియో ప్లే చేయండి" },
  privacy: { en: "Choose a video to watch here. The file stays on this phone; it is not uploaded or saved in Fingertip.", te: "ఇక్కడ చూడడానికి వీడియో ఎంచుకోండి. ఫైల్ ఈ ఫోన్‌లోనే ఉంటుంది; Fingertip‌కు అప్‌లోడ్ లేదా సేవ్ చేయబడదు." },
  choose: { en: "Choose video", te: "వీడియో ఎంచుకోండి" },
  replace: { en: "Choose another video", te: "మరో వీడియో ఎంచుకోండి" },
  remove: { en: "Close video", te: "వీడియో మూసివేయండి" },
  player: { en: "Video player", te: "వీడియో ప్లేయర్" },
  empty: { en: "Choose a video from this phone to show the player. Playback starts only when you press Play.", te: "ప్లేయర్ చూపడానికి ఈ ఫోన్‌లోని వీడియో ఎంచుకోండి. మీరు ప్లే నొక్కినప్పుడే వీడియో మొదలవుతుంది." },
  emptyFile: { en: "This video file is empty. Choose another file.", te: "ఈ వీడియో ఫైల్ ఖాళీగా ఉంది. మరో ఫైల్ ఎంచుకోండి." },
  badType: { en: "Choose a video file, such as MP4 or WebM.", te: "MP4 లేదా WebM వంటి వీడియో ఫైల్ ఎంచుకోండి." },
  unavailable: { en: "This phone could not play the selected video. Try an MP4 video supported by your browser.", te: "ఎంచుకున్న వీడియో ఈ ఫోన్‌లో ప్లే కాలేదు. మీ బ్రౌజర్‌కు మద్దతు ఉన్న MP4 వీడియో ప్రయత్నించండి." },
} satisfies Record<string, Text>;

/** A local object URL streams the chosen file; no upload size limit or server call is involved. */
export function validateLocalVideo(file: { name: string; type: string; size: number }): LocalVideoError | null {
  if (!Number.isFinite(file.size) || file.size <= 0) return "empty";
  const type = file.type.trim().toLowerCase();
  // Some Android file pickers omit MIME. Only recognize known video extensions in that case.
  if (type.startsWith("video/") || (!type && /\.(mp4|webm|mov|m4v)$/i.test(file.name))) return null;
  return "type";
}

/** Always use a current row from the filtered published list, not a stale selected object. */
export function selectPublishedVideo<V extends { id: string }>(rows: readonly V[], selectedId: string | null): V | null {
  return rows.find(row => row.id === selectedId) ?? rows[0] ?? null;
}

