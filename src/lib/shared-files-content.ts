type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const sharedUi = {
  title: p("Files shared to Rx Fingertip", "Rx Fingertip కు పంచుకున్న ఫైళ్లు"),
  intro: p(
    "These files came from your phone's Share menu. They stay on this phone for one hour and nothing is uploaded until you choose where they go and confirm.",
    "ఈ ఫైళ్లు మీ ఫోన్ షేర్ మెనూ నుండి వచ్చాయి. అవి ఈ ఫోన్‌లో ఒక గంట మాత్రమే ఉంటాయి. మీరు ఎక్కడికి వెళ్ళాలో ఎంచుకుని నిర్ధారించే వరకు ఏదీ అప్‌లోడ్ కాదు.",
  ),
  none: p(
    "No shared files here. Open a file in Google Drive, Photos or WhatsApp, tap Share and choose Rx Fingertip.",
    "ఇక్కడ పంచుకున్న ఫైళ్లు లేవు. Google Drive, Photos లేదా WhatsApp లో ఫైల్ తెరిచి, షేర్ నొక్కి, Rx Fingertip ఎంచుకోండి.",
  ),
  failed: p(
    "The file could not be received. Please try sharing it again, or use Upload inside the app.",
    "ఫైల్ అందుకోలేకపోయాం. మళ్లీ షేర్ చేయండి, లేదా యాప్ లోపల అప్‌లోడ్ వాడండి.",
  ),
  rejected: p(
    "Only photos, PDF, Word, Excel and CSV files up to 20 MB can be received.",
    "20 MB వరకు ఫోటోలు, PDF, Word, Excel, CSV ఫైళ్లు మాత్రమే అందుకోగలం.",
  ),
  chooseWhere: p("Where should these go?", "ఇవి ఎక్కడికి వెళ్ళాలి?"),
  noDestination: p(
    "Sharing into this kind of account is not available yet. Your files stay here for one hour.",
    "ఈ రకమైన ఖాతాకు పంచుకోవడం ఇంకా అందుబాటులో లేదు. మీ ఫైళ్లు ఇక్కడ ఒక గంట ఉంటాయి.",
  ),
  loading: p("Checking your shared files…", "మీ పంచుకున్న ఫైళ్లు చూస్తున్నాం…"),
  discard: p("Discard shared files", "పంచుకున్న ఫైళ్లు తొలగించండి"),
  bannerOne: p("1 shared file is ready.", "1 పంచుకున్న ఫైల్ సిద్ధంగా ఉంది."),
  bannerMany: p("{n} shared files are ready.", "{n} పంచుకున్న ఫైళ్లు సిద్ధంగా ఉన్నాయి."),
  bannerUse: p("Add shared files here", "పంచుకున్న ఫైళ్లు ఇక్కడ జోడించండి"),
  bannerLeft: p("{n} more stay for later.", "ఇంకా {n} తర్వాత కోసం ఉంటాయి."),
  confirmNote: p("You still review and confirm before anything is saved.", "ఏదైనా సేవ్ కావడానికి ముందు మీరు ఇంకా సరిచూసి నిర్ధారించాలి."),
};

/** One-hour limit and size limit hints for the pending list. */
export const sharedLimits = { hours: 1, megabytes: 20 };
