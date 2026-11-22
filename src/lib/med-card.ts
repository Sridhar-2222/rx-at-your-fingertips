// Text and pure logic for the patient's "My medicines" card (show a doctor, print, or share as text).
type T = { en: string; te: string };

export const mcUi = {
  title: { en: "My medicines card", te: "నా మందుల కార్డు" },
  intro: {
    en: "Show this to your doctor or pharmacist. It lists the medicines you added under Refill reminders.",
    te: "దీన్ని మీ డాక్టర్ లేదా ఫార్మసిస్ట్‌కు చూపించండి. రీఫిల్ రిమైండర్లలో మీరు చేర్చిన మందులు ఇందులో ఉంటాయి.",
  },
  name: { en: "Name", te: "పేరు" },
  phone: { en: "Phone", te: "ఫోన్" },
  updated: { en: "As of", te: "తేదీ" },
  medicine: { en: "Medicine", te: "మందు" },
  dose: { en: "Dose", te: "మోతాదు" },
  every: { en: "Refill every", te: "రీఫిల్" },
  days: { en: "{n} days", te: "{n} రోజులు" },
  lastRefill: { en: "Last refill", te: "చివరి రీఫిల్" },
  none: {
    en: "No medicines yet. Add them under Refill reminders in My health space.",
    te: "ఇంకా మందులు లేవు. నా ఆరోగ్య స్థలంలో రీఫిల్ రిమైండర్లలో చేర్చండి.",
  },
  print: { en: "Print", te: "ప్రింట్" },
  share: { en: "Share as text", te: "టెక్స్ట్‌గా పంపండి" },
  copied: {
    en: "Copied. Paste it into SMS or any app.",
    te: "కాపీ అయింది. SMS లేదా ఏ యాప్‌లోనైనా పేస్ట్ చేయండి.",
  },
  back: { en: "Back", te: "వెనక్కి" },
  open: { en: "My medicines card", te: "నా మందుల కార్డు" },
  disclaimer: {
    en: "Made by the patient in Rx Fingertip. Not a prescription. Always follow your doctor's advice.",
    te: "Rx Fingertip లో రోగి తయారు చేసింది. ఇది ప్రిస్క్రిప్షన్ కాదు. ఎల్లప్పుడూ డాక్టర్ సలహా పాటించండి.",
  },
} satisfies Record<string, T>;

export type CardMed = {
  name: string;
  dose: string | null;
  every_days: number;
  last_refill: string;
};

/** Medicines sorted by name (case-insensitive), blank names dropped. */
export const sortMeds = (meds: CardMed[]) =>
  meds
    .filter((m) => m.name.trim())
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

/** "29 Oct 2026" from YYYY-MM-DD, independent of the phone's locale. */
export function cardDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return "";
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    Number(m[2]) - 1
  ];
  return mon ? `${Number(m[3])} ${mon} ${m[1]}` : "";
}

/** Plain-text version for WhatsApp/SMS, in the chosen language. Only what the patient chose to include. */
export function cardText(
  meds: CardMed[],
  who: { name: string; phone: string },
  today: string,
  t: (s: T) => string,
): string {
  const lines = [`${t(mcUi.title)} · ${t(mcUi.updated)} ${cardDate(today)}`];
  if (who.name.trim()) lines.push(`${t(mcUi.name)}: ${who.name.trim()}`);
  if (who.phone.trim()) lines.push(`${t(mcUi.phone)}: ${who.phone.trim()}`);
  lines.push("");
  const list = sortMeds(meds);
  if (list.length === 0) lines.push(t(mcUi.none));
  list.forEach((m, i) => {
    const dose = m.dose?.trim() ? ` — ${m.dose.trim()}` : "";
    lines.push(
      `${i + 1}. ${m.name.trim()}${dose} (${t(mcUi.every)} ${t(mcUi.days).replace("{n}", String(m.every_days))})`,
    );
  });
  lines.push("", t(mcUi.disclaimer));
  return lines.join("\n");
}
