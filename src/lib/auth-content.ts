const p = (en: string, te: string) => ({ en, te });

export const authUi = {
  otpTitle: p("Sign in", "లాగిన్"),
  // WhatsApp first (owner, 29 Nov 2026: every role starts with "Hi" on the bot; email stays as a hidden backup).
  waTitle: p("Sign in with WhatsApp", "WhatsApp తో లాగిన్"),
  waIntro: p("Send Hi to our WhatsApp. The reply has a link that opens your page, already signed in. No email, no password.", "మా WhatsApp కి Hi పంపండి. జవాబులో వచ్చే లింక్ నొక్కితే మీ పేజీ లాగిన్‌తో తెరుచుకుంటుంది. ఈమెయిల్, పాస్‌వర్డ్ అవసరం లేదు."),
  waButton: p("Send Hi on WhatsApp", "WhatsApp లో Hi పంపండి"),
  waOther: p("Other ways to sign in (email)", "ఇతర మార్గాలు (ఈమెయిల్)"),
  otpIntro: p("First time on this phone: type your email. We email you a sign-in link (or a 6-digit code). After that, set a password.", "ఈ ఫోన్‌లో మొదటిసారి: మీ ఈమెయిల్ టైప్ చేయండి. లాగిన్ లింక్ (లేదా 6 అంకెల కోడ్) ఈమెయిల్ చేస్తాం. తర్వాత పాస్‌వర్డ్ పెట్టండి."),
  otpName: p("Your name (first time only)", "మీ పేరు (మొదటిసారి మాత్రమే)"),
  otpSend: p("Send sign-in email", "లాగిన్ ఈమెయిల్ పంపండి"),
  newTitle: p("Create account", "ఖాతా తెరవండి"),
  newIntro: p("Free. Type your name and email. We email you a 6-digit code — no password needed now.", "ఉచితం. మీ పేరు, ఈమెయిల్ టైప్ చేయండి. 6 అంకెల కోడ్ ఈమెయిల్ చేస్తాం — ఇప్పుడు పాస్‌వర్డ్ అవసరం లేదు."),
  newName: p("Your name", "మీ పేరు"),
  newSend: p("Send code to create account", "ఖాతా కోసం కోడ్ పంపండి"),
  otpSent: p("Email sent to", "ఈమెయిల్ పంపాం:"),
  otpCheck: p("Type the 6-digit code from the newest email (check Spam too). Or press and hold the \"Sign in\" link in the email → Copy link → paste it in this browser's address bar.", "తాజా ఈమెయిల్‌లోని 6 అంకెల కోడ్ టైప్ చేయండి (Spam కూడా చూడండి). లేదా ఈమెయిల్‌లోని \"Sign in\" లింక్‌ను నొక్కి పట్టుకోండి → Copy link → ఈ బ్రౌజర్ అడ్రస్ బార్‌లో పేస్ట్ చేయండి."),
  otpCode: p("6-digit code", "6 అంకెల కోడ్"),
  otpVerify: p("Sign in", "లాగిన్"),
  otpWrong: p("That code is wrong or has expired. Check the latest email, or send a new code.", "కోడ్ తప్పు లేదా గడువు ముగిసింది. తాజా ఈమెయిల్ చూడండి, లేదా కొత్త కోడ్ పంపండి."),
  otpTooMany: p("Too many codes asked for just now. Wait a few minutes, then try again.", "ఇప్పుడే చాలా కోడ్‌లు అడిగారు. కొన్ని నిమిషాలు ఆగి మళ్ళీ ప్రయత్నించండి."),
  otpBadEmail: p("Check the email address.", "ఈమెయిల్ చిరునామా సరిచూడండి."),
  otpFailed: p("Could not sign in. Check the internet and try again.", "లాగిన్ కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి."),
  otpResend: p("Send a new code", "కొత్త కోడ్ పంపండి"),
  otpResendIn: p("New code possible in", "కొత్త కోడ్ ఇంకా"),
  otpOtherEmail: p("Use another email", "వేరే ఈమెయిల్ వాడండి"),
  otpSpam: p("Not in the inbox? Look in Spam or Promotions.", "ఇన్‌బాక్స్‌లో లేదా? Spam లేదా Promotions చూడండి."),
  otpShopNote: p("Shop staff: after your first sign-in, ask your shop owner to add your email under My pharmacy → Staff. Your shop's records stay the same.", "షాప్ సిబ్బంది: మొదటి లాగిన్ తర్వాత, మీ షాప్ యజమానిని My pharmacy → Staffలో మీ ఈమెయిల్ జోడించమని అడగండి. షాప్ రికార్డులు అలాగే ఉంటాయి."),
  privatePrompt: { en: "This page has private shop or personal data. Sign in to continue — everything else in the app is open without login.", te: "ఈ పేజీలో షాప్ లేదా వ్యక్తిగత ప్రైవేట్ సమాచారం ఉంది. కొనసాగడానికి సైన్ ఇన్ చేయండి — యాప్‌లో మిగతావన్నీ లాగిన్ లేకుండా తెరవచ్చు." },
  backHome: { en: "Back to home", te: "హోమ్‌కు తిరిగి" },
  signIn: p("Sign in", "లాగిన్"),
  signUp: p("Create account", "ఖాతా తెరవండి"),
  signOut: p("Sign out", "లాగ్ అవుట్"),
  myPharmacy: p("My pharmacy", "నా ఫార్మసీ"),
  email: p("Email", "ఈమెయిల్"),
  password: p("Password", "పాస్‌వర్డ్"),
  newPassword: p("New password (at least 8 characters)", "కొత్త పాస్‌వర్డ్ (కనీసం 8 అక్షరాలు)"),
  fullName: p("Your name", "మీ పేరు"),
  forgot: p("Forgot password?", "పాస్‌వర్డ్ మర్చిపోయారా?"),
  sendReset: p("Send reset link", "రీసెట్ లింక్ పంపండి"),
  resetSent: p("If this email has an account, a reset link has been sent.", "ఈ ఈమెయిల్‌కు ఖాతా ఉంటే, రీసెట్ లింక్ పంపబడింది."),
  checkEmail: p("Account created. Please open the link in your email to confirm, then sign in.", "ఖాతా తెరవబడింది. మీ ఈమెయిల్‌లోని లింక్ తెరిచి నిర్ధారించి, తర్వాత లాగిన్ అవ్వండి."),
  haveAccount: p("Already have an account? Sign in", "ఇప్పటికే ఖాతా ఉందా? లాగిన్ అవ్వండి"),
  noAccount: p("New here? Create account", "కొత్తవారా? ఖాతా తెరవండి"),
  backToSignIn: p("Back to sign in", "లాగిన్‌కు తిరిగి"),
  setPassword: p("Set new password", "కొత్త పాస్‌వర్డ్ పెట్టండి"),
  passwordSaved: p("Password changed. You are signed in.", "పాస్‌వర్డ్ మార్చబడింది. మీరు లాగిన్‌లో ఉన్నారు."),
  wait: p("Please wait…", "దయచేసి ఆగండి…"),
  pilotNote: p("Pilot sign-in uses email. Mobile OTP is coming soon.", "పైలట్‌లో ఈమెయిల్‌తో లాగిన్. మొబైల్ OTP త్వరలో."),
  pilotDeviceAccess: p("Continue on this device (pilot)", "ఈ పరికరంలో కొనసాగండి (పైలట్)"),
  emailLater: p("Email sign-in (for later)", "ఈమెయిల్‌తో లాగిన్ (తర్వాత కోసం)"),
  codeTitle: p("Enter your pilot code", "మీ పైలట్ కోడ్ నమోదు చేయండి"),
  codeLabel: p("Pilot code", "పైలట్ కోడ్"),
  codeEnter: p("Open", "తెరవండి"),
  codeNote: p("Your code opens your own shop or health space on this phone. Do not share it.", "మీ కోడ్ ఈ ఫోన్‌లో మీ షాప్ లేదా ఆరోగ్య స్థలాన్ని తెరుస్తుంది. ఇతరులకు చెప్పకండి."),
  codeWrong: p("Wrong code. Check and try again.", "కోడ్ తప్పు. సరిచూసి మళ్లీ ప్రయత్నించండి."),
  noCode: p("No code? Continue as a test user", "కోడ్ లేదా? పరీక్ష వినియోగదారుగా కొనసాగండి"),
  codeTooMany: p("Too many wrong tries. Wait 15 minutes and try again.", "చాలా సార్లు తప్పు. 15 నిమిషాలు ఆగి మళ్ళీ ప్రయత్నించండి."),
  codeButton: p("Code", "కోడ్"),
  opening: p("Opening…", "తెరుస్తోంది…"),
  whoTitle: p("Who are you?", "మీరు ఎవరు?"),
  whoNote: p("Tap one. This phone gets its own TEST space. No sign-in. Use test data only.", "ఒకటి నొక్కండి. ఈ ఫోన్‌కు దాని సొంత TEST స్థలం వస్తుంది. లాగిన్ లేదు. టెస్ట్ డేటా మాత్రమే వాడండి."),
  roleChemist: p("Chemist / Medical shop", "కెమిస్ట్ / మెడికల్ షాప్"),
  roleDistributor: p("Distributor", "డిస్ట్రిబ్యూటర్"),
  rolePatient: p("Patient", "రోగి"),
  roleHospital: p("Hospital", "ఆసుపత్రి"),
  roleDoctor: p("Doctor", "డాక్టర్"),
  openStart: p("Start", "ప్రారంభించండి"),
  shopTitle: p("Which shop?", "ఏ షాప్?"),
  shopNote: p("All phones that pick the same shop see the same stock records.", "ఒకే షాప్ ఎంచుకున్న అన్ని ఫోన్లలో ఒకే స్టాక్ రికార్డులు కనిపిస్తాయి."),
  shop33: p("Shop 33", "షాప్ 33"),
  shopMega: p("Mega Pharmacy", "మెగా ఫార్మసీ"),
  shopOther: p("Another shop (own test space on this phone)", "వేరే షాప్ (ఈ ఫోన్‌లో సొంత టెస్ట్ స్థలం)"),
  back: p("Back", "వెనక్కి"),
  pilotDeviceAccessNote: p("This creates a private signed-in identity for this browser on this device. Your shop data stays private to its members. This identity cannot be recovered on another device or after browser data is cleared. Use only on a trusted pilot phone.", "ఈ పరికరంలోని ఈ బ్రౌజర్‌కు మాత్రమే ప్రైవేట్ సైన్-ఇన్ గుర్తింపును సృష్టిస్తుంది. మీ షాప్ సమాచారం సభ్యులకు మాత్రమే కనిపిస్తుంది. మరో పరికరంలో లేదా బ్రౌజర్ డేటా తొలగించిన తర్వాత ఈ గుర్తింపును తిరిగి పొందలేరు. నమ్మకమైన పైలట్ ఫోన్‌లో మాత్రమే వాడండి."),
  pilotAccessUnavailable: p("Pilot access is not enabled on this environment. Use email sign-in or ask the pilot owner.", "ఈ వాతావరణంలో పైలట్ యాక్సెస్ ప్రారంభించలేదు. ఈమెయిల్‌తో లాగిన్ అవ్వండి లేదా పైలట్ యజమానిని అడగండి."),
  pilotAccessFailed: p("Could not start pilot access. Check your connection and try again.", "పైలట్ యాక్సెస్ ప్రారంభం కాలేదు. ఇంటర్నెట్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి."),
  continuePatient: p("Continue as pilot patient", "పైలట్ రోగిగా కొనసాగండి"),
  continuePatientNote: p("No name, phone or password needed.", "పేరు, ఫోన్, పాస్‌వర్డ్ అవసరం లేదు."),
  pilotDemoPatient: p("Continue as pilot patient (Pilot demo)", "పైలట్ రోగిగా కొనసాగండి (పైలట్ డెమో)"),
  offlineKeep: p("No internet right now. You are still signed in on this phone — nothing was lost.", "ఇప్పుడు ఇంటర్నెట్ లేదు. ఈ ఫోన్‌లో మీరు ఇంకా లాగిన్‌లోనే ఉన్నారు — ఏమీ పోలేదు."),
  tryAgain: p("Try again", "మళ్ళీ ప్రయత్నించండి"),
  signOutDeviceConfirm: p("This phone's test space will close. Opening again starts a new, empty space. Sign out?", "ఈ ఫోన్ టెస్ట్ స్థలం మూసివేయబడుతుంది. మళ్ళీ తెరిస్తే కొత్త ఖాళీ స్థలం వస్తుంది. లాగ్ అవుట్ చేయాలా?"),
  waitingTitle: p("Waiting for Mega Pharmacy admin", "మెగా ఫార్మసీ అడ్మిన్ కోసం వేచి ఉంది"),
  waitingBody: p("To join an existing pharmacy (e.g. Mega Pharmacy), ask its owner or admin to add this email:", "ఉన్న ఫార్మసీలో (ఉదా. మెగా ఫార్మసీ) చేరడానికి, ఈ ఈమెయిల్ చేర్చమని దాని యజమాని లేదా అడ్మిన్‌ను అడగండి:"),
  yourRole: p("Your role", "మీ పాత్ర"),
  staffTitle: p("Staff", "సిబ్బంది"),
  addStaff: p("Add person (they must sign up first)", "వ్యక్తిని చేర్చండి (ముందు వారు ఖాతా తెరవాలి)"),
  add: p("Add", "చేర్చు"),
  remove: p("Remove", "తొలగించు"),
  makeAdmin: p("Make admin", "అడ్మిన్ చేయి"),
  makeStaff: p("Make staff", "సిబ్బంది చేయి"),
  confirmRemove: p("Remove this person from the pharmacy?", "ఈ వ్యక్తిని ఫార్మసీ నుండి తొలగించాలా?"),
  next: p("Next steps", "తదుపరి"),
  nextBody: p("Stock entry is open under Shop stock in the menu. Photos come in the next stage.", "స్టాక్ నమోదు మెనూలో షాప్ స్టాక్ కింద ఉంది. ఫోటోలు తదుపరి దశలో."),
  saveProfile: p("Save", "సేవ్"),
  saved: p("Saved", "సేవ్ అయింది"),
  phone: p("Phone", "ఫోన్"),
  profile: p("My details", "నా వివరాలు"),
};

