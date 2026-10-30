// Text for the printable counter poster. The poster always shows BOTH languages, so any patient can read it.
type T = { en: string; te: string };

export const posterUi = {
  headline: { en: "Order your medicines before you come", te: "రాకముందే మీ మందులు ఆర్డర్ చేయండి" },
  step1: {
    en: "Scan this QR code with your phone camera",
    te: "మీ ఫోన్ కెమెరాతో ఈ QR కోడ్ స్కాన్ చేయండి",
  },
  step2: { en: 'Sign in and tap "Join shop"', te: 'సైన్ ఇన్ చేసి "షాప్‌లో చేరండి" నొక్కండి' },
  step3: {
    en: "Send your medicine list. We tell you when it is ready.",
    te: "మీ మందుల జాబితా పంపండి. సిద్ధమైనప్పుడు మేము చెబుతాం.",
  },
  orCode: { en: "Or type this shop code:", te: "లేదా ఈ షాప్ కోడ్ టైప్ చేయండి:" },
  free: {
    en: "Free for patients · Your data stays private",
    te: "రోగులకు ఉచితం · మీ వివరాలు గోప్యంగా ఉంటాయి",
  },
  print: { en: "Print poster", te: "పోస్టర్ ప్రింట్ చేయండి" },
  back: { en: "Back", te: "వెనక్కి" },
  printHint: {
    en: "Tip: choose A5 or A4 paper. The poster fits one page.",
    te: "సూచన: A5 లేదా A4 పేపర్ ఎంచుకోండి. పోస్టర్ ఒక పేజీలో వస్తుంది.",
  },
  notAllowed: {
    en: "Only the shop owner or admin can print the shop poster.",
    te: "షాప్ యజమాని లేదా అడ్మిన్ మాత్రమే పోస్టర్ ప్రింట్ చేయగలరు.",
  },
} satisfies Record<string, T>;

export const POSTER_STEPS = [posterUi.step1, posterUi.step2, posterUi.step3] as const;

/** Allow only a UUID as the shop id in the poster URL. */
export const isShopId = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
