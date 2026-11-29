// v32 (owner, 29 Nov 2026: "Can't you handle coming soon items with imaginary data?" → "build v32 sample").
// Shop menu items 3–6 answer in the chat with SAMPLE figures so the owner can see how each screen will work.
// Every sample reply starts with the SAMPLE line: a chemist must never mistake these for his shop's real numbers.
// Item 7 (GST) is real: the next GSTR-1 (11th) and GSTR-3B (20th) due dates from today's India date.
// Only totals and counts — never a product or medicine name (WhatsApp Commerce Policy, AGENTS.md hard rule).
import type { Lang } from "./bot.ts";

const t = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
export const SAMPLE_LINE = { te: "🧪 మాదిరి — మీ షాప్ అసలు లెక్కలు కావు", en: "🧪 Sample — not your shop's real figures" };
const FOOT = { te: "0 = మెనూ", en: "0 = menu" };

/** ₹ in Indian grouping: 310000 → ₹3,10,000 */
export function rupees(n: number): string {
  const s = String(Math.round(Math.abs(n)));
  const last3 = s.slice(-3), rest = s.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3 : last3;
  return (n < 0 ? "-₹" : "₹") + grouped;
}

/** India time parts (UTC+5:30). */
function ist(now: Date) {
  const d = new Date(now.getTime() + 330 * 60_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes() };
}
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_TE = ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రి", "మే", "జూన్", "జూలై", "ఆగ", "సెప్టెం", "అక్టో", "నవం", "డిసెం"];
const clock = (h: number, min: number) => `${((h + 11) % 12) + 1}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;

/** Today's sample grows through the shop day (9 AM–10 PM), so it looks like a live day. */
function dayShare(h: number, min: number): number {
  const mins = (h - 9) * 60 + min;
  return Math.max(0, Math.min(1, mins / (13 * 60)));
}

export function sampleProfit(lang: Lang, now = new Date()): string {
  const p = ist(now), share = dayShare(p.h, p.min);
  const salesToday = Math.round((14800 * share) / 10) * 10, buyToday = Math.round((10600 * share) / 10) * 10;
  const monthSales = 15200 * (p.day - 1) + salesToday, monthBuy = 10900 * (p.day - 1) + buyToday;
  return [t(lang, SAMPLE_LINE.te, SAMPLE_LINE.en),
    t(lang, `📊 లాభం & నష్టం · ${clock(p.h, p.min)} వరకు`, `📊 Profit & loss · as of ${clock(p.h, p.min)}`),
    t(lang, `ఈరోజు: అమ్మకాలు ${rupees(salesToday)} · కొనుగోళ్లు ${rupees(buyToday)} · లాభం ≈ ${rupees(salesToday - buyToday)}`,
      `Today: Sales ${rupees(salesToday)} · Purchases ${rupees(buyToday)} · Profit ≈ ${rupees(salesToday - buyToday)}`),
    t(lang, `నిన్న: అమ్మకాలు ${rupees(15200)} · లాభం ≈ ${rupees(4300)}`, `Yesterday: Sales ${rupees(15200)} · Profit ≈ ${rupees(4300)}`),
    t(lang, `ఈ నెల: అమ్మకాలు ${rupees(monthSales)} · లాభం ≈ ${rupees(monthSales - monthBuy)}`,
      `This month: Sales ${rupees(monthSales)} · Profit ≈ ${rupees(monthSales - monthBuy)}`),
    t(lang, FOOT.te, FOOT.en)].join("\n");
}

export function sampleClerk(lang: Lang): string {
  return [t(lang, SAMPLE_LINE.te, SAMPLE_LINE.en),
    t(lang, "🧾 క్లర్క్ ఎంట్రీలు (విభాగాల వారీగా)", "🧾 Clerk entries (by section)"),
    t(lang, "కొనుగోలు బిల్లులు: 12 సేవ్ · 3 మీ చెక్ కోసం", "Purchase bills: 12 saved · 3 waiting for you"),
    t(lang, "అమ్మకం బిల్లులు: 46 సేవ్ · 2 మీ చెక్ కోసం", "Sales bills: 46 saved · 2 waiting for you"),
    t(lang, "ఫోటో మళ్ళీ తీయాలి: 1", "Photo to take again: 1"),
    t(lang, "చెక్ చేయడానికి 1 పంపండి (పేజీ తెరుచుకుంటుంది). 0 = మెనూ", "Check them: send 1 (opens the page). 0 = menu")].join("\n");
}

export function sampleAdmin(lang: Lang): string {
  return [t(lang, SAMPLE_LINE.te, SAMPLE_LINE.en),
    t(lang, "🔐 అడ్మిన్ నియంత్రణ", "🔐 Control admin"),
    t(lang, "సిబ్బంది 1 – రమేష్ · ✅ ఆన్", "Worker 1 – Ramesh · ✅ on"),
    t(lang, "సిబ్బంది 2 – లత · ✅ ఆన్", "Worker 2 – Latha · ✅ on"),
    t(lang, "సిబ్బంది 3 – కిరణ్ · ⛔ ఆఫ్", "Worker 3 – Kiran · ⛔ off"),
    t(lang, "ఆన్/ఆఫ్ త్వరలో ఇక్కడే. 0 = మెనూ", "Turning staff on/off here comes next. 0 = menu")].join("\n");
}

export function sampleStaff(lang: Lang, now = new Date()): string {
  const p = ist(now), share = dayShare(p.h, p.min);
  const n = (x: number) => Math.round(x * share);
  return [t(lang, SAMPLE_LINE.te, SAMPLE_LINE.en),
    t(lang, `👥 సిబ్బంది పనులు · ఈరోజు ${clock(p.h, p.min)} వరకు`, `👥 Staff activity · today, as of ${clock(p.h, p.min)}`),
    t(lang, `రమేష్: ${n(28)} బిల్లులు`, `Ramesh: ${n(28)} bills`),
    t(lang, `లత: ${n(19)} బిల్లులు`, `Latha: ${n(19)} bills`),
    t(lang, "కిరణ్: ఈరోజు రాలేదు", "Kiran: not in today"),
    t(lang, FOOT.te, FOOT.en)].join("\n");
}

/** Next due date for a return filed on `dueDay` each month (India date). */
export function nextDue(dueDay: number, now = new Date()): { y: number; m: number; d: number; daysLeft: number } {
  const p = ist(now);
  let y = p.y, m = p.m;
  if (p.day > dueDay) { m += 1; if (m > 11) { m = 0; y += 1; } }
  const today = Date.UTC(p.y, p.m, p.day), due = Date.UTC(y, m, dueDay);
  return { y, m, d: dueDay, daysLeft: Math.round((due - today) / 86_400_000) };
}

export function gstUpdates(lang: Lang, now = new Date()): string {
  const r1 = nextDue(11, now), r3 = nextDue(20, now);
  const when = (x: { m: number; d: number; daysLeft: number }) => x.daysLeft === 0
    ? t(lang, `${x.d} ${MONTHS_TE[x.m]} — ఈరోజే!`, `${x.d} ${MONTHS_EN[x.m]} — today!`)
    : t(lang, `${x.d} ${MONTHS_TE[x.m]} (${x.daysLeft} రోజులు)`, `${x.d} ${MONTHS_EN[x.m]} (${x.daysLeft} days)`);
  return [t(lang, "🧾 GST తేదీలు", "🧾 GST dates"),
    `GSTR-1: ${when(r1)}`,
    `GSTR-3B: ${when(r3)}`,
    t(lang, "నెలవారీ రిటర్న్ వేసే వారికి. మీ CA చెప్పిన తేదీలు వేరైతే అవే పాటించండి. 0 = మెనూ",
      "For monthly filers. If your CA gave you different dates, follow those. 0 = menu")].join("\n");
}

/** Item number → reply (3–7). */
export function bizBotReply(n: number, lang: Lang, now = new Date()): string | null {
  switch (n) {
    case 3: return sampleProfit(lang, now);
    case 4: return sampleClerk(lang);
    case 5: return sampleAdmin(lang);
    case 6: return sampleStaff(lang, now);
    case 7: return gstUpdates(lang, now);
    default: return null;
  }
}
