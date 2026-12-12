import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { hoursNotSetUp, indiaClock, shopStatus, timeText, type ShopHours } from "./shop-hours";

// India time → Date. 8 Dec 2026 is a Tuesday.
const ist = (d: number, h: number, m = 0) => new Date(Date.UTC(2026, 11, d, h, m) - 330 * 60_000);
const base: ShopHours = { business_id: "b", open_24x7: false, opens: "09:00:00", closes: "22:00:00", closed_days: [0], now_state: null, now_until: null };

test("India clock", () => {
  expect(indiaClock(ist(8, 0, 10))).toEqual({ day: 2, min: 10 });
  expect(indiaClock(ist(13, 23, 59))).toEqual({ day: 0, min: 23 * 60 + 59 });
});

test("time words in English and Telugu", () => {
  expect(timeText(22 * 60)).toEqual({ en: "10:00 pm", te: "రాత్రి 10:00" });
  expect(timeText(9 * 60 + 30)).toEqual({ en: "9:30 am", te: "ఉదయం 9:30" });
  expect(timeText(13 * 60).te).toBe("మధ్యాహ్నం 1:00");
  expect(timeText(17 * 60).te).toBe("సాయంత్రం 5:00");
  expect(timeText(0).en).toBe("12:00 am");
});

test("open and closed by regular hours", () => {
  expect(shopStatus(base, ist(8, 11))).toEqual({ open: true, text: { en: "🟢 Open now · closes 10:00 pm", te: "🟢 ఇప్పుడు తెరిచి ఉంది · రాత్రి 10:00 కి మూస్తారు" } });
  expect(shopStatus(base, ist(8, 7))?.text.en).toBe("🔴 Closed now · opens 9:00 am");
  expect(shopStatus(base, ist(8, 22))?.text.en).toBe("🔴 Closed now · opens tomorrow 9:00 am");
  // Saturday night → Sunday closed → Monday
  expect(shopStatus(base, ist(12, 23))?.text.en).toBe("🔴 Closed now · opens Monday 9:00 am");
  expect(shopStatus(base, ist(13, 12))?.text.te).toBe("🔴 ఇప్పుడు మూసి ఉంది · రేపు ఉదయం 9:00 కి తెరుస్తారు");
});

test("overnight hours and 24 hours", () => {
  const night: ShopHours = { ...base, opens: "20:00", closes: "02:00", closed_days: [] };
  expect(shopStatus(night, ist(8, 23))?.open).toBe(true);
  expect(shopStatus(night, ist(9, 1))?.open).toBe(true);
  expect(shopStatus(night, ist(9, 3))?.open).toBe(false);
  // closed on Tuesday: Wednesday 1 am still belongs to Tuesday's (closed) night
  expect(shopStatus({ ...night, closed_days: [2] }, ist(9, 1))?.open).toBe(false);
  expect(shopStatus({ ...base, open_24x7: true, opens: null, closes: null }, ist(13, 3))?.text.en).toBe("🟢 Open 24 hours");
});

test("closed now / open now marks win while they last", () => {
  const mark = (state: "open" | "closed", until: Date): ShopHours => ({ ...base, now_state: state, now_until: until.toISOString() });
  expect(shopStatus(mark("closed", ist(8, 16, 30)), ist(8, 14))?.text.en).toBe("🔴 Closed now · back at 4:30 pm");
  expect(shopStatus(mark("open", ist(13, 12)), ist(13, 9))?.text.en).toBe("🟢 Open now · till 12:00 pm"); // Sunday, special opening
  expect(shopStatus(mark("closed", ist(8, 13)), ist(8, 14))?.open).toBe(true); // mark over → regular hours
});

test("nothing shown when hours are not set", () => {
  expect(shopStatus(null, ist(8, 11))).toBeNull();
  expect(shopStatus({ ...base, opens: null, closes: null }, ist(8, 11))).toBeNull();
});

test("missing database function is recognised", () => {
  expect(hoursNotSetUp({ code: "PGRST202" })).toBe(true);
  expect(hoursNotSetUp({ message: "Could not find the function public.my_shops_hours" })).toBe(true);
  expect(hoursNotSetUp({ code: "P0001", message: "not_allowed" })).toBe(false);
  expect(hoursNotSetUp(null)).toBe(false);
});

test("the WhatsApp bot uses a byte-for-byte copy of these rules (whatsapp/smooth-responder-v36/shophours.ts)", () => {
  const page = readFileSync(new URL("./shop-hours.ts", import.meta.url), "utf8");
  const bot = readFileSync(new URL("../../whatsapp/smooth-responder-v36/shophours.ts", import.meta.url), "utf8");
  expect(bot).toBe(page);
});
