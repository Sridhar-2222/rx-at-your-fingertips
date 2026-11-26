// v17 (owner, 26 Nov 2026: "proceed with book for later"): book an auto for a later time on WhatsApp.
// LATER / "రేపు ఆటో" / a voice note like "రేపు ఉదయం అమ్మకి ఆటో కావాలి" → when? → where to? → where from? → confirm.
// At that time the database timer (auto_later_tick) rings nearby autos; the person who booked gets the driver and PIN here.
// The draft lives in public.ride_schedules (one per number, 30 minutes). Rides only: nothing medicine-related.
// Pure logic: every database call goes through LaterOps.
import type { Inbound, Lang, Out } from "./bot.ts";
import { isCancel, matchPlace, PLACES, PLACE_KEYS } from "./autos.ts";

export type Draft = { id: string; for_whom: string | null; destination_name: string | null; pickup_place: string | null;
  pickup_lat: number | null; pickup_lng: number | null; at: string | null };
/** What a voice note already said (Gemini): when = "YYYY-MM-DDTHH:MM" India time; to / from = place names. */
export type LaterHint = { when?: string; to?: string; from?: string; for?: string };
export type LaterOps = {
  draft(n: string): Promise<Draft | null>;
  /** Fill the draft (starts one if needed). Throws "bad_time" when the time is not 5 minutes to 7 days ahead. */
  set(n: string, patch: Record<string, unknown>): Promise<Draft>;
  /** Draft → booked. Throws "incomplete", "bad_time" or "too_many". */
  confirm(n: string): Promise<Draft>;
  /** Cancel the draft and every upcoming booking. */
  cancel(n: string): Promise<number>;
  /** Stop only the booking being filled in (bookings already made stay). */
  drop(n: string): Promise<number>;
  list(n: string): Promise<Draft[]>;
  now(): number;
};

const T = (lang: Lang, te: string, en: string) => (lang === "te" ? te : en);
const say = (lang: Lang, te: string, en: string): Out[] => [{ text: T(lang, te, en) }];
const IST = 330 * 60_000;

export const isLaterWord = (s: string) => /^(later|book later|schedule|LATER|ముందుగా|ముందుగా బుక్|తర్వాత ఆటో|రేపు ఆటో|రేపటికి ఆటో)$/i.test(s.trim());
export const isMyBookings = (s: string) => /^(my bookings|bookings|నా బుకింగ్స్|బుకింగ్స్)$/i.test(s.trim());
export const isCancelBooking = (s: string) => /^(cancel booking|cancel later|బుకింగ్ రద్దు|ముందు బుకింగ్ రద్దు)$/i.test(s.trim());
const isBack = (s: string) => /^(0|menu|hi|hello|namaste|నమస్తే|హాయ్)$/i.test(s.trim());

/** India-time ISO string ("2026-11-27T07:00:00+05:30") for a day offset and hour/minute. */
export function istAt(now: number, dayOffset: number, h: number, m: number): string {
  const d = new Date(now + IST);
  const base = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + dayOffset, h, m) - IST;
  return new Date(base).toISOString();
}
/** "రేపు ఉదయం 7", "7:30 pm", "tomorrow 9", "18:00", "27/11 7" → ISO time, or null. Today if still ahead, else tomorrow. */
export function parseWhen(text: string, now: number): string | null {
  const s = text.toLowerCase();
  const t = /(\d{1,2})(?:[:.](\d{2}))?/.exec(s.replace(/\d{1,2}\/\d{1,2}/, ""));
  if (!t) return null;
  let h = Number(t[1]); const m = Number(t[2] ?? 0);
  if (h > 23 || m > 59) return null;
  const pm = /pm|సాయంత్రం|రాత్రి|evening|night|మధ్యాహ్నం|afternoon/.test(s);
  const am = /am|ఉదయం|పొద్దున|morning/.test(s);
  if (pm && h < 12) h += 12;
  if (am && h === 12) h = 0;
  const dm = /(\d{1,2})\/(\d{1,2})/.exec(s);
  if (dm) {
    const d = new Date(now + IST);
    const target = Date.UTC(d.getUTCFullYear(), Number(dm[2]) - 1, Number(dm[1]));
    const today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const off = Math.round((target - today) / 86_400_000);
    return off >= 0 && off <= 7 ? istAt(now, off, h, m) : null;
  }
  if (/రేపు|tomorrow/.test(s)) return istAt(now, 1, h, m);
  const today = istAt(now, 0, h, m);
  return Date.parse(today) > now + 5 * 60_000 ? today : istAt(now, 1, h, m);
}
/** "YYYY-MM-DDTHH:MM" in India time (from a voice note) → ISO, or null. */
export function hintWhen(v: string | undefined): string | null {
  const x = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v ?? "");
  if (!x) return null;
  return new Date(Date.UTC(+x[1]!, +x[2]! - 1, +x[3]!, +x[4]!, +x[5]!) - IST).toISOString();
}
/** "రేపు ఉదయం 7:00" / "Tomorrow 7:00 am". */
export function whenText(lang: Lang, iso: string, now: number): string {
  const d = new Date(Date.parse(iso) + IST), n = new Date(now + IST);
  const day = Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate())) / 86_400_000);
  const h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, "0");
  const h12 = ((h + 11) % 12) + 1;
  const dayTe = day === 0 ? "ఈ రోజు" : day === 1 ? "రేపు" : `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  const dayEn = day === 0 ? "Today" : day === 1 ? "Tomorrow" : `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  const partTe = h < 12 ? "ఉదయం" : h < 16 ? "మధ్యాహ్నం" : h < 19 ? "సాయంత్రం" : "రాత్రి";
  return T(lang, `${dayTe} ${partTe} ${h12}:${m}`, `${dayEn} ${h12}:${m} ${h < 12 ? "am" : "pm"}`);
}
/** Quick choices: tomorrow 6, 7, 8, 9 am and 6 pm. */
export const SLOTS: [number, number][] = [[6, 0], [7, 0], [8, 0], [9, 0], [18, 0]];

