// Vault button in every app (owner, 8 Nov 2026: "insert vault ... make it forwardable to WhatsApp"; choice
// "Vault button in every app"). One page, /vault, gathers the safe-keeping pages that already exist; nothing new is
// stored. Businesses see GST invoices and Profit & GST books (shared Vault), everyone sees their own health records.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type VaultItem = {
  to: "/gst-invoice" | "/gst-purchase" | "/gst-books" | "/my-records" | "/vault/saved";
  label: T;
  note: T;
  business: boolean;
};

export const VAULT_ITEMS: VaultItem[] = [
  {
    to: "/gst-invoice",
    label: p("GST invoice", "GST ఇన్వాయిస్"),
    note: p("Make and keep GST bills.", "GST బిల్లులు తయారు చేసి భద్రపరచండి."),
    business: true,
  },
  {
    to: "/gst-purchase",
    label: p("Purchase bill", "కొనుగోలు బిల్లు"),
    note: p("Photo of a supplier's bill, read for you.", "సరఫరాదారు బిల్లు ఫోటో, మీ కోసం చదువుతుంది."),
    business: true,
  },
  {
    to: "/gst-books",
    label: p("Profit & GST books", "లాభం & GST పుస్తకాలు"),
    note: p(
      "Sales, purchases, profit and GST to pay.",
      "అమ్మకాలు, కొనుగోళ్లు, లాభం, చెల్లించాల్సిన GST.",
    ),
    business: true,
  },
  {
    to: "/my-records",
    label: p("My health records", "నా ఆరోగ్య రికార్డులు"),
    note: p(
      "Prescriptions and reports, private to you.",
      "ప్రిస్క్రిప్షన్లు, రిపోర్టులు — మీకు మాత్రమే.",
    ),
    business: false,
  },
  {
    to: "/vault/saved",
    label: p("Saved links & notes", "సేవ్ చేసిన లింకులు & నోట్స్"),
    note: p(
      "From WhatsApp, Instagram, YouTube or any app: Share → Rx Vault. Searchable.",
      "WhatsApp, Instagram, YouTube లేదా ఏ యాప్ నుండైనా: Share → Rx Vault. వెతకవచ్చు.",
    ),
    business: false,
  },
];

/** What the Vault shows: patients only their records; business apps all (their own records stay at the end). */
export const vaultItemsFor = (patientOnly: boolean): VaultItem[] =>
  patientOnly ? VAULT_ITEMS.filter((i) => !i.business) : VAULT_ITEMS;

export function vaultForwardText(
  lang: "en" | "te",
  origin = "https://rx-fingertip.lovable.app",
  patientOnly = false,
): string {
  const url = `${origin}/vault`;
  if (patientOnly)
    return lang === "te"
      ? `Rx వాల్ట్ — మీ ప్రిస్క్రిప్షన్లు, రిపోర్టులు భద్రంగా ఒకే చోట.\nతెరిచి లాగిన్ అవ్వండి:\n${url}`
      : `Rx Vault — your prescriptions and reports, kept safe in one place.\nOpen and sign in:\n${url}`;
  return lang === "te"
    ? `Rx వాల్ట్ — GST బిల్లులు, లాభం & GST పుస్తకాలు, ఆరోగ్య రికార్డులు ఒకే చోట భద్రంగా.\nతెరిచి లాగిన్ అవ్వండి:\n${url}`
    : `Rx Vault — GST bills, profit & GST books and health records, kept safe in one place.\nOpen and sign in:\n${url}`;
}

export const vaultUi = {
  button: p("Vault", "వాల్ట్"),
  title: p("Rx Vault", "Rx వాల్ట్"),
  intro: p(
    "Your safe place for bills, books and records. Only you and the people you allow can see them.",
    "బిల్లులు, పుస్తకాలు, రికార్డులకు మీ భద్రమైన చోటు. మీరు, మీరు అనుమతించినవారు మాత్రమే చూడగలరు.",
  ),
  forward: p("Forward Vault on WhatsApp", "వాల్ట్‌ను WhatsAppలో పంపండి"),
  signIn: p("Sign in needed to open", "తెరవడానికి లాగిన్ అవసరం"),
};
