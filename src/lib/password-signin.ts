// Password sign-in (owner, 8 Nov 2026: "easiest for me to repeatedly log in and giving access to others").
// Everyone signs in once with the email code or link, sets a password, then signs in with email + password.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const MIN_PASSWORD = 8;
export type PwProblem = "short" | "mismatch" | "wrong" | "unconfirmed" | "reauth" | "failed" | "same";

/** Checks before sending a new password. */
export function newPasswordProblem(a: string, b: string): PwProblem | null {
  if (a.length < MIN_PASSWORD) return "short";
  if (a !== b) return "mismatch";
  return null;
}
/** Server error → what to tell the person. */
export function pwProblem(e: { code?: string; message?: string } | null | undefined): PwProblem {
  const m = `${e?.code ?? ""} ${e?.message ?? ""}`.toLowerCase();
  if (m.includes("invalid_credentials") || m.includes("invalid login")) return "wrong";
  if (m.includes("email_not_confirmed") || m.includes("not confirmed")) return "unconfirmed";
  if (m.includes("reauth") || m.includes("nonce")) return "reauth";
  if (m.includes("same_password") || m.includes("different from the old")) return "same";
  if (m.includes("weak") || m.includes("at least")) return "short";
  return "failed";
}
export const PW_SET_KEY = "rxf-password-set";

/** Where to go right after an email sign-in: set a password first (once per phone), then the page asked for. */
export function afterEmailSignIn(
  dest: string,
  passwordSet: boolean,
): { to: string; next?: string } {
  return passwordSet ? { to: dest } : { to: "/set-password", next: dest };
}

export const pwUi = {
  tabCode: p("Email code", "ఈమెయిల్ కోడ్"),
  tabPassword: p("Password", "పాస్‌వర్డ్"),
  tabNew: p("🆕 Create account", "🆕 ఖాతా తెరవండి"),
  /** Shown under a failed password when the account may not exist or is not confirmed yet. */
  tryNew: p("🆕 New here? Create account with a code", "🆕 కొత్తవారా? కోడ్‌తో ఖాతా తెరవండి"),
  password: p("Password", "పాస్‌వర్డ్"),
  signIn: p("Sign in", "సైన్ ఇన్"),
  passwordIntro: p(
    "Already set a password? Sign in with your email and password. First time? Use Email code once, then set a password.",
    "ఇప్పటికే పాస్‌వర్డ్ పెట్టారా? ఈమెయిల్, పాస్‌వర్డ్‌తో సైన్ ఇన్ చేయండి. మొదటిసారా? ఒకసారి ఈమెయిల్ కోడ్ వాడి, తర్వాత పాస్‌వర్డ్ పెట్టండి.",
  ),
  show: p("Show", "చూపించు"),
  hide: p("Hide", "దాచు"),
  setTitle: p("Set my password", "నా పాస్‌వర్డ్ పెట్టండి"),
  setIntro: p(
    "Set a password once. Next time sign in with your email and this password — no waiting for email codes.",
    "ఒకసారి పాస్‌వర్డ్ పెట్టండి. తర్వాత ఈమెయిల్, ఈ పాస్‌వర్డ్‌తో సైన్ ఇన్ చేయండి — ఈమెయిల్ కోడ్ కోసం వేచి ఉండక్కర్లేదు.",
  ),
  newPassword: p(
    "New password (at least 8 letters/numbers)",
    "కొత్త పాస్‌వర్డ్ (కనీసం 8 అక్షరాలు/అంకెలు)",
  ),
  again: p("Type it again", "మళ్ళీ టైప్ చేయండి"),
  save: p("Save password", "పాస్‌వర్డ్ సేవ్ చేయండి"),
  saved: p(
    "Password saved. Next time choose Password on the sign-in page.",
    "పాస్‌వర్డ్ సేవ్ అయింది. తదుపరి సైన్-ఇన్ పేజీలో పాస్‌వర్డ్ ఎంచుకోండి.",
  ),
  firstStep: p(
    "You are signed in. Set a password now, so next time you sign in with email + password and no email is needed.",
    "మీరు లాగిన్ అయ్యారు. ఇప్పుడే పాస్‌వర్డ్ పెట్టండి; తర్వాత ఈమెయిల్ + పాస్‌వర్డ్‌తో లాగిన్, ఈమెయిల్ అవసరం లేదు.",
  ),
  continue: p("Continue to the app →", "యాప్‌కి వెళ్ళండి →"),
  later: p("Later", "తర్వాత"),
  hint: p("🔑 Set a password for quick sign-in", "🔑 త్వరిత సైన్-ఇన్ కోసం పాస్‌వర్డ్ పెట్టండి"),
  keep: p(
    "Keep it private. Each staff member sets their own password.",
    "దీన్ని రహస్యంగా ఉంచండి. ప్రతి సిబ్బంది తమ స్వంత పాస్‌వర్డ్ పెట్టుకోవాలి.",
  ),
  problems: {
    short: p("Use at least 8 letters or numbers.", "కనీసం 8 అక్షరాలు లేదా అంకెలు వాడండి."),
    mismatch: p("The two passwords are different.", "రెండు పాస్‌వర్డ్‌లు వేరుగా ఉన్నాయి."),
    unconfirmed: p(
      "This email is not confirmed yet. Create the account with a code first.",
      "ఈ ఈమెయిల్ ఇంకా నిర్ధారించలేదు. ముందు కోడ్‌తో ఖాతా తెరవండి.",
    ),
    wrong: p(
      "Wrong email or password. No password yet? Use Email code once, then set one.",
      "ఈమెయిల్ లేదా పాస్‌వర్డ్ తప్పు. ఇంకా పాస్‌వర్డ్ లేదా? ఒకసారి ఈమెయిల్ కోడ్ వాడి, తర్వాత పెట్టండి.",
    ),
    reauth: p(
      "For safety, sign in again with Email code, then set the password.",
      "భద్రత కోసం ఈమెయిల్ కోడ్‌తో మళ్ళీ సైన్ ఇన్ చేసి, తర్వాత పాస్‌వర్డ్ పెట్టండి.",
    ),
    same: p("That is already your password.", "అది ఇప్పటికే మీ పాస్‌వర్డ్."),
    failed: p(
      "Could not do it. Check the internet and try again.",
      "కాలేదు. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.",
    ),
  } satisfies Record<PwProblem, T>,
};