export const ACCOUNT_TYPES = ["chemist", "distributor", "hospital", "doctor", "patient"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];
/** Business kind created for each account type; patients get no business (personal space only). */
export const workspaceKind: Record<AccountType, "chemist" | "distributor" | "hospital" | "clinic" | null> = {
  chemist: "chemist", distributor: "distributor", hospital: "hospital", doctor: "clinic", patient: null,
};
export const accountTypeLabel: Record<AccountType, L> = {
  chemist: p("Chemist / Pharmacy", "కెమిస్ట్ / ఫార్మసీ"),
  distributor: p("Distributor / Stockist", "డిస్ట్రిబ్యూటర్ / స్టాకిస్ట్"),
  hospital: p("Hospital", "ఆసుపత్రి"),
  doctor: p("Doctor", "డాక్టర్"),
  patient: p("Patient", "పేషెంట్"),
};
export const welcomeUi = {
  title: p("Welcome! Who are you?", "స్వాగతం! మీరు ఎవరు?"),
  pick: p("Choose one. You can open your own workspace now.", "ఒకటి ఎంచుకోండి. మీ స్వంత వర్క్‌స్పేస్ ఇప్పుడే తెరవవచ్చు."),
  bizName: p("Name of your shop / hospital / clinic", "మీ షాప్ / ఆసుపత్రి / క్లినిక్ పేరు"),
  create: p("Create my workspace", "నా వర్క్‌స్పేస్ తెరవండి"),
  joinNote: p("Working at an existing pharmacy like Mega Pharmacy? Don't create one — ask its owner to add your email.", "మెగా ఫార్మసీ లాంటి ఉన్న ఫార్మసీలో పనిచేస్తున్నారా? కొత్తది తెరవకండి — మీ ఈమెయిల్ చేర్చమని యజమానిని అడగండి."),
  justStaff: p("I'm staff — skip, wait to be added", "నేను సిబ్బంది — దాటవేయి, చేర్చే వరకు ఆగుతాను"),
  patientSave: p("Continue as patient", "పేషెంట్‌గా కొనసాగండి"),
  skip: p("Skip for now — continue", "ఇప్పుడు దాటవేయి — కొనసాగండి"),
  skipNote: p("Details are optional. You will not be asked again on this phone.", "వివరాలు తప్పనిసరి కాదు. ఈ ఫోన్‌లో మళ్ళీ అడగము."),
  patientBody: p("Your personal space is private to you. Refill reminders and your prescription files are ready; medicine search is coming later.", "మీ వ్యక్తిగత స్థలం మీకే. రీఫిల్ గుర్తుచేతలు, మీ ప్రిస్క్రిప్షన్ ఫైళ్ళు సిద్ధం; మందుల శోధన తర్వాత వస్తుంది."),
  noWorkspace: p("You are not part of any workspace yet.", "మీరు ఇంకా ఏ వర్క్‌స్పేస్‌లో లేరు."),
  openOwn: p("Create your own workspace", "మీ స్వంత వర్క్‌స్పేస్ తెరవండి"),
  accountType: p("Account type", "ఖాతా రకం"),
};

