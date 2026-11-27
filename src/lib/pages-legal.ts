// Privacy policy for the Fingertip Pages app (jobs pages; Play listing com.rxfingertip.pages). Keep it matching the
// Play Data safety form and what the mx_* database functions actually show (20261127050000_match_skeleton).
import { SUPPORT_EMAIL } from "@/lib/legal-content";

type L = { en: string; te: string };
const p = (en: string, te: string): L => ({ en, te });

export const PAGES_SUPPORT_EMAIL = SUPPORT_EMAIL;

export const pagesLegal = {
  title: p("Fingertip Pages — Privacy Policy", "ఫింగర్‌టిప్ పేజీలు — గోప్యతా విధానం"),
  updated: p("Plain-language policy, last updated 27 November 2026.", "సులభ భాషలో విధానం, చివరి నవీకరణ 27 నవంబర్ 2026."),
  sections: [
    {
      h: p("Who we are", "మేము ఎవరం"),
      body: [p(
        "Fingertip Pages lets a local admin run a jobs page: employers post jobs and job seekers apply. It is run by Sri Vasudeva Medical Agencies, Karimnagar, Telangana. Contact: ",
        "ఫింగర్‌టిప్ పేజీలు ఒక స్థానిక అడ్మిన్ ఉద్యోగాల పేజీ నడపడానికి సహాయపడుతుంది: యజమానులు ఉద్యోగాలు పోస్ట్ చేస్తారు, ఉద్యోగార్థులు దరఖాస్తు చేస్తారు. నిర్వహణ: శ్రీ వాసుదేవ మెడికల్ ఏజెన్సీస్, కరీంనగర్, తెలంగాణ. సంప్రదింపు: ",
      )],
      email: true,
    },
    {
      h: p("What we collect", "మేము ఏమి సేకరిస్తాము"),
      body: [
        p("Account: your email (to sign in).", "ఖాతా: మీ ఈమెయిల్ (లాగిన్ కోసం)."),
        p("Your page card: name, work or role, a short note about you, town and phone number. Job seekers may add a photo, experience, qualification, languages, a note in their own words and an experience certificate (photo or PDF). Employers may add a firm logo and a note about the firm. Each member gets a short code (for example HJO-4821).", "మీ పేజీ కార్డ్: పేరు, పని లేదా పాత్ర, మీ గురించి చిన్న వివరం, ఊరు, ఫోన్ నంబర్. ఉద్యోగార్థులు ఫోటో, అనుభవం, అర్హత, భాషలు, తమ మాటల్లో వివరం, అనుభవ సర్టిఫికెట్ (ఫోటో లేదా PDF) చేర్చవచ్చు. యజమానులు సంస్థ లోగో, సంస్థ వివరం చేర్చవచ్చు. ప్రతి సభ్యునికి చిన్న కోడ్ వస్తుంది (ఉదా HJO-4821)."),
        p("Jobs you post (title, role, pay, town, details) and the jobs you apply to.", "మీరు పోస్ట్ చేసే ఉద్యోగాలు (పేరు, పాత్ర, జీతం, ఊరు, వివరాలు), మీరు దరఖాస్తు చేసే ఉద్యోగాలు."),
        p("Basic technical data our hosting provider records, such as visits, device type and error reports.", "మా హోస్టింగ్ సేవ నమోదు చేసే ప్రాథమిక సాంకేతిక సమాచారం: సందర్శనలు, పరికరం రకం, లోపాల నివేదికలు."),
        p("Voice input is turned into text by your phone's browser; we do not record or keep your voice.", "మాట్లాడినది మీ ఫోన్ బ్రౌజర్ అక్షరాలుగా మారుస్తుంది; మీ గొంతును మేము రికార్డ్ చేయము, ఉంచము."),
      ],
    },
    {
      h: p("Who can see it", "ఎవరు చూడగలరు"),
      body: [
        p("Anyone with the page link sees open jobs: title, role, pay, town and the employer's name. No phone numbers.", "పేజీ లింక్ ఉన్న ఎవరైనా తెరిచిన ఉద్యోగాలు చూడగలరు: పేరు, పాత్ర, జీతం, ఊరు, యజమాని పేరు. ఫోన్ నంబర్లు కనిపించవు."),
        p("When a job seeker applies, that employer sees their card: photo, experience, qualification, languages and note. The page admin decides whether the phone number and certificate are shown at once or only later (phone: when the job seeker taps Share my number; certificate: after shortlist).", "ఉద్యోగార్థి దరఖాస్తు చేసినప్పుడు ఆ యజమాని వారి కార్డ్ చూస్తారు: ఫోటో, అనుభవం, అర్హత, భాషలు, వివరం. ఫోన్ నంబర్, సర్టిఫికెట్ వెంటనే చూపాలా తర్వాత చూపాలా అనేది పేజీ అడ్మిన్ నిర్ణయిస్తారు (ఫోన్: ఉద్యోగార్థి నా నంబర్ పంచుకోండి నొక్కినప్పుడు; సర్టిఫికెట్: ఎంపిక తర్వాత)."),
        p("An employer's phone number is shown to a job seeker only after the employer shortlists or hires them.", "యజమాని ఎంపిక చేసిన లేదా ఉద్యోగం ఇచ్చిన తర్వాతే యజమాని ఫోన్ ఉద్యోగార్థికి కనిపిస్తుంది."),
        p("Approved employers on a page can see job seekers' cards (photo, name, code, role, experience, note, town) without phone numbers. Photos and certificates are private files opened only through short-lived links.", "పేజీలో అనుమతించిన యజమానులు ఉద్యోగార్థుల కార్డులు (ఫోటో, పేరు, కోడ్, పాత్ర, అనుభవం, వివరం, ఊరు) ఫోన్ లేకుండా చూడగలరు. ఫోటోలు, సర్టిఫికెట్లు ప్రైవేట్ ఫైళ్ళు; తక్కువ సమయం పనిచేసే లింక్‌ల ద్వారా మాత్రమే తెరుచుకుంటాయి."),
        p("The page admin and their helpers see their page's members, including phone numbers, to approve or block them.", "పేజీ అడ్మిన్, వారి సహాయకులు అనుమతించడానికి లేదా ఆపడానికి తమ పేజీ సభ్యుల వివరాలు, ఫోన్ నంబర్లతో సహా, చూడగలరు."),
        p("Service providers that run the app for us: Supabase (database and sign-in, Singapore), Lovable and Cloudflare (hosting).", "యాప్ నడిపే సేవలు: Supabase (డేటాబేస్, సైన్-ఇన్, సింగపూర్), Lovable మరియు Cloudflare (హోస్టింగ్)."),
        p("We do not sell your data, show ads, or use it for advertising.", "మీ డేటాను అమ్మము, ప్రకటనలు చూపించము, ప్రకటనలకు వాడము."),
      ],
    },
    {
      h: p("Fees", "ఫీజులు"),
      body: [p(
        "A page admin may ask for a small fee, paid directly to the admin by UPI outside the app. The app takes no payment and keeps no card or bank details.",
        "పేజీ అడ్మిన్ చిన్న ఫీజు అడగవచ్చు; అది యాప్ బయట UPI ద్వారా నేరుగా అడ్మిన్‌కు చెల్లిస్తారు. యాప్ ఎలాంటి చెల్లింపు తీసుకోదు, కార్డ్ లేదా బ్యాంక్ వివరాలు ఉంచదు.",
      )],
    },
    {
      h: p("Security", "భద్రత"),
      body: [p(
        "All data travels over encrypted connections (HTTPS). Database rules decide who sees what, as described above.",
        "మొత్తం డేటా ఎన్‌క్రిప్ట్ అయిన కనెక్షన్ (HTTPS) ద్వారా వెళ్తుంది. పైన చెప్పినట్లు ఎవరు ఏమి చూడాలో డేటాబేస్ నియమాలు నిర్ణయిస్తాయి.",
      )],
    },
    {
      h: p("Your choices", "మీ ఎంపికలు"),
      body: [p(
        "You can change your card at any time, withdraw an application, close your posts, and ask us to delete your account.",
        "మీ కార్డ్ ఎప్పుడైనా మార్చవచ్చు, దరఖాస్తు వెనక్కి తీసుకోవచ్చు, మీ పోస్టులు మూసివేయవచ్చు, మీ ఖాతాను తొలగించమని అడగవచ్చు.",
      )],
    },
  ],
  deleteLink: p("How to delete your account", "మీ ఖాతాను ఎలా తొలగించాలి"),
};
