import { expect, test } from "bun:test";
import { matchPlace, newsText, PLACES } from "./wa-autos";

test("autos logic matches the smooth-responder v15 copy (import path only differs)", async () => {
  const a = await Bun.file(new URL("./wa-autos.ts", import.meta.url)).text();
  const b = await Bun.file(new URL("../../whatsapp/smooth-responder-v15/autos.ts", import.meta.url)).text();
  expect(a).toBe(b.replace('from "./bot.ts"', 'from "./wa-bot"'));
});
test("same six places as the auto app", () => {
  expect(Object.keys(PLACES)).toEqual(["KOTHIRAMPUR", "ALGUNUR", "BUS_STAND", "CIVIL_HOSPITAL", "KAMAN", "HUSNABAD"]);
  expect(matchPlace("బస్టాండ్ కి ఆటో")).toBe("BUS_STAND");
});
test("rides only: no medicine words in any auto message", async () => {
  const src = await Bun.file(new URL("./wa-autos.ts", import.meta.url)).text();
  expect(src.replace(/\/\/.*$/gm, "")).not.toMatch(/medicine|tablet|prescription|మందు/i);
  expect(newsText({ ride_id: "r", phone: "9", event: "STARTED", ride_code: "1234", destination_name: null, driver_name: null, driver_name_te: null, auto_number: null, driver_phone: null })).toContain("Trip started");
});
