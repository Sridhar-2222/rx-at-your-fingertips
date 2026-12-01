import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound } from "./bot.ts";
import { outBody } from "./bot.ts";
import { driverNewsOut, handleDriver, menuFor, type DriverMe, type DriverOps } from "./drivers.ts";
import { newsText } from "./autos.ts";
import { hostsFrom, stripPageLinks } from "./chatonly.ts";

const RIDE = "11111111-2222-3333-4444-555555555555";
function fake(over: Partial<DriverMe> = {}, driver = true) {
  const calls: string[] = [];
  const me: DriverMe = { name: "Ravi", status: "OFFLINE", online: false, offer: null, ride: null, ...over };
  const ops: DriverOps = {
    async me() { return driver ? me : null; },
    async loc(_n, lat, lng) { calls.push(`loc:${lat},${lng}`); me.online = true; me.status = "AVAILABLE"; return { ok: true, hours: 4 }; },
    async off() { calls.push("off"); me.online = false; return { ok: true }; },
    async accept(_n, id) { calls.push(`accept:${id}`); me.ride = { ride_id: RIDE, passenger_phone: "919811111111", destination_name: "Kaman", pickup_place: "Bus Stand", arrived: false, started: false, pickup_lat: 18.4386, pickup_lng: 79.1288 }; me.offer = null;
      return { ok: true, passenger_phone: "919811111111", destination_name: "Kaman", pickup_place: "Bus Stand", pickup_lat: 18.4386, pickup_lng: 79.1288 }; },
    async skip(_n, id) { calls.push(`skip:${id}`); return { ok: true }; },
    async arrived() { calls.push("arrived"); if (me.ride) me.ride.arrived = true; return { ok: true }; },
    async start(_n, code) { calls.push(`start:${code}`); if (code === "4821") { if (me.ride) me.ride.started = true; return { ok: true }; } return { ok: false, reason: "wrong", left: 4 }; },
    async done() { calls.push("done"); me.ride = null; return { ok: true, online: true }; },
    async say(_n, b) { calls.push(`say:${b}`); return { ok: true }; },
  };
  return { ops, calls, me };
}
const msg = (o: Partial<Inbound>): Inbound => ({ id: "m", from: "919800000001", text: "", kind: "text", phoneNumberId: "pid", ...o });
const text = (o?: { text?: string }[]) => (o ?? []).map((x) => x.text ?? "").join("\n");

Deno.test("not a driver: every message is left to the rest of the bot", async () => {
  const { ops } = fake({}, false);
  for (const t of ["DRIVER", "hi", "1", "4821", "online"]) assertEquals(await handleDriver(msg({ text: t }), "te", ops), undefined, t);
  assertEquals(await handleDriver(msg({ kind: "location", loc: { lat: 1, lng: 2 } }), "te", ops), undefined);
});

Deno.test("DRIVER opens the menu for the driver's own state, with buttons", async () => {
  const off = await handleDriver(msg({ text: "డ్రైవర్" }), "te", fake().ops);
  assertEquals(off?.[0]?.buttons?.map((b) => b.id), ["DRV_ONLINE", "DRV_SCREEN", "CIRCLE_MENU"]);
  const on = await handleDriver(msg({ text: "driver" }), "en", fake({ online: true, status: "AVAILABLE" }).ops);
  assertEquals(on?.[0]?.buttons?.map((b) => b.id), ["DRV_SCREEN", "DRV_OFFLINE", "CIRCLE_MENU"]);
  assert(on?.[0]?.text?.includes("ఆన్‌లైన్‌లో ఉన్నారు"));
});

Deno.test("Go online asks for a location; the pin puts the driver online", async () => {
  const { ops, calls } = fake();
  const a = await handleDriver(msg({ text: "DRV_ONLINE", kind: "interactive" }), "en", ops);
  assertEquals(a?.[0]?.askLocation, true);
  const b = await handleDriver(msg({ kind: "location", loc: { lat: 18.44, lng: 79.13 } }), "en", ops);
  assertEquals(calls, ["loc:18.44,79.13"]);
  assert(b?.[0]?.text?.includes("(4 గంటలు)"));
  assertEquals(b?.[1]?.buttons?.map((x) => x.id), ["DRV_SCREEN", "DRV_OFFLINE", "CIRCLE_MENU"]);
});

