// Patient Vault (owner, 25 Nov 2026; docs/PLAN-5-APPS.md step 5): Customer Vault screens + health tiles on one home.
// The health tiles stay as they are (ReachGrid "patient"); these are the Customer Vault doors shown with them.
// Health records stay in the patient's own vault (patient_records), never in a shop's vault.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export const PATIENT_VAULT_TITLE = p("Patient Bharose Store", "పేషెంట్ భరోసే స్టోర్");

export const VAULT_DOORS_FOR_PATIENT: { id: string; to: string; emoji: string; label: T }[] = [
  { id: "records", to: "/my-records", emoji: "🩺", label: p("My health papers", "నా ఆరోగ్య పత్రాలు") },
  { id: "documents", to: "/vault/documents", emoji: "📄", label: p("Other documents", "ఇతర పత్రాలు") },
  { id: "saved", to: "/vault/saved", emoji: "🔗", label: p("Saved links & notes", "సేవ్ చేసిన లింకులు") },
  { id: "shops", to: "/vault/shops", emoji: "🏪", label: p("From my shops", "నా షాపుల నుండి") },
];
