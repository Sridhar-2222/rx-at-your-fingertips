// Shop hours on a full-screen WhatsApp page (owner, 10 Dec 2026: "start with the shop hours screen", "Closed now for
// all staff"). One page: what to do (regular hours / closed now / open now / back to regular), opens, closes, closed
// days, for how long. The bot only checks the shape of the answer; who may do what is decided by the database
// (wa_set_shop_hours = owner/admin, wa_set_shop_now = any member of the shop). Shop name + hours only: no medicine,
// patient or phone data (rule 00). Page off (no enabled temple_flows row) = a short typed pointer, never a dead end.
import type { Inbound, Lang, Out } from "./bot.ts";
import { field, screenOut, type FlowIdFn } from "./screens.ts";
import { DAY_SHORT, QUICK_CLOSE, QUICK_MINUTES, QUICK_TIMES, shUi } from "./shophours.ts";

export const TOKEN = "sh:hours";
export type HoursOps = {
  flowId?: FlowIdFn;
  /** wa_set_shop_hours: returns the shop name. Throws with the database's error word (not_allowed, many_shops …). */
  setHours(n: string, h: { open24: boolean; opens: string | null; closes: string | null; closedDays: number[] }): Promise<string>;
  /** wa_set_shop_now: state null clears. Returns the shop name. */
  setNow(n: string, state: "open" | "closed" | null, minutes: number | null): Promise<string>;
};
const T = (l: Lang, te: string, en: string) => (l === "te" ? te : en);
const WORDS = /^(shop hours|hours|my shop hours|షాప్ సమయాలు|షాపు సమయాలు|సమయాలు)$/iu;
export const isHoursWord = (t: string) => WORDS.test(t.normalize("NFC").replace(/[.!?।]+$/u, "").replace(/\s+/g, " ").trim());

export type Parsed =
  | { kind: "hours"; open24: false; opens: string; closes: string; closedDays: number[] }
  | { kind: "now"; state: "open" | "closed"; minutes: number }
  | { kind: "clear" }
  | { kind: "bad"; why: "do" | "times" | "days" | "minutes" };

/** The page's answer, checked like typed input. Fields that do not belong to the chosen action are ignored. */
export function parseForm(d: Record<string, string>): Parsed {
  const act = field(d, "do");
  if (act === "clear") return { kind: "clear" };
  if (act === "closed" || act === "open") {
    const minutes = Number(field(d, "minutes"));
    return (QUICK_MINUTES as readonly number[]).includes(minutes) ? { kind: "now", state: act, minutes } : { kind: "bad", why: "minutes" };
  }
  if (act !== "hours") return { kind: "bad", why: "do" };
  const opens = field(d, "opens"), closes = field(d, "closes");
  if (!(QUICK_TIMES as readonly string[]).includes(opens) || !(QUICK_CLOSE as readonly string[]).includes(closes)) return { kind: "bad", why: "times" };
  const raw = field(d, "days");
  const days = raw ? raw.split(",") : [];
  if (!days.every((x) => /^[0-6]$/.test(x))) return { kind: "bad", why: "days" };
  const closedDays = [...new Set(days.map(Number))].sort((a, b) => a - b);
  if (closedDays.length > 6) return { kind: "bad", why: "days" };
  return { kind: "hours", open24: false, opens, closes, closedDays };
}

const clock = (hhmm: string, l: Lang) => {
  const h = Number(hhmm.slice(0, 2)), m = hhmm.slice(3, 5);
  const t = `${h % 12 === 0 ? 12 : h % 12}${m === "00" ? "" : ":" + m}`;
  return T(l, `${h < 12 ? "ఉదయం" : "రాత్రి"} ${t}`, `${t} ${h < 12 ? "am" : "pm"}`);
};
const dayList = (days: number[], l: Lang) => days.map((d) => DAY_SHORT[d]![l === "te" ? "te" : "en"]).join(", ");

const NAME = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 60);
const errText = (l: Lang, e: unknown): string => {
  const m = String((e as { message?: string })?.message ?? e);
  if (/not_linked/.test(m)) return T(l, "ఈ నంబర్ ఇంకా లింక్ కాలేదు. LINK కోడ్ పంపండి.", "This number is not linked yet. Send your LINK code first.");
  if (/no_shop/.test(m)) return T(l, "ఈ నంబర్‌కి కెమిస్ట్ షాప్ లేదు.", "No chemist shop is linked to this number.");
  if (/many_shops/.test(m)) return T(l, "మీకు ఒకటికంటే ఎక్కువ షాపులు ఉన్నాయి. షాప్ పేజీలో సమయాలు పెట్టండి.", "You have more than one shop. Set the hours on the shop page.");
  if (/not_allowed/.test(m)) return T(l, "మామూలు సమయాలు ఓనర్ లేదా అడ్మిన్ మాత్రమే మార్చగలరు.", "Only the owner or an admin can change regular hours.");
  return shUi.failed[l === "te" ? "te" : "en"];
};