Deno.test("a location pin from a passenger-booking driver goes to the passenger flow", async () => {
  const f = fake();
  f.ops.loc = async () => ({ ok: false, reason: "passenger" });
  assertEquals(await handleDriver(msg({ kind: "location", loc: { lat: 18.4, lng: 79.1 } }), "te", f.ops), undefined);
});

Deno.test("Accept button takes the ride by id and shows the passenger and map, never a PIN", async () => {
  const { ops, calls } = fake({ online: true, status: "AVAILABLE", offer: { ride_id: RIDE, distance_km: 0.5, destination_name: "Kaman", expires_at: "" } });
  const r = await handleDriver(msg({ kind: "interactive", text: `DRV_ACCEPT:${RIDE}` }), "en", ops);
  assertEquals(calls, [`accept:${RIDE}`]);
  const t = text(r);
  assert(t.includes("+919811111111") && t.includes("maps.google.com/?q=18.43860,79.12880"));
  assert(!/pin/i.test(r?.[0]?.text ?? ""), "the accept message has no PIN");
  assertEquals(r?.length, 1, "one clean message: details + Arrived button");
  assertEquals(r?.[0]?.buttons?.map((b) => b.id), ["DRV_ARRIVED"]);
});

Deno.test("Accept too late says the ride is gone", async () => {
  const f = fake({ online: true });
  f.ops.accept = async () => ({ ok: false, reason: "taken" });
  const r = await handleDriver(msg({ kind: "interactive", text: `DRV_ACCEPT:${RIDE}` }), "en", f.ops);
  assert(text(r).includes("ఇప్పటికే వేరే ఆటోకు"));
});

Deno.test("Skip button; typing accept / skip works only with an open offer", async () => {
  const f = fake({ online: true, offer: { ride_id: RIDE, distance_km: 1, destination_name: "x", expires_at: "" } });
  const s = await handleDriver(msg({ kind: "interactive", text: `DRV_SKIP:${RIDE}` }), "en", f.ops);
  assert(text(s).includes("వదిలేశాం"));
  assertEquals(f.calls, [`skip:${RIDE}`]);
  const g = fake({ online: true });
  assertEquals(await handleDriver(msg({ text: "ok" }), "en", g.ops), undefined);
  assertEquals(await handleDriver(msg({ text: "yes" }), "en", g.ops), undefined);
  const h = fake({ online: true, offer: { ride_id: RIDE, distance_km: 1, destination_name: "x", expires_at: "" } });
  await handleDriver(msg({ text: "accept" }), "en", h.ops);
  assertEquals(h.calls, ["accept:null"]);
});

Deno.test("whole ride: arrived → wrong PIN → right PIN → complete", async () => {
  const ride = { ride_id: RIDE, passenger_phone: "919811111111", destination_name: "Kaman", pickup_place: null, arrived: false, started: false, pickup_lat: null, pickup_lng: null };
  const { ops, calls, me } = fake({ online: true, status: "BUSY", ride });
  const a = await handleDriver(msg({ kind: "interactive", text: "DRV_ARRIVED" }), "en", ops);
  assert(text(a).includes("ప్రయాణికుడికి చెప్పాం"));
  assertEquals(a?.[0]?.buttons?.map((b) => b.id), ["DRV_START"]);
  const w = await handleDriver(msg({ text: "0000" }), "en", ops);
  assert(text(w).includes("PIN తప్పు") && text(w).includes("4 ప్రయత్నాలు మిగిలాయి"));
  const ok = await handleDriver(msg({ text: "48-21" }), "en", ops);
  assert(text(ok).includes("రైడ్ మొదలైంది"));
  assertEquals(ok?.[0]?.buttons?.map((b) => b.id), ["DRV_DONE"]);
  const d = await handleDriver(msg({ kind: "interactive", text: "DRV_DONE" }), "en", ops);
  assert(text(d).includes("రైడ్ పూర్తయింది") && text(d).includes("మీరు ఆన్‌లైన్‌లో ఉన్నారు"));
  assertEquals(me.ride, null);
  assertEquals(calls, ["arrived", "start:0000", "start:4821", "done"]);
});

