const p = (en: string, te: string) => ({ en, te });

export const authUi = {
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
  waitingTitle: p("Waiting for Mega Pharmacy admin", "మెగా ఫార్మసీ అడ్మిన్ కోసం వేచి ఉంది"),
  waitingBody: p("Your account is ready. Ask the Mega Pharmacy owner or admin to add your email:", "మీ ఖాతా సిద్ధం. మీ ఈమెయిల్‌ను చేర్చమని మెగా ఫార్మసీ యజమాని లేదా అడ్మిన్‌ను అడగండి:"),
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
