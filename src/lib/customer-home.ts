// Bharose Store, customer side (owner, 6 Dec 2026): the chemist's name on top, then one-symbol + one-word buttons.
// A button with no `to` is not built yet and is shown as "Soon", never linked. Medicine stays inside the app only
// (never WhatsApp). No descriptions on this screen.
export type T = { en: string; te: string };
export type CustomerButton = { id: string; icon: string; label: T; to?: string };

export const CUSTOMER_BUTTONS: CustomerButton[] = [
  { id: "files", icon: "📁", label: { en: "My files", te: "నా ఫైళ్లు" }, to: "/vault/documents" },
  { id: "chemist-call", icon: "📞", label: { en: "Call chemist", te: "చెమిస్ట్‌కి ఫోన్" } },
  { id: "vehicle", icon: "🛺", label: { en: "Vehicle", te: "వాహనం" }, to: "/passenger" },
  { id: "location", icon: "📍", label: { en: "Live location", te: "లైవ్ లొకేషన్" } },
  { id: "hospital", icon: "🏥", label: { en: "Hospital", te: "ఆసుపత్రి" } },
  { id: "food", icon: "🍲", label: { en: "Food", te: "భోజనం" } },
  { id: "helper", icon: "🧑‍🤝‍🧑", label: { en: "Helper", te: "సహాయకుడు" } },
  { id: "medicine", icon: "💊", label: { en: "Medicine", te: "మందు" } },
];

export const customerUi = {
  title: { en: "Bharose Customer", te: "భరోసే కస్టమర్" },
  myChemist: { en: "My chemist", te: "నా చెమిస్ట్" },
  link: { en: "Link my chemist", te: "చెమిస్ట్‌ని లింక్ చేయండి" },
  soon: { en: "Soon", te: "త్వరలో" },
};

// The linked chemist is the first shop vault that is active (the link a shop opens for the customer).
export function linkedChemist(vaults: { business_name: string; status: string }[] | undefined): string | null {
  return vaults?.find((v) => v.status === "active")?.business_name ?? null;
}

import { cleanCode, validClaimCode } from "./biz-vault-core";

// Which existing link page a typed chemist code opens: 8-char shop code → claim, 6+ chars → join, else nothing.
export function linkTarget(raw: string): { to: "/vault/claim/$code" | "/vault/join/$code"; code: string } | null {
  const code = cleanCode(raw);
  if (validClaimCode(code)) return { to: "/vault/claim/$code", code };
  if (code.length >= 6) return { to: "/vault/join/$code", code };
  return null;
}

export const linkUi = {
  title: { en: "Link my chemist", te: "చెమిస్ట్‌ని లింక్ చేయండి" },
  type: { en: "Type code", te: "కోడ్ టైప్ చేయండి" },
  go: { en: "Link", te: "లింక్" },
  bad: { en: "Check the code", te: "కోడ్ సరిచూడండి" },
};
