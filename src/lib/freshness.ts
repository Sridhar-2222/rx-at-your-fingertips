// Stale-information rule (issue #560): an announcement or programme that has not been confirmed for a while, or whose
// date has passed, is labelled so devotees ask the temple. Nothing is hidden; the temple admin reconfirms by
// re-publishing. Pure rules, tests: freshness.test.ts.
export type Fresh = "fresh" | "check" | "past";
const DAY = 86_400_000;
export const STALE_AFTER_DAYS = 14;

export function freshness(p: { created_at: string; starts_at?: string | null; kind?: string }, now: Date): Fresh {
  if (p.starts_at) {
    const t = Date.parse(p.starts_at);
    if (!Number.isNaN(t) && now.getTime() - t > DAY) return "past";
  }
  const c = Date.parse(p.created_at);
  if (!Number.isNaN(c) && now.getTime() - c > STALE_AFTER_DAYS * DAY && !p.starts_at) return "check";
  return "fresh";
}

export const FRESH_TEXT: Record<Exclude<Fresh, "fresh">, { te: string; en: string }> = {
  past: { te: "ఈ తేదీ గడిచిపోయింది", en: "This date has passed" },
  check: { te: "పాత ప్రకటన. ఆలయాన్ని అడిగి నిర్ధారించుకోండి", en: "Old notice. Please confirm with the temple" },
};
