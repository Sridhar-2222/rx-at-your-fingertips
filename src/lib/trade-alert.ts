// Chemist ⇄ distributor phone alerts: who is told, and the words (no medicines: lock screens are visible; Rule 00).
// The order's own status decides the direction, so a person who works in both shops never alerts the wrong side.
type T = { en: string; te: string };
const p = (en: string, te: string): T => ({ en, te });

export type TradeOrder = { chemist_id: string; distributor_id: string; status: string };
export type TradeMember = { user_id: string; business_id: string };
const ANSWERS: Record<string, { icon: string; body: T }> = {
  accepted: { icon: "✅", body: p("Your order is confirmed. Tap to see it.", "మీ ఆర్డర్ కన్ఫర్మ్ అయింది. చూడడానికి నొక్కండి.") },
  part_fulfilled: { icon: "🟡", body: p("Part of your order is confirmed. Tap to see it.", "మీ ఆర్డర్‌లో కొంత భాగం కన్ఫర్మ్ అయింది. చూడడానికి నొక్కండి.") },
  rejected: { icon: "❌", body: p("Your order is not available. Tap to see it.", "మీ ఆర్డర్ అందుబాటులో లేదు. చూడడానికి నొక్కండి.") },
};

/** New order → distributor's staff; answer → chemist's staff. Null when the caller may not send this alert. */
export function tradeAlertPlan(o: TradeOrder, members: readonly TradeMember[], callerId: string): { from: string; to: string[] } | null {
  const isNew = o.status === "submitted";
  if (!isNew && !Object.hasOwn(ANSWERS, o.status)) return null;
  const [from, toBiz] = isNew ? [o.chemist_id, o.distributor_id] : [o.distributor_id, o.chemist_id];
  if (!members.some((m) => m.user_id === callerId && m.business_id === from)) return null;
  return { from, to: members.filter((m) => m.business_id === toBiz).map((m) => m.user_id) };
}

export function tradeAlertText(status: string, who: string, lang: "en" | "te"): { title: string; body: string; url: string } {
  const a = ANSWERS[status];
  if (a) return { title: `${a.icon} ${who || p("Distributor", "డిస్ట్రిబ్యూటర్")[lang]}`, body: a.body[lang], url: "/orders?task=orders" };
  return {
    title: `📦 ${p("New order", "కొత్త ఆర్డర్")[lang]}${who ? ` · ${who}` : ""}`,
    body: p("A chemist sent an order. Tap to answer.", "ఆర్డర్ వచ్చింది. జవాబు ఇవ్వడానికి నొక్కండి.")[lang],
    url: "/orders",
  };
}

export const orderAlertUi = {
  on: p("🔔 Turn on order alerts", "🔔 ఆర్డర్ అలర్ట్‌లు ఆన్ చేయండి"),
  isOn: p("Order alerts are on ✅", "ఆర్డర్ అలర్ట్‌లు ఆన్ అయ్యాయి ✅"),
  otherAccount: p("Another account uses alerts on this phone. Turn them off there first.", "ఈ ఫోన్‌లో వేరే ఖాతాకు అలర్ట్‌లు ఆన్‌లో ఉన్నాయి. ముందు అక్కడ ఆపండి."),
  unsupported: p("Alerts don't work here. Open in Chrome.", "ఇక్కడ అలర్ట్‌లు రావు. Chromeలో తెరవండి."),
  blocked: p("Notifications are blocked. Allow them in the phone's Settings.", "నోటిఫికేషన్లు బ్లాక్ అయ్యాయి. ఫోన్ Settingsలో అనుమతించండి."),
  notReady: p("Alerts are not set up yet.", "అలర్ట్‌లు ఇంకా సెటప్ కాలేదు."),
  failed: p("Couldn't turn on. Try again.", "ఆన్ కాలేదు. మళ్ళీ ప్రయత్నించండి."),
};