export const roleLabel = {
  owner: p("Owner", "యజమాని"),
  admin: p("Admin", "అడ్మిన్"),
  staff: p("Staff", "సిబ్బంది"),
};

export const errorText = {
  not_allowed: p("You are not allowed to do this.", "మీకు ఈ అనుమతి లేదు."),
  user_not_found: p("No account with this email. Ask them to sign up first.", "ఈ ఈమెయిల్‌తో ఖాతా లేదు. ముందు ఖాతా తెరవమని చెప్పండి."),
  already_member: p("This person is already in the pharmacy.", "ఈ వ్యక్తి ఇప్పటికే ఫార్మసీలో ఉన్నారు."),
  bad_role: p("Invalid role.", "తప్పు పాత్ర."),
  not_member: p("This person is not in the pharmacy.", "ఈ వ్యక్తి ఫార్మసీలో లేరు."),
  bad_kind: p("Choose a valid type.", "సరైన రకం ఎంచుకోండి."),
  bad_name: p("Name must be 2 to 120 letters.", "పేరు 2 నుండి 120 అక్షరాలు ఉండాలి."),
  name_taken: p("A business with this name already exists. You cannot join it here — ask its owner to add you.", "ఈ పేరుతో వ్యాపారం ఇప్పటికే ఉంది. ఇక్కడ చేరలేరు — దాని యజమానిని మిమ్మల్ని చేర్చమని అడగండి."),
  too_many: p("You already own 3 workspaces.", "మీకు ఇప్పటికే 3 వర్క్‌స్పేస్‌లు ఉన్నాయి."),
  generic: p("Something went wrong. Please try again.", "ఏదో తప్పు జరిగింది. మళ్లీ ప్రయత్నించండి."),
};