export async function handleShopHours(m: Inbound, l: Lang, ops: HoursOps): Promise<string | Out[] | undefined> {
  if (m.flow?.token === TOKEN) {
    const p = parseForm(m.flow.data);
    if (p.kind === "bad") {
      const why = { do: T(l, "ఏం చేయాలో ఎంచుకోండి.", "Choose what to do."), times: T(l, "తెరిచే, మూసే సమయాలు ఎంచుకోండి.", "Choose both the opening and closing time."),
        days: T(l, "సెలవు రోజులు సరిగా లేవు.", "The closed days are not right."), minutes: T(l, "ఎంతసేపో ఎంచుకోండి.", "Choose for how long.") }[p.why];
      return `${why} ${T(l, "మళ్ళీ SHOP HOURS పంపండి.", "Send SHOP HOURS to try again.")}`;
    }
    try {
      if (p.kind === "hours") {
        const shop = NAME(await ops.setHours(m.from, { open24: false, opens: p.opens, closes: p.closes, closedDays: p.closedDays }));
        return `✅ ${shop}: ${clock(p.opens, l)} – ${clock(p.closes, l)}${p.closedDays.length ? T(l, ` · సెలవు: ${dayList(p.closedDays, l)}`, ` · closed ${dayList(p.closedDays, l)}`) : ""}`;
      }
      if (p.kind === "now") {
        const shop = NAME(await ops.setNow(m.from, p.state, p.minutes));
        const mins = QUICK_MINUTES.includes(p.minutes as 30) ? p.minutes : 0;
        const how = shUi.minutes(mins)[l === "te" ? "te" : "en"];
        return p.state === "closed" ? `✅ ${shop}: ${T(l, `ఇప్పుడు మూసి ఉంది — ${how}`, `closed now for ${how}`)}` : `✅ ${shop}: ${T(l, `ఇప్పుడు తెరిచి ఉంది — ${how}`, `open now for ${how}`)}`;
      }
      const shop = NAME(await ops.setNow(m.from, null, null));
      return `✅ ${shop}: ${T(l, "మామూలు సమయాలకు తిరిగి వచ్చింది", "back to regular hours")}`;
    } catch (e) { return errText(l, e); }
  }
  if (!m.text || m.media || m.flow || !isHoursWord(m.text)) return undefined;
  const page = await screenOut(ops.flowId, "bharose_shop_hours", TOKEN, "SHOP_HOURS",
    T(l, "🕘 షాప్ సమయాలు ఒకే స్క్రీన్‌లో 👇", "🕘 Your shop hours on ONE screen 👇"), l, {
      title: shUi.title[l === "te" ? "te" : "en"], intro: T(l, "మీ షాప్‌లో చేరిన కస్టమర్లకు ఇది కనిపిస్తుంది.", "Customers who joined your shop see this."),
      l_do: T(l, "ఏం చేయాలి?", "What do you want to do?"),
      dos: [{ id: "hours", title: T(l, "మామూలు సమయాలు", "Set regular hours") }, { id: "closed", title: T(l, "ఇప్పుడు మూసి ఉంది", "Closed now") },
        { id: "open", title: T(l, "ఇప్పుడు తెరిచి ఉంది", "Open now") }, { id: "clear", title: T(l, "మామూలు సమయాలకు", "Back to regular hours") }],
      l_opens: T(l, "తెరిచే సమయం (మామూలు సమయాలకు)", "Opens (regular hours)"), l_closes: T(l, "మూసే సమయం (మామూలు సమయాలకు)", "Closes (regular hours)"),
      times_open: QUICK_TIMES.map((t) => ({ id: t, title: clock(t, l) })), times_close: QUICK_CLOSE.map((t) => ({ id: t, title: clock(t, l) })),
      l_days: T(l, "సెలవు రోజులు (మామూలు సమయాలకు)", "Closed on (regular hours)"), days: DAY_SHORT.map((d, i) => ({ id: String(i), title: d[l === "te" ? "te" : "en"] })),
      l_for: T(l, "ఎంతసేపు (ఇప్పుడు మూసి/తెరిచి)", "For how long (closed / open now)"), fors: QUICK_MINUTES.map((x) => ({ id: String(x), title: shUi.minutes(x)[l === "te" ? "te" : "en"] })),
    });
  return page ? [page] : T(l, "షాప్ సమయాల స్క్రీన్ ఇంకా ప్రారంభం కాలేదు. షాప్ పేజీలో సమయాలు పెట్టండి.", "The shop hours screen is not switched on yet. Set the hours on the shop page.");
}
