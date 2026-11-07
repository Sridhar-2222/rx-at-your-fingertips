// Privacy policy and account-deletion text ({en, te}), plus the one public support address.
// Keep this accurate to what the app really does: the Play Store "Data safety" form must match it.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

/** Public support address shown on the privacy, deletion and contact pages. Change it here only. */
export const SUPPORT_EMAIL = "sridharrenukunta91@gmail.com";

/** mailto link that opens a prefilled account-deletion request. */
export function deletionMailto(accountEmail?: string | null): string {
  const subject = "Delete my Rx Fingertip account";
  const body = [
    "Please delete my Rx Fingertip account.",
    `Account email: ${accountEmail?.trim() || "(the email I signed up with)"}`,
    "",
    "దయచేసి నా Rx Fingertip ఖాతాను తొలగించండి.",
  ].join("\n");
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const legalUi = {
  privacyTitle: p("Privacy Policy", "గోప్యతా విధానం"),
  draftNote: p(
    "Plain-language policy, last updated 30 October 2026. It will be reviewed by a lawyer before a wide launch.",
    "సులభ భాషలో విధానం, చివరి నవీకరణ 30 అక్టోబర్ 2026. విస్తృత ప్రారంభానికి ముందు న్యాయ నిపుణులు సమీక్షిస్తారు.",
  ),
  whoTitle: p("Who we are", "మేము ఎవరం"),
  who: p(
    "Rx Fingertip is an app for chemists, distributors, patients, hospitals and doctors in Telangana and India. Contact: ",
    "Rx Fingertip అనేది తెలంగాణ మరియు భారతదేశంలోని కెమిస్టులు, డిస్ట్రిబ్యూటర్లు, రోగులు, ఆసుపత్రులు మరియు డాక్టర్ల కోసం యాప్. సంప్రదింపు: ",
  ),
  collectTitle: p("What we collect", "మేము ఏమి సేకరిస్తాము"),
  collect: [
    p("Vital Check is optional: with your consent we save step counts, experimental pulse/breathing estimates and manually entered thermometer readings with their source and time. Camera frames stay on your phone. Health Connect/HealthKit access needs native support and permission. Readings are private to your account. Workflow export and WhatsApp reminders each need separate opt-in; messages contain no health values. Stop collection, download daily reports or delete readings in Vital Check. Delete exported Google Sheets/n8n copies separately.",
    "ఆరోగ్య తనిఖీ ఐచ్ఛికం: మీ అంగీకారంతో అడుగులు, ప్రయోగాత్మక నాడి/శ్వాస అంచనాలు, చేతితో నమోదు చేసిన థర్మామీటర్ వివరాలను మూలం, సమయంతో భద్రపరుస్తాము. కెమెరా చిత్రాలు ఫోన్‌లోనే ఉంటాయి. Health Connect/HealthKit కోసం అనుకూల యాప్, అనుమతి అవసరం. వివరాలు మీ ఖాతాకే పరిమితం. బయటి ప్రవాహానికి, WhatsApp కు వేర్వేరు అంగీకారం అవసరం; సందేశాల్లో ఆరోగ్య సంఖ్యలు ఉండవు. ఆరోగ్య తనిఖీలో ఆపవచ్చు, నివేదిక పొందవచ్చు, వివరాలు తొలగించవచ్చు. Google Sheets/n8n కాపీలను విడిగా తొలగించాలి."),
    p(
      "Account: your email, password (stored encrypted by our sign-in provider), name, phone and account type.",
      "ఖాతా: మీ ఈమెయిల్, పాస్‌వర్డ్ (సైన్-ఇన్ సేవ ఎన్‌క్రిప్ట్ చేసి ఉంచుతుంది), పేరు, ఫోన్, ఖాతా రకం.",
    ),
    p(
      "Shop and business records: shop name, staff, stock entries and stock photos, orders, bills, payments, returns and the history of changes.",
      "షాప్ మరియు వ్యాపార రికార్డులు: షాప్ పేరు, సిబ్బంది, స్టాక్ నమోదులు మరియు ఫోటోలు, ఆర్డర్లు, బిల్లులు, చెల్లింపులు, రిటర్న్‌లు మరియు మార్పుల చరిత్ర.",
    ),
    p(
      "Health information you choose to add: your medicines and refill reminders, prescription and report files, and medicine pre-orders to a shop you joined.",
      "మీరు చేర్చే ఆరోగ్య సమాచారం: మీ మందులు, రీఫిల్ గుర్తుచేతలు, ప్రిస్క్రిప్షన్ మరియు రిపోర్ట్ ఫైళ్ళు, మీరు చేరిన షాప్‌కు ప్రీ-ఆర్డర్లు.",
    ),
    p(
      "Doctor and hospital profiles that their owners publish.",
      "డాక్టర్లు, ఆసుపత్రులు స్వయంగా ప్రచురించే ప్రొఫైల్స్.",
    ),
    p(
      "Basic technical data our hosting provider records, such as visits, device type and error reports.",
      "మా హోస్టింగ్ సేవ నమోదు చేసే ప్రాథమిక సాంకేతిక సమాచారం: సందర్శనలు, పరికరం రకం, లోపాల నివేదికలు.",
    ),
  ],
  useTitle: p("How we use it", "ఎలా ఉపయోగిస్తాము"),
  use: p(
    "Only to run the app for you: sign-in, your shop's stock and orders, bills between your shop and its linked partners, and your own health records. We do not sell your data, show ads, or use it for advertising.",
    "మీ కోసం యాప్ నడపడానికి మాత్రమే: సైన్-ఇన్, మీ షాప్ స్టాక్ మరియు ఆర్డర్లు, మీ షాప్ మరియు లింక్ అయిన భాగస్వాముల మధ్య బిల్లులు, మీ సొంత ఆరోగ్య రికార్డులు. మీ డేటాను అమ్మము, ప్రకటనలు చూపించము.",
  ),
  shareTitle: p("Who can see it", "ఎవరు చూడగలరు"),
  share: [
    p(
      "Your health records are private to you. A shop sees one only if you share it, for 1, 3 or 7 days, and you can stop sharing at any time.",
      "మీ ఆరోగ్య రికార్డులు మీకు మాత్రమే. మీరు 1, 3 లేదా 7 రోజులు షేర్ చేస్తేనే షాప్ చూడగలదు; ఎప్పుడైనా ఆపవచ్చు.",
    ),
    p(
      "If you join a shop, clinic, hospital or distributor with its code, it can keep your prescriptions, bills and reports privately for you. Only its staff and you can open them, and photos are read on the staff member's phone, not by an AI service. If you leave, your name is hidden from it and no new files are added.",
      "మీరు కోడ్‌తో షాప్, క్లినిక్, ఆసుపత్రి లేదా డిస్ట్రిబ్యూటర్‌లో చేరితే, అది మీ ప్రిస్క్రిప్షన్లు, బిల్లులు, రిపోర్టులు మీ కోసం ప్రైవేట్‌గా ఉంచగలదు. దాని సిబ్బంది, మీరు మాత్రమే తెరవగలరు; ఫోటోలు సిబ్బంది ఫోన్‌లోనే చదవబడతాయి, AI సేవకు కాదు. మీరు వైదొలగితే మీ పేరు దాచబడుతుంది, కొత్త ఫైళ్ళు చేర్చబడవు.",
    ),
    p(
      "Shop records are seen only by that shop's staff and, for orders and bills, by the linked partner shop.",
      "షాప్ రికార్డులు ఆ షాప్ సిబ్బందికి, ఆర్డర్లు మరియు బిల్లుల కోసం లింక్ అయిన భాగస్వామి షాప్‌కు మాత్రమే కనిపిస్తాయి.",
    ),
    p(
      "Service providers that run the app for us: Supabase (database and sign-in, Singapore), Lovable and Cloudflare (hosting), Google Fonts (text fonts).",
      "యాప్ నడిపే సేవలు: Supabase (డేటాబేస్, సైన్-ఇన్, సింగపూర్), Lovable మరియు Cloudflare (హోస్టింగ్), Google Fonts (అక్షరాలు).",
    ),
    p(
      "Optional label reading for shops: only if staff choose it, photos of medicine labels (and, for Gemma, supplier bills) are sent to OpenAI, Anthropic (Claude Haiku) or Google (Gemma) to suggest the printed details; during a reader comparison test, also to Google Cloud Vision. Prescriptions, sales bills and patient records are never sent. Staff may also share label photos from their own Meta AI app; the app itself sends nothing to Meta.",
      "షాపులకు ఐచ్ఛిక లేబుల్ చదవడం: సిబ్బంది ఎంచుకుంటేనే, మందుల లేబుల్ ఫోటోలు (Gemma కోసం సరఫరాదారు బిల్లులు కూడా) ముద్రించిన వివరాలు సూచించడానికి OpenAI, Anthropic (Claude Haiku) లేదా Google (Gemma)కు పంపబడతాయి; రీడర్ పోలిక పరీక్ష సమయంలో Google Cloud Visionకు కూడా. ప్రిస్క్రిప్షన్లు, అమ్మకాల బిల్లులు, రోగి రికార్డులు ఎప్పుడూ పంపబడవు. సిబ్బంది తమ స్వంత Meta AI యాప్ నుండి లేబుల్ ఫోటోలు పంచుకోవచ్చు; యాప్ స్వయంగా Metaకు ఏదీ పంపదు.",
    ),
  ],
  securityTitle: p("Security", "భద్రత"),
  security: p(
    "All data travels over encrypted connections (HTTPS). Database rules stop one shop or person from reading another's records. Files are private and opened only through short-lived links.",
    "మొత్తం డేటా ఎన్‌క్రిప్ట్ అయిన కనెక్షన్ (HTTPS) ద్వారా వెళ్తుంది. ఒక షాప్ లేదా వ్యక్తి మరొకరి రికార్డులు చదవకుండా డేటాబేస్ నియమాలు ఆపుతాయి. ఫైళ్ళు ప్రైవేట్, తక్కువ సమయం పనిచేసే లింక్‌ల ద్వారా మాత్రమే తెరుచుకుంటాయి.",
  ),
  rightsTitle: p("Your choices", "మీ ఎంపికలు"),
  rights: p(
    "You can edit your details on your home screen, delete your own medicines and files at any time, and ask us to delete your account.",
    "మీ వివరాలు హోమ్ స్క్రీన్‌లో మార్చవచ్చు, మీ మందులు మరియు ఫైళ్ళు ఎప్పుడైనా తొలగించవచ్చు, మీ ఖాతాను తొలగించమని మమ్మల్ని అడగవచ్చు.",
  ),
  deleteLink: p("How to delete your account", "మీ ఖాతాను ఎలా తొలగించాలి"),

  deleteTitle: p("Delete your Rx Fingertip account", "మీ Rx Fingertip ఖాతాను తొలగించండి"),
  deleteIntro: p(
    "You can ask us to delete your account and the data linked to it at any time.",
    "మీ ఖాతాను మరియు దానికి సంబంధించిన డేటాను ఎప్పుడైనా తొలగించమని మమ్మల్ని అడగవచ్చు.",
  ),
  deleteHowTitle: p("How to ask", "ఎలా అడగాలి"),
  deleteHow: p(
    "Tap the button below. It opens an email to us with your request filled in. Send it from the email you use to sign in, so we know the account is yours.",
    "కింది బటన్ నొక్కండి. మీ అభ్యర్థనతో మాకు ఈమెయిల్ తెరుచుకుంటుంది. మీరు సైన్ ఇన్ చేసే ఈమెయిల్ నుండి పంపండి, అప్పుడు ఖాతా మీదేనని తెలుస్తుంది.",
  ),
  deleteButton: p("Email my deletion request", "తొలగింపు అభ్యర్థన ఈమెయిల్ పంపండి"),
  deleteOr: p("Or write to: ", "లేదా ఈ చిరునామాకు రాయండి: "),
  deleteWhatTitle: p("What we delete", "మేము ఏమి తొలగిస్తాము"),
  deleteWhat: p(
    "Your sign-in, profile (name, phone), your medicines and refill reminders, your prescription and report files, your record shares and your shop memberships. We do this within 30 days and email you when it is done.",
    "మీ సైన్-ఇన్, ప్రొఫైల్ (పేరు, ఫోన్), మీ మందులు మరియు రీఫిల్ గుర్తుచేతలు, మీ ప్రిస్క్రిప్షన్ మరియు రిపోర్ట్ ఫైళ్ళు, మీ రికార్డ్ షేర్‌లు, మీ షాప్ సభ్యత్వాలు. 30 రోజుల్లో తొలగించి, పూర్తయినప్పుడు ఈమెయిల్ చేస్తాము.",
  ),
  deleteKeepTitle: p("What we keep", "మేము ఏమి ఉంచుతాము"),
  deleteKeep: p(
    "Business records that a shop or distributor must keep by law (bills, payments, stock history and their audit trail) stay with that business, without your health data. If you own a shop with other staff, ownership must be handed over first.",
    "చట్టం ప్రకారం షాప్ లేదా డిస్ట్రిబ్యూటర్ ఉంచుకోవలసిన వ్యాపార రికార్డులు (బిల్లులు, చెల్లింపులు, స్టాక్ చరిత్ర మరియు వాటి ఆడిట్) ఆ వ్యాపారంతోనే ఉంటాయి, మీ ఆరోగ్య డేటా లేకుండా. ఇతర సిబ్బంది ఉన్న షాప్‌కు మీరు యజమాని అయితే, ముందుగా యాజమాన్యం మార్చాలి.",
  ),
  deleteNow: p(
    "To remove health files right away, delete them yourself in My health space before you ask.",
    "ఆరోగ్య ఫైళ్ళు వెంటనే తీసివేయాలంటే, అడగడానికి ముందే నా ఆరోగ్య స్థలంలో మీరే తొలగించండి.",
  ),
  profileDelete: p("Delete my account", "నా ఖాతా తొలగించు"),
};

