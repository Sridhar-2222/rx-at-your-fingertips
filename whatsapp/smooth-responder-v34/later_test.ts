import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleLater, hintWhen, istAt, parseWhen, whenText, type Draft, type LaterOps } from "./later.ts";
import type { Inbound } from "./bot.ts";

// 26 Nov 2026 20:00 India time.
const NOW = Date.parse("2026-11-26T14:30:00Z");
function fake() {
  let d: Draft | null = null; const booked: Draft[] = []; const calls: string[] = [];
  const ops: LaterOps = {
    now: () => NOW,
    async draft() { return d; },
    async set(_n, p) {
      d ??= { id: "s1", for_whom: null, destination_name: null, pickup_place: null, pickup_lat: null, pickup_lng: null, at: null };
      if (p.at) { if (Date.parse(String(p.at)) < NOW + 300_000) throw new Error("bad_time"); d.at = String(p.at); }
      if (p.destination) d.destination_name = String(p.destination);
      if (p.pickup_place) d.pickup_place = String(p.pickup_place);
      if (p.pickup_lat != null) { d.pickup_lat = Number(p.pickup_lat); d.pickup_lng = Number(p.pickup_lng); }
      if (p.for_whom) d.for_whom = String(p.for_whom);
      calls.push(`set:${Object.keys(p).join(",")}`); return { ...d };
    },
    async confirm() { booked.push(d!); const x = d!; d = null; calls.push("confirm"); return x; },
    async cancel() { const k = d ? 1 : booked.length; d = null; calls.push("cancel"); return k; },
    async drop() { const k = d ? 1 : 0; d = null; calls.push("drop"); return k; },
    async list() { return booked; },
  };
  return { ops, calls, booked, get draft() { return d; } };
}
const msg = (o: Partial<Inbound> & { later?: Inbound["later"] }): Inbound => ({ id: "m", from: "919059549808", text: "", kind: "text", phoneNumberId: "p", ...o });

Deno.test("times: India time, today if still ahead else tomorrow", () => {
  assertEquals(istAt(NOW, 1, 7, 0), "2026-11-27T01:30:00.000Z");
  assertEquals(parseWhen("రేపు ఉదయం 7", NOW), "2026-11-27T01:30:00.000Z");
  assertEquals(parseWhen("9 pm", NOW), "2026-11-26T15:30:00.000Z");            // today 21:00 is still ahead
  assertEquals(parseWhen("7:30", NOW), "2026-11-27T02:00:00.000Z");           // 07:30 today has passed → tomorrow
  assertEquals(parseWhen("సాయంత్రం 6", NOW), "2026-11-27T12:30:00.000Z");      // 18:00 today passed → tomorrow
  assertEquals(parseWhen("28/11 8", NOW), "2026-11-28T02:30:00.000Z");
  assertEquals(parseWhen("hello", NOW), null);
  assertEquals(hintWhen("2026-11-27T07:00"), "2026-11-27T01:30:00.000Z");
  assertEquals(whenText("en", "2026-11-27T01:30:00.000Z", NOW), "Tomorrow 7:00 am");
});

Deno.test("LATER → time → to → from → confirm books it", async () => {
  const f = fake();
  assert((await handleLater(msg({ text: "LATER" }), "te", f.ops))?.[0]?.text?.includes("ఎప్పుడు"));
  assert((await handleLater(msg({ text: "2" }), "te", f.ops))?.[0]?.text?.includes("ఎక్కడికి"));       // tomorrow 7 am
  const from = await handleLater(msg({ text: "3" }), "te", f.ops);                                   // to Bus Stand
  assertEquals(from?.[0]?.askLocation, true);
  assert((await handleLater(msg({ text: "5" }), "en", f.ops))?.[0]?.text?.includes("Tomorrow 7:00 am")); // from Kaman
  assert((await handleLater(msg({ text: "1" }), "en", f.ops))?.[0]?.text?.includes("Booked for Tomorrow 7:00 am"));
  assertEquals(f.booked[0]?.destination_name, "BUS_STAND");
  assertEquals(f.booked[0]?.pickup_place, "KAMAN");
});

Deno.test("a voice note with when / to / from / for jumps straight to confirm", async () => {
  const f = fake();
  const r = await handleLater(msg({ text: "LATER", later: { when: "2026-11-27T07:00", to: "సివిల్ హాస్పిటల్", from: "కమాన్", for: "అమ్మ" } }), "te", f.ops);
  assert(r?.[0]?.text?.includes("అమ్మ కోసం") && r[0].text.includes("1 – బుక్ చేయండి"));
});

Deno.test("past time is refused; రద్దు stops; no draft and no LATER → not for later.ts", async () => {
  const f = fake();
  await handleLater(msg({ text: "LATER" }), "te", f.ops);
  const r = await handleLater(msg({ text: "28/12 7" }), "te", f.ops);                               // more than 7 days → parse null → asks again
  assert(r?.[0]?.text?.includes("ఎప్పుడు"));
  assert((await handleLater(msg({ text: "రద్దు" }), "te", f.ops))?.[0]?.text?.includes("ఆపాం"));
  assertEquals(f.calls.includes("cancel"), false);   // stopping a draft never cancels bookings already made
  assertEquals(await handleLater(msg({ text: "hello" }), "te", f.ops), undefined);
});