const placeName = (lang: Lang, key: string | null) => { const p = key ? PLACES[key] : null; return p ? T(lang, p.te, p.en) : "—"; };
const placeList = () => PLACE_KEYS.map((k, i) => `${i + 1} – ${PLACES[k]!.te} · ${PLACES[k]!.en}`).join("\n");
const pickKey = (text: string) => (/^[1-9]$/.test(text) ? PLACE_KEYS[Number(text) - 1] ?? null : null) ?? matchPlace(text);
type Step = "when" | "to" | "from" | "confirm";
const stepOf = (d: Draft): Step => (!d.at ? "when" : !d.destination_name ? "to" : !d.pickup_place && d.pickup_lat == null ? "from" : "confirm");

function ask(lang: Lang, d: Draft, now: number, note = ""): Out[] {
  const head = note ? `${note}\n` : "";
  const forWhom = d.for_whom ? T(lang, ` (${d.for_whom} కోసం)`, ` (for ${d.for_whom})`) : "";
  switch (stepOf(d)) {
    case "when":
      return [{ text: head + T(lang,
        `🕒 ఆటో ఎప్పుడు కావాలి${forWhom}? సంఖ్య పంపండి లేదా సమయం టైప్ చేయండి (ఉదా: రేపు 7:30):\n${SLOTS.map(([h], i) => `${i + 1} – ${whenText("te", istAt(now, 1, h, 0), now)}`).join("\n")}\nఆపడానికి "రద్దు".`,
        `🕒 When do you need the auto${forWhom}? Reply a number or type a time (e.g. tomorrow 7:30):\n${SLOTS.map(([h], i) => `${i + 1} – ${whenText("en", istAt(now, 1, h, 0), now)}`).join("\n")}\nSend CANCEL to stop.`) }];
    case "to":
      return [{ text: head + T(lang, `🛺 ఎక్కడికి వెళ్ళాలి? సంఖ్య పంపండి:\n${placeList()}`, `🛺 Where to? Reply a number:\n${placeList()}`) }];
    case "from":
      return [{ askLocation: true, text: head + T(lang,
        `📍 ఆటో ఎక్కడికి రావాలి (ఎక్కడ నుంచి)? సంఖ్య పంపండి:\n${placeList()}\nలేదా "Send location" నొక్కండి.`,
        `📍 Where should the auto pick up? Reply a number:\n${placeList()}\nOr tap "Send location".`) }];
    case "confirm": {
      const from = d.pickup_place ? placeName(lang, d.pickup_place) : T(lang, "మీరు పంపిన లొకేషన్", "your shared location");
      return [{ text: head + T(lang,
        `✅ సరిచూడండి${forWhom}:\n🕒 ${whenText("te", d.at!, now)}\n📍 ${from} → ${placeName("te", d.destination_name)}\n1 – బుక్ చేయండి · 2 – రద్దు`,
        `✅ Please check${forWhom}:\n🕒 ${whenText("en", d.at!, now)}\n📍 ${from} → ${placeName("en", d.destination_name)}\n1 – Book it · 2 – Cancel`) }];
    }
  }
}