type L = { en: string; te: string };
export type ErrorKey = keyof typeof errorText;
export function errorKey(message: string | undefined): ErrorKey {
  if (!message) return "generic";
  return ((Object.keys(errorText) as ErrorKey[]).find((k) => message.includes(k)) ?? "generic");
}
export function roleText(role: string): L {
  return (roleLabel as Record<string, L>)[role] ?? roleLabel.staff;
}

/** Only private in-app pages may be a post-sign-in destination (no external or arbitrary URLs). */
export const PRIVATE_PATHS = [
  // Explicit app homes are also safe sign-in return destinations.
  "/chemist", "/distributor", "/patient", "/doctor", "/hospital",
  "/patient-register", "/commands", "/set-password","/pharmacy", "/shop-stock", "/orders", "/welcome", "/shortages", "/stock-import", "/my-health", "/learn", "/stock-moves", "/doctors", "/my-shops", "/patient-orders", "/directory-admin", "/my-medicines", "/rx-reading", "/stock-review", "/purchase-invoice", "/sales-bill", "/stock-records", "/expiry-register", "/expiry-credit", "/rx-desk", "/special-drugs", "/share-receive", "/business-analytics", "/announcements", "/stock-book", "/whatsapp-link", "/accounts", "/attendance", "/daily-summary", "/bulk-reminder", "/biz", "/photo-review", "/photo-pilot", "/shelf-check", "/owner", "/owner/pharmacies", "/owner/distribution", "/owner/customers", "/owner/bills", "/owner/vault", "/owner/hospitals", "/owner/doctors", "/owner/medicines", "/owner/whatsapp", "/owner/reports", "/owner/team", "/owner/settings", "/simple", "/photo-batch", "/photo-check",
  // Mega Pharmacy: separate customer website + owner dashboard
  "/mega", "/mega/home", "/mega/medicine-search", "/mega/prescription", "/mega/refills", "/mega/track-order", "/mega/my-medicines", "/mega/feedback", "/mega/owner", "/mega/owner/dashboard", "/mega/owner/customers", "/mega/owner/inquiries", "/mega/owner/prescriptions", "/mega/owner/orders", "/mega/owner/analytics", "/mega/owner/settings",
  "/biz/sales", "/biz/purchases", "/biz/salaries", "/biz/advances", "/biz/fixed", "/biz/maintenance", "/biz/variable", "/biz/misc", "/biz/attendance", "/biz/summary", "/biz/reminder", "/biz/monthly",
  // Reach benefit pages (src/lib/reach-home.ts); a test keeps this list in step with the area ids.
  "/reach/doctor-profile", "/reach/doctor-announce", "/reach/doctor-videos", "/reach/doctor-referrals",
  "/reach/doctor-patient-care", "/reach/doctor-documents",
  "/reach/hospital-profile", "/reach/hospital-announce", "/reach/hospital-accounts", "/reach/hospital-videos",
  "/reach/hospital-referrals", "/reach/hospital-patient-care", "/reach/hospital-departments",
  "/reach/distributor-orders", "/reach/distributor-chemists", "/reach/distributor-dues", "/reach/distributor-stock",
  "/reach/distributor-returns", "/reach/distributor-reports", "/reach/distributor-accounts", "/reach/distributor-learn",
  "/reach/chemist-sell", "/reach/chemist-buy", "/reach/chemist-stock", "/reach/chemist-order",
  "/reach/chemist-patients", "/reach/chemist-money", "/reach/chemist-reports", "/reach/chemist-staff",
  "/reach/chemist-documents", "/reach/chemist-learn", "/help",
  "/reach/patient-records", "/reach/patient-medicines", "/reach/patient-order", "/reach/patient-doctors",
  "/reach/patient-hospitals", "/reach/patient-emergency", "/reach/patient-health", "/reach/patient-news",
  "/my-records", "/gst-books", "/gst-invoice", "/gst-purchase", "/business-app", "/customer-app", "/hospital-desk", "/vault/saved", "/vault/shops", "/vault/save", "/vault/home", "/vault/documents", "/vault/groups", "/vault/ask", "/customer-app/save", "/auto-live", "/biz-exec", "/biz-exec/admin"] as const;
