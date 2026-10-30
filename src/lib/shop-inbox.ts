// Pure logic + text for the chemist's "new work" bell: pre-orders waiting for the shop and newly shared prescriptions.
type T = { en: string; te: string };

export const siUi = {
  aria: {
    en: "{n} new for your shop: open patient pre-orders",
    te: "మీ షాప్‌కు {n} కొత్తవి: రోగుల ప్రీ-ఆర్డర్లు తెరవండి",
  },
  ariaNone: { en: "Patient pre-orders", te: "రోగుల ప్రీ-ఆర్డర్లు" },
  waiting: { en: "{n} pre-orders waiting", te: "{n} ప్రీ-ఆర్డర్లు వేచి ఉన్నాయి" },
  shared: { en: "{n} new shared prescriptions", te: "{n} కొత్తగా పంచుకున్న ప్రిస్క్రిప్షన్లు" },
} satisfies Record<string, T>;

/** Waiting = pre-orders still "requested"; unopened = live shares nobody at the shop has opened yet. */
export function inboxCounts(preorders: { status: string }[], shared: { view_count: number }[]) {
  const waiting = preorders.filter((p) => p.status === "requested").length;
  const unopened = shared.filter((s) => s.view_count === 0).length;
  return { waiting, unopened, total: waiting + unopened };
}

/** Badge text: exact up to 99, then "99+". */
export const badgeText = (n: number) => (n > 99 ? "99+" : String(n));
