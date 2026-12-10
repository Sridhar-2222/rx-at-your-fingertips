import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound } from "./bot.ts";
import { handleShopHours, isHoursWord, parseForm, TOKEN, type HoursOps } from "./shophoursbot.ts";

const msg = (o: Partial<Inbound>): Inbound => ({ id: "m", from: "919000000001", kind: "text", ...o } as Inbound);
const page = (data: Record<string, string>) => msg({ kind: "interactive", flow: { token: TOKEN, data } });
function ops(over: Partial<HoursOps> = {}) {
  const calls: unknown[] = [];
  const o: HoursOps = {
    flowId: async (n) => (n === "bharose_shop_hours" ? "123" : null),
    async setHours(n, h) { calls.push(["hours", n, h]); return "Mega Pharmacy"; },
    async setNow(n, s, mi) { calls.push(["now", n, s, mi]); return "Mega Pharmacy"; },
    ...over,
  };
  return { o, calls };
}
const text = (r: unknown) => (typeof r === "string" ? r : JSON.stringify(r));

Deno.test("shop hours: entry words open the page, other words are left alone", async () => {
  assert(isHoursWord("SHOP HOURS") && isHoursWord("షాప్ సమయాలు") && isHoursWord("hours."));
  assert(!isHoursWord("open") && !isHoursWord("closed") && !isHoursWord("hours of paracetamol"));
  const t = ops();
  const r = await handleShopHours(msg({ text: "Shop hours" }), "en", t.o) as { flow: { id: string; token: string } }[];
  assertEquals(r[0]!.flow.id, "123"); assertEquals(r[0]!.flow.token, TOKEN);
  assertEquals(await handleShopHours(msg({ text: "hello" }), "en", t.o), undefined);
  assert(text(await handleShopHours(msg({ text: "hours" }), "en", ops({ flowId: async () => null }).o)).includes("not switched on"));
});
Deno.test("shop hours: regular hours checked, then saved as the person", async () => {
  const t = ops();
  const r = await handleShopHours(page({ do: "hours", opens: "09:00", closes: "22:30", days: "0,0,3" }), "en", t.o);
  assertEquals(r, "✅ Mega Pharmacy: 9 am – 10:30 pm · closed Sun, Wed");
  assertEquals(t.calls, [["hours", "919000000001", { open24: false, opens: "09:00", closes: "22:30", closedDays: [0, 3] }]]);
});
Deno.test("shop hours: closed now, open now and back to regular", async () => {
  const t = ops();
  assertEquals(await handleShopHours(page({ do: "closed", minutes: "60" }), "en", t.o), "✅ Mega Pharmacy: closed now for 1 hr");
  assert(text(await handleShopHours(page({ do: "open", minutes: "30", opens: "99" }), "te", t.o)).includes("ఇప్పుడు తెరిచి ఉంది"));
  assertEquals(await handleShopHours(page({ do: "clear" }), "en", t.o), "✅ Mega Pharmacy: back to regular hours");
  assertEquals(t.calls.map((c) => (c as unknown[])[2]), ["closed", "open", null]);
});
Deno.test("shop hours: odd answers never reach the database", async () => {
  for (const d of [{} as Record<string, string>, { do: "hours" }, { do: "hours", opens: "09:00", closes: "09:00" }, { do: "hours", opens: "09:00", closes: "22:00", days: "9" },
    { do: "hours", opens: "09:00", closes: "22:00", days: "0,1,2,3,4,5,6" }, { do: "closed", minutes: "7" }, { do: "closed" }, { do: "x" }]) {
    assertEquals(parseForm(d).kind, "bad", JSON.stringify(d));
    const t = ops(); const r = await handleShopHours(page(d), "en", t.o);
    assert(text(r).includes("SHOP HOURS")); assertEquals(t.calls.length, 0);
  }
});
Deno.test("shop hours: database refusals become calm messages, no leak", async () => {
  for (const [err, word] of [["not_allowed", "owner or an admin"], ["many_shops", "more than one shop"], ["no_shop", "No chemist shop"], ["not_linked", "LINK"], ["boom: secret detail", "Could not save"]] as const) {
    const t = ops({ setHours: async () => { throw new Error(err); } });
    const r = text(await handleShopHours(page({ do: "hours", opens: "09:00", closes: "22:00" }), "en", t.o));
    assert(r.includes(word), r); assert(!r.includes("secret detail"));
  }
});
Deno.test("shop hours: Telugu confirmation", async () => {
  const r = await handleShopHours(page({ do: "hours", opens: "08:00", closes: "21:00" }), "te", ops().o);
  assertEquals(r, "✅ Mega Pharmacy: ఉదయం 8 – రాత్రి 9");
});