Deno.test("a PIN number outside a ride is not taken as a PIN; ride words go to the passenger", async () => {
  const none = fake({ online: true });
  assertEquals(await handleDriver(msg({ text: "4821" }), "en", none.ops), undefined);
  const ride = { ride_id: RIDE, passenger_phone: "919811111111", destination_name: "Kaman", pickup_place: null, arrived: true, started: false, pickup_lat: null, pickup_lng: null };
  const f = fake({ status: "BUSY", ride });
  const q = await handleDriver(msg({ text: "2" }), "en", f.ops);
  assert(text(q).includes("ప్రయాణికుడికి పంపాం"));
  assert(f.calls[0]!.startsWith("say:నేను పికప్ దగ్గర ఉన్నాను"));
  assertEquals(await handleDriver(msg({ text: "menu" }), "en", f.ops), undefined);
  assertEquals(await handleDriver(msg({ text: "SHOP" }), "en", f.ops), undefined);
  assertEquals(await handleDriver(msg({ text: "12345" }), "en", f.ops), undefined);
});

Deno.test("Complete before the trip started is refused", async () => {
  const ride = { ride_id: RIDE, passenger_phone: "919811111111", destination_name: "Kaman", pickup_place: null, arrived: true, started: false, pickup_lat: null, pickup_lng: null };
  const f = fake({ status: "BUSY", ride });
  f.ops.done = async () => ({ ok: false, reason: "not_started" });
  assert(text(await handleDriver(msg({ text: "done" }), "en", f.ops)).includes("రైడ్ మొదలుపెట్టండి"));
});

Deno.test("offline refused during a ride", async () => {
  const ride = { ride_id: RIDE, passenger_phone: "919811111111", destination_name: "Kaman", pickup_place: null, arrived: false, started: false, pickup_lat: null, pickup_lng: null };
  const f = fake({ online: true, status: "BUSY", ride });
  f.ops.off = async () => ({ ok: false, reason: "busy" });
  assert(text(await handleDriver(msg({ text: "offline" }), "en", f.ops)).includes("రైడ్ నడుస్తోంది"));
});

Deno.test("voice notes, photos and files are never taken", async () => {
  const f = fake({ online: true });
  assertEquals(await handleDriver(msg({ kind: "audio", media: { id: "a", mime: "audio/ogg", filename: null } }), "te", f.ops), undefined);
  assertEquals(await handleDriver(msg({ kind: "image", media: { id: "a", mime: "image/jpeg", filename: null } }), "te", f.ops), undefined);
});

Deno.test("driver news: offer has Accept / Skip buttons with the ride id; other kinds are plain", () => {
  const o = driverNewsOut({ kind: "OFFER", phone: "919800000001", ride_id: RIDE, distance_km: 0.5, destination_name: "కమాన్", pickup_place: "Bus Stand", expires_at: new Date(Date.now() + 60000).toISOString(), body: null })!;
  assertEquals(o.buttons?.map((b) => b.id), [`DRV_ACCEPT:${RIDE}`, `DRV_SKIP:${RIDE}`]);
  const body = outBody(o, "919800000001") as { type: string; interactive: { type: string; action: { buttons: { reply: { id: string; title: string } }[] } } };
  assertEquals(body.type, "interactive");
  assertEquals(body.interactive.type, "button");
  assert(body.interactive.action.buttons.every((b) => b.reply.title.length <= 20), "titles within WhatsApp's 20 characters");
  assertEquals(o.buttons?.map((b) => b.title), ["అంగీకరించు", "వద్దు"]);
  assertEquals(o.text, "కొత్త రైడ్: 0.5 కి.మీ. దూరం → కమాన్\nపికప్: Bus Stand");
  assert(driverNewsOut({ kind: "CANCELLED", phone: "919800000001", ride_id: RIDE, distance_km: null, destination_name: null, pickup_place: null, expires_at: null, body: null })!.text!.includes("రద్దు చేశారు"));
  assert(driverNewsOut({ kind: "MSG", phone: "919800000001", ride_id: RIDE, distance_km: null, destination_name: null, pickup_place: null, expires_at: null, body: "I am at the gate" })!.text!.includes("I am at the gate"));
  assertEquals(driverNewsOut({ kind: "OFFER", phone: "bad", ride_id: RIDE, distance_km: 1, destination_name: null, pickup_place: null, expires_at: null, body: null }), null);
});

