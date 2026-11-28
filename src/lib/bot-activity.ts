// Owner screen for the WhatsApp bot (owner, 28 Nov 2026: "a screen from where I can watch activity of the entire activity on
// the bot"). Data: bot_admin_activity() (platform owner only, read only; the bot never stores message text, so none is shown).
// Pure helpers here; screen in routes/_authenticated/bot-activity.tsx.
export type ActivityRow = { dir: "in" | "out"; who: string; kind: string; intent: string | null; status: string; at: string };
export type Activity = {
  at: string; in_24h: number; out_24h: number; people_24h: number; people_total: number; new_people_24h: number; errors_24h: number;
  out_by_status: Record<string, number>; by_intent: { intent: string; n: number }[];
  autos: { rides_24h: Record<string, number>; drivers_available: number; drivers_busy: number };
  shops: { requests_24h: number; new_requests: number };
  recent: ActivityRow[];
};

const p = (en: string, te: string) => ({ en, te });
export const botUi = {
  title: p("Bot activity", "బాట్ కార్యకలాపం"),
  refresh: p("Updates every 10 seconds · last 24 hours", "ప్రతి 10 సెకన్లకు తాజా · గత 24 గంటలు"),
  notOwner: p("Only the Fingertip owner can see this page.", "ఈ పేజీ Fingertip యజమానికి మాత్రమే."),
  inbound: p("Messages in", "వచ్చిన సందేశాలు"), outbound: p("Replies out", "పంపిన జవాబులు"), people: p("People today", "ఈ రోజు వ్యక్తులు"),
  allPeople: p("All people", "మొత్తం వ్యక్తులు"), newPeople: p("New today", "కొత్తవారు"), errors: p("Errors", "లోపాలు"),
  parts: p("What people asked for", "ఏమి అడిగారు"), delivery: p("Delivery of replies", "జవాబుల డెలివరీ"),
  autos: p("Autos", "ఆటోలు"), shops: p("Shops", "దుకాణాలు"), recent: p("Latest activity", "తాజా కార్యకలాపం"),
  none: p("Nothing yet", "ఇంకా ఏమీ లేదు"), note: p("The bot does not keep message text, so only who, what kind and result are shown.", "బాట్ సందేశ పాఠాన్ని దాచదు; ఎవరు, ఏ రకం, ఫలితం మాత్రమే చూపిస్తాం."),
  driversFree: p("Drivers free", "ఖాళీ డ్రైవర్లు"), driversBusy: p("Drivers on a ride", "రైడ్‌లో ఉన్న డ్రైవర్లు"),
  requests: p("Customer requests today", "ఈ రోజు కస్టమర్ అభ్యర్థనలు"), newReq: p("Waiting for the shop", "షాప్ కోసం ఎదురు చూస్తున్నవి"),
};

/** Plain words for a ride status in the 24-hour counts. */
export const RIDE_LABEL: Record<string, string> = {
  COMPLETED: "Completed", CONFIRMED: "On the way", SEARCHING: "Searching", AWAITING_LOCATION: "Waiting for place",
  NO_AUTO: "No auto", CANCELLED: "Cancelled",
};
/** "9059549808" style, last 10 digits: the owner can tell who it is, no country code noise. */
export const phoneShow = (n: string) => (n || "").replace(/^91(?=\d{10}$)/, "");
export function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  if (s < 86400) return `${Math.round(s / 3600)} h`;
  return `${Math.round(s / 86400)} d`;
}
/** One short line for a recent row: what happened, in plain words. */
export function rowText(r: ActivityRow): string {
  if (r.dir === "in") return `${r.intent ? r.intent : r.kind}${r.intent && r.kind !== "text" ? ` (${r.kind})` : ""}`;
  return `${r.kind}`;
}
export function rowTone(r: ActivityRow): "ok" | "wait" | "bad" {
  const s = r.status;
  if (s === "error" || s === "failed") return "bad";
  if (s === "waiting" || s === "dry_run" || s === "held") return "wait";
  return "ok";
}
export const statusWord = (s: string) => (s === "dry_run" ? "not sent (test mode)" : s === "held" ? "held (scam guard)" : s);
