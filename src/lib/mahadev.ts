// Mahadev screen (owner order 9 Dec 2026: fix the Mahadev destination/content mismatch). Every line shown here is
// taken from the owner-approved lists already in sanatana-content.ts (no new facts); this file only selects the
// Shiva-related parts so the screen is Shiva-specific and testable.
import { FESTIVALS, TEMPLE_FACTS, type Section } from "@/lib/sanatana-content";
import type { View } from "@/lib/sanatana";

export type MahadevSub = "jyotirlinga" | "panchabhuta" | "festivals";

const festivalItems = FESTIVALS.flatMap((s) => s.items).filter((i) => /శివరాత్రి|కార్తీక/.test(i.te));

/** Three Shiva reading pages. */
export const MAHADEV_PAGES: Record<MahadevSub, { icon: string; te: string; section: Section }> = {
  jyotirlinga: {
    icon: "🔱",
    te: "ద్వాదశ జ్యోతిర్లింగాలు",
    section: TEMPLE_FACTS.find((s) => s.title.includes("జ్యోతిర్లింగ")) ?? { title: "", items: [] },
  },
  panchabhuta: {
    icon: "🌌",
    te: "పంచభూత లింగ స్థలాలు",
    // the approved row also lists Char Dham (not Shiva-specific), so keep only the first three panchabhuta rows
    section: {
      title: "పంచభూత స్థలాలు",
      items: (TEMPLE_FACTS.find((s) => s.title.includes("పంచభూత"))?.items ?? []).slice(0, 3),
    },
  },
  festivals: {
    icon: "🪔",
    te: "మహాశివరాత్రి · కార్తీక మాసం",
    section: { title: "శివ పండుగలు", intro: "తేదీలు ప్రతి సంవత్సరం మారుతాయి; మీ పంచాంగం లేదా ఆలయాన్ని చూడండి.", items: festivalItems },
  },
};

/** Rows that leave the Mahadev page for another screen, labelled "మీ ఆలయం" because they show the person's selected temple (dropdown when linked to several), not a Shiva filter. */
export const MAHADEV_LINKS: { icon: string; te: string; sub: string; view: View }[] = [
  { icon: "📿", te: "మాల దీక్షలు · ప్రత్యేక పూజలు", sub: "మీ ఆలయం — ప్రత్యేక కార్యక్రమాలు", view: "special" },
  { icon: "🛕", te: "ఆలయాలు", sub: "మీ ఆలయ పేజీ, ప్రసిద్ధ క్షేత్రాలు", view: "temples" },
  { icon: "📺", te: "ప్రత్యక్ష దర్శనం", sub: "మీ ఆలయం", view: "live" },
  { icon: "🗓", te: "నిత్య కార్యక్రమాలు", sub: "మీ ఆలయం", view: "daily" },
];

/** ?s=<page> in the address keeps the phone's Back button working inside Mahadev; anything unknown means the list. */
export function mahadevSubFrom(value: string | null | undefined): MahadevSub | null {
  return value && Object.prototype.hasOwnProperty.call(MAHADEV_PAGES, value) ? (value as MahadevSub) : null;
}