Deno.test("buttons: at most 3, bad ids dropped, no medicine / fare words in driver texts", () => {
  const b = outBody({ text: "x", buttons: [{ id: "A", title: "a" }, { id: "B", title: "b" }, { id: "C", title: "c" }, { id: "D", title: "d" }, { id: "bad id", title: "e" }] }, "919800000001") as { interactive: { action: { buttons: unknown[] } } };
  assertEquals(b.interactive.action.buttons.length, 3);
  assertEquals((outBody({ text: "x", buttons: [{ id: "bad id", title: "e" }] }, "919800000001") as { type: string }).type, "text");
  const all = [menuFor("en", { name: "R", status: "OFFLINE", online: false, offer: null, ride: null }), menuFor("te", { name: "R", status: "BUSY", online: true, offer: null,
    ride: { ride_id: RIDE, passenger_phone: "919811111111", destination_name: "x", pickup_place: null, arrived: false, started: false, pickup_lat: null, pickup_lng: null } })]
    .map((o) => o.text).join(" ").toLowerCase();
  assert(!/(fare|rupee|₹|price|medicine|tablet)/.test(all));
});

Deno.test("passenger gets an ARRIVED message with the PIN again", () => {
  const t = newsText({ ride_id: "r", phone: "919811111111", event: "ARRIVED", ride_code: "4821", destination_name: null, driver_name: "R", driver_name_te: null, auto_number: "TS02UB0001", driver_phone: "919800000001" });
  assert(t?.includes("4 8 2 1") && t.includes("TS02UB0001"));
});

Deno.test("driver screens are Telugu only (owner, 1 Dec 2026), even when the number's language is English", async () => {
  const f = fake({ online: true });
  const outs = [
    ...(await handleDriver(msg({ text: "DRIVER" }), "en", f.ops))!,
    ...(await handleDriver(msg({ kind: "location", loc: { lat: 18.44, lng: 79.13 } }), "en", f.ops))!,
    driverNewsOut({ kind: "OFFER", phone: "919800000001", ride_id: RIDE, distance_km: 1.2, destination_name: "కమాన్", pickup_place: "బస్ స్టాండ్", expires_at: new Date(Date.now() + 60000).toISOString(), body: null })!,
    driverNewsOut({ kind: "CLOSED", phone: "919800000001", ride_id: RIDE, distance_km: null, destination_name: null, pickup_place: null, expires_at: null, body: "TAKEN" })!,
    driverNewsOut({ kind: "CANCELLED", phone: "919800000001", ride_id: RIDE, distance_km: null, destination_name: null, pickup_place: null, expires_at: null, body: null })!,
  ];
  const words = outs.map((o) => [o.text ?? "", ...(o.buttons ?? []).map((b) => b.title)].join(" ")).join("\n");
  assert(!/\b(online|offline|ride|accept|skip|passenger|location|km|sec)\b/i.test(words), words);
  assert(!/\p{Extended_Pictographic}/u.test(words), "clean pattern: no emoji");
});

Deno.test("v51: DRIVER sends the full-screen home picture first (once a day, never during a ride), then the menu", async () => {
  const { handleDriver } = await import("./drivers.ts");
  const { outBody } = await import("./bot.ts");
  const base = { name: "రాము", status: "active", online: false, offer: null, ride: null };
  let asked = 0;
  const mk = (me: unknown, pic: string | null) => ({
    me: async () => me, loc: async () => ({ ok: true }), off: async () => ({ ok: true }), accept: async () => ({ ok: true }), skip: async () => ({ ok: true }),
    arrived: async () => ({ ok: true }), start: async () => ({ ok: true }), done: async () => ({ ok: true }), say: async () => ({ ok: true }),
    homeScreen: async () => { asked++; return pic; },
  }) as never;
  const m = (text: string) => ({ id: "x", from: "919000000001", text, kind: "text", phoneNumberId: "p1" });
  const out = await handleDriver(m("DRIVER"), "te", mk(base, "DRV_HOME"));
  if (out?.[0]?.image?.id !== "DRV_HOME" || !out?.[1]?.buttons?.length) throw new Error("picture then menu expected");
  if ((outBody(out[0]!, "919000000001") as { type: string }).type !== "image") throw new Error("picture is its own message");
  const again = await handleDriver(m("DRIVER"), "te", mk(base, null));
  if (again?.length !== 1 || again[0]!.image) throw new Error("second time today: menu only");
  asked = 0;
  const ride = { ...base, online: true, ride: { ride_id: "r1", passenger_phone: "919000000002", destination_name: "బస్టాండ్", pickup_place: null, arrived: false, started: false, pickup_lat: null, pickup_lng: null } };
  const onRide = await handleDriver(m("DRIVER"), "te", mk(ride, "DRV_HOME"));
  if (asked !== 0 || onRide?.some((o) => o.image)) throw new Error("never during a ride");
});