/** Replies, or undefined when this is not about booking for later (the rest of the bot answers). */
export async function handleLater(m: Inbound & { later?: LaterHint }, lang: Lang, ops: LaterOps): Promise<Out[] | undefined> {
  const n = m.from;
  const text = m.text.trim();
  const now = ops.now();

  if (isMyBookings(text)) {
    const list = await ops.list(n);
    if (!list.length) return say(lang, "మీకు ముందుగా బుక్ చేసిన ఆటోలు లేవు. బుక్ చేయడానికి LATER పంపండి.", "You have no booked autos. Send LATER to book one.");
    const rows = list.map((d, i) => `${i + 1}. 🕒 ${whenText(lang, d.at!, now)} · ${d.pickup_place ? placeName(lang, d.pickup_place) : "📍"} → ${placeName(lang, d.destination_name)}${d.for_whom ? ` · ${d.for_whom}` : ""}`);
    return say(lang, `📅 మీ బుకింగ్స్:\n${rows.join("\n")}\nఅన్నీ రద్దు చేయడానికి "బుకింగ్ రద్దు".`, `📅 Your bookings:\n${rows.join("\n")}\nTo cancel them all, send CANCEL BOOKING.`);
  }
  if (isCancelBooking(text)) {
    const k = await ops.cancel(n);
    return say(lang, k ? "❌ మీ ముందు బుకింగ్ రద్దు చేశాం." : "రద్దు చేయడానికి బుకింగ్ ఏదీ లేదు.", k ? "❌ Your booking is cancelled." : "You have no booking to cancel.");
  }

  const start = isLaterWord(text) || !!m.later;
  let d = await ops.draft(n);
  if (!d && !start) return undefined;

  if (start) {
    const h = m.later ?? {};
    const patch: Record<string, unknown> = {};
    const at = hintWhen(h.when); if (at) patch.at = at;
    const to = h.to ? matchPlace(h.to) : null; if (to) patch.destination = to;
    const from = h.from ? matchPlace(h.from) : null; if (from) patch.pickup_place = from;
    if (h.for) patch.for_whom = h.for;
    try { d = await ops.set(n, patch); } catch { delete patch.at; d = await ops.set(n, patch); }
    return ask(lang, d, now);
  }
  d = d!;

  if (isCancel(text)) { await ops.drop(n); return say(lang, "❌ ముందు బుకింగ్ ఆపాం.", "❌ Booking stopped."); }
  if (isBack(text)) { await ops.drop(n); return undefined; }

  const step = stepOf(d);
  if (m.kind === "location" && m.loc && step === "from") {
    return ask(lang, await ops.set(n, { pickup_lat: m.loc.lat, pickup_lng: m.loc.lng }), now);
  }
  if (step === "when") {
    const slot = /^[1-5]$/.test(text) ? SLOTS[Number(text) - 1]! : null;
    const at = slot ? istAt(now, 1, slot[0], slot[1]) : parseWhen(text, now);
    if (!at) return ask(lang, d, now);
    try { return ask(lang, await ops.set(n, { at }), now); } catch {
      return ask(lang, d, now, T(lang, "⚠️ సమయం ఇప్పటి నుంచి 5 నిమిషాల తర్వాత, 7 రోజుల లోపల ఉండాలి.", "⚠️ The time must be at least 5 minutes ahead and within 7 days."));
    }
  }
  if (step === "to" || step === "from") {
    const key = pickKey(text);
    if (!key) return ask(lang, d, now);
    return ask(lang, await ops.set(n, step === "to" ? { destination: key } : { pickup_place: key }), now);
  }
  // confirm
  if (text === "2") { await ops.drop(n); return say(lang, "❌ సరే, బుక్ చేయలేదు.", "❌ OK, not booked."); }
  if (text === "1" || /^(yes|ok|అవును|సరే)$/i.test(text)) {
    try { d = await ops.confirm(n); } catch (e) {
      const msg = String((e as Error).message);
      if (msg.includes("too_many")) return say(lang, "మీకు ఇప్పటికే 3 బుకింగ్స్ ఉన్నాయి. \"నా బుకింగ్స్\" పంపి చూడండి.", "You already have 3 bookings. Send MY BOOKINGS to see them.");
      if (msg.includes("bad_time")) { await ops.drop(n); return say(lang, "⚠️ ఆ సమయం దాటిపోయింది. మళ్ళీ LATER పంపి కొత్త సమయం ఎంచుకోండి.", "⚠️ That time has passed. Send LATER again and pick a new time."); }
      throw e;
    }
    return say(lang,
      `✅ బుక్ అయింది: ${whenText("te", d.at!, now)}${d.for_whom ? ` (${d.for_whom} కోసం)` : ""}.\nఆ సమయానికి దగ్గరలోని ఆటోలకు చెబుతాం. డ్రైవర్ పేరు, ఫోన్, PIN ఇక్కడే వస్తాయి.\nచూడడానికి "నా బుకింగ్స్" · రద్దుకు "బుకింగ్ రద్దు".`,
      `✅ Booked for ${whenText("en", d.at!, now)}${d.for_whom ? ` (for ${d.for_whom})` : ""}.\nAt that time we alert nearby autos. The driver's name, phone and PIN come here.\nSend MY BOOKINGS to see it · CANCEL BOOKING to cancel.`);
  }
  return ask(lang, d, now);
}