export type PrivatePath = (typeof PRIVATE_PATHS)[number];
/** Pilot access is available only when the public build switch explicitly opts in. */
export function pilotDeviceAccessEnabled(value: unknown): boolean { return value === "enabled"; }
export type PilotRole = "chemist" | "distributor" | "patient" | "hospital" | "doctor";
/** Which kind of TEST account a private page needs, so the phone can open it directly. null = ask (one tap). */
export function roleForPath(path: string | undefined): PilotRole | null {
  const p = (path ?? "").split("?")[0];
  if (["/shop-stock", "/purchase-invoice", "/sales-bill", "/stock-records", "/expiry-register", "/expiry-credit", "/stock-moves", "/shortages", "/stock-review", "/patient-orders", "/rx-reading", "/shop-poster", "/stock-book", "/accounts", "/attendance", "/daily-summary", "/bulk-reminder"].includes(p!) || p === "/biz" || p!.startsWith("/biz/")) return "chemist";
  if (p === "/stock-import") return "distributor";
  const reach = /^\/reach\/(doctor|hospital|distributor|chemist|patient)-/.exec(p ?? "");
  if (reach) return reach[1] as PilotRole;
  if (["/my-health", "/my-medicines", "/my-shops"].includes(p!)) return "patient";
  if (p === "/directory-admin") return "hospital";
  return null;
}
/** Pilot codes are digits only, at most eight; the existing server validates issued codes. */
export function normalizePilotCode(v: string): string { return v.replace(/\D/g, "").slice(0, 8); }
export function safeNext(v: unknown): PrivatePath | undefined {
  if (typeof v === "string" && /^\/shop(\/[A-Z0-9]{3,12})?$/.test(v)) return v as PrivatePath; // BharoSearch Shop pages (public pages that return after sign-in)
  if (typeof v === "string" && /^\/p(\/[A-Z0-9]{3,12})?$/.test(v)) return v as PrivatePath; // Fingertip Pages (Match pages, public, return after sign-in)
  if (v === "/learn-teach" || v === "/kids") return v as PrivatePath; // Learn & Teach (public page; asking/announcing return after sign-in)
  if (typeof v === "string" && /^\/biz-exec\/train\/[a-z0-9]{3,20}$/.test(v)) return v as PrivatePath; // 🟩 BX Training Centre for one business
  return typeof v === "string" && (PRIVATE_PATHS as readonly string[]).includes(v) ? (v as PrivatePath) : undefined;
}

/** OTP codes are 6 digits by default (Supabase allows up to 10): keep digits only. */
export function normalizeOtp(text: string): string { return text.replace(/\D/g, "").slice(0, 10); }
export const validOtp = (code: string) => /^\d{6,10}$/.test(code);
export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
/** Seconds before another code may be sent (Supabase refuses repeats within about a minute). */
export const OTP_RESEND_SECONDS = 60;
export type OtpProblem = "wrong" | "too_many" | "bad_email" | "failed";
/** Supabase auth error → what to tell the person. Only status and well-known codes are used. */
export function otpProblem(e: { status?: number; code?: string; message?: string } | null | undefined): OtpProblem {
  if (!e) return "failed";
  if (e.status === 429 || e.code === "over_email_send_rate_limit" || e.code === "over_request_rate_limit") return "too_many";
  if (e.code === "otp_expired" || e.code === "otp_disabled" || /expired|invalid/i.test(e.message ?? "") && e.status === 403) return "wrong";
  if (e.code === "email_address_invalid" || e.code === "validation_failed") return "bad_email";
  if (e.status === 403 || e.status === 401) return "wrong";
  return "failed";
}

