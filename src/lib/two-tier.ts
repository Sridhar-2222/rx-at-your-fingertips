// Chemist home, two tiers (owner, 6 Dec 2026): "Do now" (instant jobs) and "Patient service" (support jobs).
// Every button = one symbol + one short phrase saying what it does. No descriptions on these screens; the one
// explanation lives on the About page. A button with no `to` is not built yet and is shown as "soon", never linked.
export type T = { en: string; te: string };
export type TierButton = { id: string; icon: string; label: T; to?: string };

export const HOME_BUTTONS: TierButton[] = [
  { id: "now", icon: "⚡", label: { en: "Do now", te: "వెంటనే పని" }, to: "/rx-desk/now" },
  { id: "patients", icon: "🤝", label: { en: "Patient service", te: "పేషెంట్ సేవ" }, to: "/rx-desk/patient-service" },
];

export const NOW_BUTTONS: TierButton[] = [
  { id: "bought", icon: "📷", label: { en: "Photo: bought", te: "కొన్నది ఫోటో" }, to: "/purchase-invoice" },
  { id: "sold", icon: "📷", label: { en: "Photo: sold", te: "అమ్మింది ఫోటో" }, to: "/sales-bill" },
  { id: "missing", icon: "📒", label: { en: "Write: not available", te: "దొరకనిది రాయండి" }, to: "/shortages" },
];

export const PATIENT_BUTTONS: TierButton[] = [
  { id: "remind", icon: "🔔", label: { en: "Remind", te: "గుర్తుచేయండి" }, to: "/today" },
  { id: "offer", icon: "🏷️", label: { en: "Give offer", te: "ఆఫర్ ఇవ్వండి" } },
  { id: "add", icon: "➕", label: { en: "Add new", te: "కొత్తది చేర్చండి" } },
  { id: "about", icon: "ℹ️", label: { en: "What is this", te: "ఇదేమిటి" }, to: "/rx-desk/about" },
];

export const ui = {
  mic: { en: "Speak", te: "మాట్లాడండి" },
  soon: { en: "Soon", te: "త్వరలో" },
  oldScreens: { en: "Earlier screens", te: "పాత స్క్రీన్లు" },
};

/** The one explanation page. Short lines only; the chemist gives data only if he wants to. */
export const ABOUT: { title: T; lines: T[] } = {
  title: { en: "Patient service", te: "పేషెంట్ సేవ" },
  lines: [
    { en: "Do now: photo of a bill, and we read it. You check it.", te: "వెంటనే పని: బిల్లు ఫోటో తీస్తే మేము చదువుతాం. మీరు సరిచూడండి." },
    { en: "Patient service: reminders for your regular patients, from the details you choose to give.", te: "పేషెంట్ సేవ: మీరు ఇచ్చే వివరాలతో రెగ్యులర్ పేషెంట్లకు గుర్తుచేయడం." },
    { en: "Giving details is your choice. Give a little at a time, or none.", te: "వివరాలు ఇవ్వడం మీ ఇష్టం. కొంచెం కొంచెంగా ఇవ్వండి, లేదా ఇవ్వకండి." },
    { en: "Patient details stay with your shop. We do not share them.", te: "పేషెంట్ వివరాలు మీ షాప్‌లోనే ఉంటాయి. మేము ఎవరికీ ఇవ్వం." },
    { en: "No medicine names go to WhatsApp.", te: "మందుల పేర్లు WhatsApp కు వెళ్లవు." },
  ],
};