Deno.test("v54: స్క్రీన్ sends the one-time driver page link (Telugu only, no emoji), then the menu", async () => {
  const code = "a1b2c3d4e5f6a1b2c3d4e5f6";
  const f = fake();
  f.ops.screenLink = async () => `https://rx-fingertip.lovable.app/driver?c=${code}`;
  for (const t of ["DRV_SCREEN", "స్క్రీన్", "screen", "Driver Screen"]) {
    const out = await handleDriver(msg({ text: t, kind: t === "DRV_SCREEN" ? "interactive" : "text" }), "en", f.ops);
    assert(out?.[0]?.cta?.url.includes(`/driver?c=${code}`), t);   // v61: a button, no visible link
    assert(!out?.[0]?.text?.includes("http"), t);
    assert(out?.[1]?.buttons?.length, "the menu follows the link");
    const words = out![0]!.text! + out![0]!.cta!.button;
    assert(!/[A-Za-z]/.test(words), `Telugu only: ${words}`);
    assert(!/\p{Extended_Pictographic}/u.test(words), "no emoji");
  }
  // the chat-only link filter keeps the driver page link
  const kept = stripPageLinks(`డ్రైవర్ స్క్రీన్ ఇక్కడ తెరుచుకుంటుంది:\nhttps://rx-fingertip.lovable.app/driver?c=${code}`, hostsFrom());
  assertEquals(kept.cut, 0);
  // no link available → a calm Telugu line and the menu
  const g = fake();
  g.ops.screenLink = async () => null;
  const none = await handleDriver(msg({ text: "DRV_SCREEN", kind: "interactive" }), "en", g.ops);
  assert(none?.[0]?.text?.includes("అందుబాటులో లేదు") && !!none?.[1]?.buttons?.length);
  // an error while making the link never breaks the chat
  const h = fake();
  h.ops.screenLink = async () => { throw new Error("db down"); };
  assert((await handleDriver(msg({ text: "స్క్రీన్" }), "te", h.ops))?.[0]?.text?.includes("అందుబాటులో లేదు"));
  // not a driver: left to the rest of the bot
  const nd = fake({}, false);
  nd.ops.screenLink = async () => { throw new Error("must not be asked"); };
  assertEquals(await handleDriver(msg({ text: "స్క్రీన్" }), "te", nd.ops), undefined);
});

Deno.test("v54: every driver menu has at most 3 buttons, titles within 20 characters, the screen button always there", () => {
  const ride = { ride_id: "r", passenger_phone: "919811111111", destination_name: "కమాన్", pickup_place: null, arrived: false, started: false, pickup_lat: null, pickup_lng: null };
  const states: DriverMe[] = [
    { name: "రవి", status: "OFFLINE", online: false, offer: null, ride: null },
    { name: "రవి", status: "AVAILABLE", online: true, offer: null, ride: null },
    { name: "రవి", status: "BUSY", online: true, offer: null, ride },
    { name: "రవి", status: "BUSY", online: true, offer: null, ride: { ...ride, arrived: true } },
    { name: "రవి", status: "BUSY", online: true, offer: null, ride: { ...ride, arrived: true, started: true } },
  ];
  for (const me of states) {
    const b = menuFor("te", me).buttons ?? [];
    assert(b.length >= 1 && b.length <= 3, JSON.stringify(b));
    assert(b.every((x) => x.title.length <= 20 && /^[\x21-\x7e]{1,256}$/.test(x.id)), JSON.stringify(b));
    assert(b.some((x) => x.id === "DRV_SCREEN"), "screen button");
  }
});
