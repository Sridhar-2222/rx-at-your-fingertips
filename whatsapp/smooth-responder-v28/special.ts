// v26: weekly special-category drug count for a chemist (owner, 28 Nov 2026).
// The message carries only a number: no drug names, quantities or invoices (Rule 00). Details stay in the app.
import { buildAlert, type Lang } from "./bot.ts";

export type SpecialDue = { phone: string; open_count: number; lang?: string | null };

/** The utility template body for one chemist, or null for a bad number / count. */
export function specialNoticeBody(row: SpecialDue) {
  const n = Math.floor(Number(row.open_count));
  if (!/^\d{6,15}$/.test(row.phone) || !Number.isFinite(n) || n < 1 || n > 9999) return null;
  const lang: Lang = row.lang === "en" ? "en" : "te";
  return buildAlert(row.phone, "app_notice", [`SD ${n}`], lang);
}
