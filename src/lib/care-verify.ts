// Doctor/hospital profile verification by directory editors. The database marks a verification stale as soon as
// the owner changes a listed detail, and visitors can only read fresh ones, so the screen shows a badge exactly
// when a verification row comes back.
type T = { en: string; te: string };

export const cvNoteOk = (s: string) => s.trim().length >= 5 && s.trim().length <= 300;
export const cvDate = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const cvUi = {
  title: { en: "Doctor & hospital profiles", te: "డాక్టర్ & ఆసుపత్రి ప్రొఫైల్‌లు" },
  intro: {
    en: "Verify a profile only after you checked it yourself, for example by calling and seeing the registration. Write how you checked.",
    te: "మీరే తనిఖీ చేసిన తర్వాతే ప్రొఫైల్ ధృవీకరించండి, ఉదా. ఫోన్ చేసి రిజిస్ట్రేషన్ చూసి. ఎలా తనిఖీ చేశారో రాయండి.",
  },
  none: { en: "No published profiles yet.", te: "ఇంకా ప్రచురించిన ప్రొఫైల్‌లు లేవు." },
  verified: { en: "Verified", te: "ధృవీకరించబడింది" },
  recheck: {
    en: "Changed since verified — check again",
    te: "ధృవీకరణ తర్వాత మారింది — మళ్ళీ తనిఖీ చేయండి",
  },
  notVerified: { en: "Not verified", te: "ధృవీకరించలేదు" },
  howChecked: { en: "How did you check? (required)", te: "ఎలా తనిఖీ చేశారు? (తప్పనిసరి)" },
  verify: { en: "Mark verified", te: "ధృవీకరించినట్లు గుర్తించండి" },
  unverify: { en: "Remove verification", te: "ధృవీకరణ తీసివేయండి" },
  noteShort: {
    en: "Write at least 5 characters on how you checked.",
    te: "ఎలా తనిఖీ చేశారో కనీసం 5 అక్షరాలు రాయండి.",
  },
  failed: { en: "Not saved. Try again.", te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
} satisfies Record<string, T>;
