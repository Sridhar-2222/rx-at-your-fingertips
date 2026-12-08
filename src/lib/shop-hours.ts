// Shop open / closed status (owner, 8 Dec 2026: "approve shop status"). Pure rules; India time.
// Data: shop_hours via get_shop_hours / my_shops_hours / set_shop_hours / set_shop_now (20261208120000_shop_hours).

export type ShopHours = {
  business_id: string;
  open_24x7: boolean;
  opens: string | null; // "HH:MM" or "HH:MM:SS"
  closes: string | null;
  closed_days: number[]; // 0 = Sunday … 6 = Saturday
  now_state: "open" | "closed" | null;
  now_until: string | null;
};

type T = { en: string; te: string };
export type ShopStatus = { open: boolean; text: T } | null;

const IST = 330; // minutes ahead of UTC
const DAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_TE = ["ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం", "గురువారం", "శుక్రవారం", "శనివారం"];

/** India day of week and minute of day. */
export function indiaClock(now: Date): { day: number; min: number } {
  const t = new Date(now.getTime() + IST * 60_000);
  return { day: t.getUTCDay(), min: t.getUTCHours() * 60 + t.getUTCMinutes() };
}

export function toMin(hhmm: string | null): number | null {
  const m = hhmm?.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]), mm = Number(m[2]);
  return h < 24 && mm < 60 ? h * 60 + mm : null;
}

/** "10:00 pm" / "రాత్రి 10:00". */
export function timeText(min: number): T {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const hm = `${h12}:${String(m).padStart(2, "0")}`;
  const part = h >= 5 && h < 12 ? "ఉదయం" : h >= 12 && h < 16 ? "మధ్యాహ్నం" : h >= 16 && h < 19 ? "సాయంత్రం" : "రాత్రి";
  return { en: `${hm} ${h < 12 ? "am" : "pm"}`, te: `${part} ${hm}` };
}

/** Is the shop open at India minute `min` on India day `day`, by its regular hours? Handles overnight hours. */
function openByHours(h: ShopHours, day: number, min: number): boolean {
  if (h.open_24x7) return true;
  const o = toMin(h.opens), c = toMin(h.closes);
  if (o === null || c === null) return false;
  const closed = (d: number) => h.closed_days.includes(d);
  if (o < c) return !closed(day) && min >= o && min < c;
  // Overnight, e.g. 20:00–02:00: the early hours belong to yesterday's opening.
  return (!closed(day) && min >= o) || (!closed((day + 6) % 7) && min < c);
}

/** Next opening after now, as "today" / "tomorrow" / weekday + time. */
function nextOpen(h: ShopHours, day: number, min: number): T | null {
  const o = toMin(h.opens);
  if (o === null) return null;
  for (let i = 0; i < 8; i++) {
    const d = (day + i) % 7;
    if (h.closed_days.includes(d) || (i === 0 && min >= o)) continue;
    const t = timeText(o);
    if (i === 0) return t;
    if (i === 1) return { en: `tomorrow ${t.en}`, te: `రేపు ${t.te}` };
    return { en: `${DAY_EN[d]} ${t.en}`, te: `${DAY_TE[d]} ${t.te}` };
  }
  return null;
}

/** What a customer sees. null = the shop has not set its hours (show nothing). */
export function shopStatus(h: ShopHours | null | undefined, now: Date): ShopStatus {
  if (!h) return null;
  const { day, min } = indiaClock(now);
  const until = h.now_until ? new Date(h.now_until) : null;
  if (h.now_state && until && until > now) {
    const back = timeText(indiaClock(until).min);
    return h.now_state === "closed"
      ? { open: false, text: { en: `🔴 Closed now · back at ${back.en}`, te: `🔴 ఇప్పుడు మూసి ఉంది · ${back.te} కి తిరిగి` } }
      : { open: true, text: { en: `🟢 Open now · till ${back.en}`, te: `🟢 ఇప్పుడు తెరిచి ఉంది · ${back.te} వరకు` } };
  }
  if (h.open_24x7) return { open: true, text: { en: "🟢 Open 24 hours", te: "🟢 24 గంటలూ తెరిచి ఉంటుంది" } };
  const c = toMin(h.closes);
  if (toMin(h.opens) === null || c === null) return null;
  if (openByHours(h, day, min)) {
    const t = timeText(c);
    return { open: true, text: { en: `🟢 Open now · closes ${t.en}`, te: `🟢 ఇప్పుడు తెరిచి ఉంది · ${t.te} కి మూస్తారు` } };
  }
  const n = nextOpen(h, day, min);
  return {
    open: false,
    text: n
      ? { en: `🔴 Closed now · opens ${n.en}`, te: `🔴 ఇప్పుడు మూసి ఉంది · ${n.te} కి తెరుస్తారు` }
      : { en: "🔴 Closed now", te: "🔴 ఇప్పుడు మూసి ఉంది" },
  };
}

/** The function is not on the database yet (migration not applied): screens say so instead of failing. */
export function hoursNotSetUp(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "PGRST202" || err.code === "42883" || /could not find the function|does not exist/i.test(err.message ?? "");
}

export const DAY_SHORT: T[] = [
  { en: "Sun", te: "ఆది" }, { en: "Mon", te: "సోమ" }, { en: "Tue", te: "మంగళ" }, { en: "Wed", te: "బుధ" },
  { en: "Thu", te: "గురు" }, { en: "Fri", te: "శుక్ర" }, { en: "Sat", te: "శని" },
];

/** Quick choices for the chemist (minutes). */
export const QUICK_MINUTES = [30, 60, 120, 240] as const;
export const QUICK_TIMES = ["07:00", "08:00", "09:00", "10:00"] as const;
export const QUICK_CLOSE = ["21:00", "22:00", "22:30", "23:00"] as const;

export const shUi = {
  title: { en: "🕘 Shop hours", te: "🕘 షాప్ సమయాలు" },
  customerSees: { en: "Customers see:", te: "కస్టమర్లకు కనిపించేది:" },
  opens: { en: "Opens", te: "తెరిచే సమయం" },
  closes: { en: "Closes", te: "మూసే సమయం" },
  closedOn: { en: "Closed on", te: "సెలవు రోజు" },
  allDay: { en: "Open 24 hours", te: "24 గంటలూ" },
  save: { en: "Save hours", te: "సమయాలు సేవ్" },
  saved: { en: "Saved", te: "సేవ్ అయింది" },
  closedNow: { en: "Closed now for", te: "ఇప్పుడు మూసి ఉంది —" },
  openNow: { en: "Open now (special)", te: "ఇప్పుడు తెరిచి ఉంది (ప్రత్యేకం)" },
  backToHours: { en: "Back to regular hours", te: "మామూలు సమయాలకు" },
  notSetUp: { en: "Shop hours are not switched on yet.", te: "షాప్ సమయాలు ఇంకా ప్రారంభించలేదు." },
  ownerSets: { en: "The owner sets regular hours. You can mark closed / open now.", te: "మామూలు సమయాలు ఓనర్ పెడతారు. మీరు ఇప్పుడు మూసి / తెరిచి అని పెట్టవచ్చు." },
  notYet: { en: "Not set yet — customers see nothing.", te: "ఇంకా పెట్టలేదు — కస్టమర్లకు ఏమీ కనిపించదు." },
  failed: { en: "Could not save. Try again.", te: "సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి." },
  minutes: (m: number): T => (m < 60 ? { en: `${m} min`, te: `${m} నిమి.` } : { en: `${m / 60} hr`, te: `${m / 60} గం.` }),
};
