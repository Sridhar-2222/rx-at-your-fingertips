import { assertEquals, assert } from "jsr:@std/assert@1";
import type { Inbound, Out } from "./bot.ts";
import { outBody } from "./bot.ts";
import { handleAutos, menuFor, newsOut, villageOf, wantsVillage, type AutoOps, type Driver, type Ride } from "./autos.ts";

const P = "918008365262", D1 = "919000000001", D2 = "919000000002";
const RID = "11111111-2222-3333-4444-555555555555";

/** An in-memory stand-in for the ka_wa_* database functions. */
function fake() {
  let ride: (Ride & { pinged: string[] }) | null = null;
  const drivers: Record<string, Driver> = {
    [D1]: { id: "d1", name: "Ravi", status: "OFFLINE", has_loc: false, ride: null },
    [D2]: { id: "d2", name: "Kiran", status: "AVAILABLE", has_loc: true, ride: null },
  };
  const calls: string[] = [];
  const messages: { body: string }[] = [];
  const mine = (n: string) => (ride && ride.passenger_phone === n && ["AWAITING_LOCATION", "SEARCHING", "CONFIRMED"].includes(ride.status) ? ride : null);
  const ops: AutoOps = {
    async driver(n) { const d = drivers[n]; return d ? { ...d, ride: ride && ride.driver_phone === n && ride.status === "CONFIRMED" ? ride : null } : null; },
    async duty(n, on) { const d = drivers[n]!; if (d.status !== "BUSY") d.status = on ? "AVAILABLE" : "OFFLINE"; return d.status; },
    async driverLoc(n) { drivers[n]!.has_loc = true; calls.push(`loc:${n}`); return true; },
    async myRide(n) { return mine(n); },
    async book(n) {
      const cur = mine(n);
      if (cur && cur.status !== "AWAITING_LOCATION") return { ride: cur, existing: true };
      if (cur) return { ride: cur, existing: false };
      ride = { id: RID, status: "AWAITING_LOCATION", passenger_phone: n, village: null, has_pin: false, lat: null, lng: null, arrived: false, started: false,
        driver_phone: null, driver_name: null, auto_number: null, pinged: [] };
      calls.push("book"); return { ride, existing: false };
    },
    async pickup(_id, lat, lng, village) {
      if (!ride) return null;
      if (lat != null) { ride.has_pin = true; ride.lat = lat; ride.lng = lng; }
      if (village) ride.village = village;
      return ride;
    },
    async search() {
      const on = Object.entries(drivers).filter(([, d]) => d.status === "AVAILABLE" && d.has_loc).map(([p, d]) => ({ phone: p, name: d.name, km: 1.24 }));
      if (!on.length) { ride!.status = "NO_AUTO"; return []; }
      ride!.status = "SEARCHING"; ride!.pinged = on.map((x) => x.phone); calls.push(`search:${on.length}`); return on;
    },
    async retry(n) { if (!ride || ride.status !== "NO_AUTO") return null; ride = { ...ride, status: "AWAITING_LOCATION", passenger_phone: n }; return ride; },
    async accept(n) {
      if (!ride || ride.status !== "SEARCHING") return { ok: false, reason: ride?.status === "CONFIRMED" ? "taken" : "expired" };
      if (drivers[n]!.status !== "AVAILABLE") return { ok: false, reason: "driver_not_available" };
      ride.status = "CONFIRMED"; ride.driver_phone = n; ride.driver_name = drivers[n]!.name; drivers[n]!.status = "BUSY";
      return { ok: true, ride, others: ride.pinged.filter((x) => x !== n) };
    },
    async skip() { return { ok: true }; },
    async step(n, _id, step) {
      if (!ride || ride.driver_phone !== n || ride.status !== "CONFIRMED") return { ok: false, reason: "not_your_ride" };
      if (step === "done") { if (!ride.started) return { ok: false, reason: "not_started" }; ride.status = "COMPLETED"; drivers[n]!.status = "AVAILABLE"; return { ok: true, ride }; }
      if (ride.started) return { ok: false, reason: "started" };
      ride.arrived = true; if (step === "start") ride.started = true;
      return { ok: true, ride };
    },
    async cancel(n) {
      const r = mine(n);
      if (!r) return { ok: false, reason: "none" };
      if (r.started) return { ok: false, reason: "started" };
      r.status = "CANCELLED";
      const dp = r.driver_phone; if (dp) drivers[dp]!.status = "AVAILABLE";
      return { ok: true, driver_phone: dp };
    },
    async radiusKm() { return 6; },
    async hear() { return "అలుగునూరు"; },
    async register() { return { ok: true, code: "123456", new: true }; },
    async say(n, body) {
      if (!ride || ride.passenger_phone !== n || ride.status !== "CONFIRMED") return { ok: false, reason: "no_ride" };
      if (messages.length >= 30) return { ok: false, reason: "too_many" };
      messages.push({ body }); return { ok: true };
    },
  };
  return { ops, drivers, calls, messages };
}
const msg = (o: Partial<Inbound>): Inbound => ({ id: "m", from: P, text: "", kind: "text", phoneNumberId: "pid", ...o });
const ids = (o?: Out) => (o?.buttons ?? []).map((b) => b.id);

Deno.test("menu: passengers get Book / My ride / Cancel, drivers get Online / Offline / My ride", async () => {
  const f = fake();
  assertEquals(ids((await menuFor(P, "te", f.ops))[0]), ["KA_BOOK", "KA_MY", "KA_CANCEL"]);
  assertEquals(ids((await menuFor(D1, "en", f.ops))[0]), ["KA_ON", "KA_OFF", "KA_MY"]);
});

Deno.test("full ride in chat: book → ONE location share → offers right away (no village question) → first Accept wins → arrived → start → complete", async () => {
  const f = fake();
  f.drivers[D1]!.status = "AVAILABLE"; f.drivers[D1]!.has_loc = true;
  const a = await handleAutos(msg({ text: "KA_BOOK" }), "en", f.ops);
  assertEquals(a?.[0]?.askLocation, true);
  // One location share is enough: the search starts immediately, no second ("village") question.
  const b = await handleAutos(msg({ kind: "location", loc: { lat: 18.43, lng: 79.12 } }), "en", f.ops);
  assert(b?.[0]?.text?.includes("Finding nearby auto"));
  assertEquals(ids(b?.[0]), ["KA_CANCEL"]);
  const offers = b!.slice(1);
  assertEquals(offers.map((o) => o.to).sort(), [D1, D2]);
  assertEquals(ids(offers[0]), [`KA_ACC:${RID}`, `KA_SKIP:${RID}`]);
  assert(!JSON.stringify(b).includes("₹"), "no fares");

  const acc = await handleAutos(msg({ from: D2, text: `KA_ACC:${RID}` }), "en", f.ops);
  const toP = acc!.filter((o) => o.to === P);
  assert(toP[0]?.text?.includes("Kiran") && toP[0].text.includes("Driver coming"));
  assert(!toP[0]?.text?.includes(`+${D2}`), "the passenger is never given the driver's phone number");
  assert(!acc!.some((o) => o.to === P && o.contact), "no contact card to the passenger");
  const driverContact = acc!.find((o) => o.contact);
  assertEquals(driverContact?.contact?.phone, P);   // the DRIVER gets the passenger's contact card (Call)
  assertEquals(driverContact?.to, D2);
  assert(acc!.some((o) => o.to === D1 && o.text?.includes("Ride taken")));
  assert(acc!.some((o) => o.location && !o.to));   // pickup pin to the driver
  assert(acc!.some((o) => !o.to && ids(o).join() === `KA_ARR:${RID},KA_START:${RID}`));
  const late = await handleAutos(msg({ from: D1, text: `KA_ACC:${RID}` }), "en", f.ops);
  assert(late?.[0]?.text?.includes("Ride taken"));

  // The passenger has no driver number, so talking to the driver is just typing — forwarded through the bot.
  const talk = await handleAutos(msg({ text: "5 minutes, please wait" }), "en", f.ops);
  assert(talk?.[0]?.text?.includes("Sent to your driver"));
  assertEquals(f.messages.map((m) => m.body), ["5 minutes, please wait"]);

  const arr = await handleAutos(msg({ from: D2, text: `KA_ARR:${RID}` }), "en", f.ops);
  assert(arr?.[0]?.to === P && arr[0].text!.includes("arrived"));
  assertEquals(ids(arr?.[1]), [`KA_START:${RID}`]);
  const st = await handleAutos(msg({ from: D2, text: `KA_START:${RID}` }), "en", f.ops);
  assert(st?.[0]?.text?.includes("Ride started"));
  assertEquals(ids(st?.[1]), [`KA_DONE:${RID}`]);
  const late2 = await handleAutos(msg({ text: "KA_CANCEL" }), "en", f.ops);
  assert(late2?.[0]?.text?.includes("can't be cancelled"), "no cancel after start");
  const done = await handleAutos(msg({ from: D2, text: `KA_DONE:${RID}` }), "en", f.ops);
  assert(done?.[0]?.to === P && done[0].text!.includes("Ride completed"));
  assertEquals(f.drivers[D2]!.status, "AVAILABLE");   // back online
  assertEquals(ids(done?.[2]), ["KA_ON", "KA_OFF", "KA_MY"]);
});

Deno.test("a voice note alone (no pin at all) is enough to start the search", async () => {
  const f = fake();
  await handleAutos(msg({ text: "ఆటో" }), "te", f.ops);
  assertEquals(await wantsVillage(P, f.ops), true);
  const v = await handleAutos(msg({ kind: "audio", media: { id: "a1", mime: "audio/ogg", filename: null } }), "te", f.ops);
  assert(v?.[0]?.text?.includes("అలుగునూరు"));
  assert(v?.[1]?.text?.includes("వెతుకుతున్నాం"), "search starts right away, no second (location) question");
});

Deno.test("any typed place works, not only the six suggested ones", async () => {
  const f = fake();
  await handleAutos(msg({ text: "KA_BOOK" }), "en", f.ops);
  const s = await handleAutos(msg({ text: "Karimnagar town centre" }), "en", f.ops);   // not one of PLACE_KEYS
  assert(s?.[0]?.text?.includes("Finding nearby auto"), "a place outside the suggested list still searches");
});

Deno.test("one active ride per passenger; cancel before start tells the driver", async () => {
  const f = fake();
  await handleAutos(msg({ text: "KA_BOOK" }), "en", f.ops);
  await handleAutos(msg({ kind: "location", loc: { lat: 18.4, lng: 79.1 } }), "en", f.ops);
  const again = await handleAutos(msg({ text: "KA_BOOK" }), "en", f.ops);
  assert(again?.[0]?.text?.includes("already have a ride"));
  await handleAutos(msg({ from: D2, text: `KA_ACC:${RID}` }), "en", f.ops);
  const c = await handleAutos(msg({ text: "KA_CANCEL" }), "en", f.ops);
  assert(c?.[0]?.text?.includes("cancelled"));
  assert(c?.[1]?.to === D2 && c[1].text!.includes("cancelled"));
  assertEquals(f.drivers[D2]!.status, "AVAILABLE");
});

Deno.test("no auto nearby → Try again; driver goes online and shares location; then Try again reaches them", async () => {
  const f = fake();
  f.drivers[D2]!.status = "OFFLINE";
  await handleAutos(msg({ text: "KA_BOOK" }), "en", f.ops);
  const none = await handleAutos(msg({ kind: "location", loc: { lat: 18.4, lng: 79.1 } }), "en", f.ops);
  assertEquals(ids(none?.[0]), ["KA_RETRY", "KA_MY"]);
  const on = await handleAutos(msg({ from: D1, text: "KA_ON" }), "en", f.ops);
  assertEquals(on?.[0]?.askLocation, true);
  await handleAutos(msg({ from: D1, kind: "location", loc: { lat: 18.4, lng: 79.1 } }), "en", f.ops);
  assertEquals(f.calls.includes(`loc:${D1}`), true);
  const re = await handleAutos(msg({ text: "KA_RETRY" }), "en", f.ops);
  assertEquals(re!.slice(1).map((o) => o.to), [D1]);
});

Deno.test("not a driver: Go online is refused; unrelated words pass through", async () => {
  const f = fake();
  const r = await handleAutos(msg({ text: "KA_ON" }), "en", f.ops);
  assert(r?.[0]?.text?.includes("not registered as a driver"));
  assertEquals(await handleAutos(msg({ text: "SEVA" }), "en", f.ops), undefined);
  assertEquals(villageOf("hi"), null);
  assertEquals(villageOf("3"), null);
  assertEquals(villageOf("Algunur"), "Algunur");
});

Deno.test("timer news: NO_AUTO has Try again; app-accepted ride keeps the PIN, no driver phone number, no fares", () => {
  const base = { ride_id: "r", phone: P, ride_code: "4821", destination_name: null, driver_name: "Ravi", driver_name_te: null, auto_number: "TS02", driver_phone: D1 };
  const no = newsOut({ ...base, event: "NO_AUTO" });
  assertEquals(ids(no[0]), ["KA_RETRY", "KA_CANCEL"]);
  const c = newsOut({ ...base, event: "CONFIRMED" });
  assert(c[0]!.text!.includes("4 8 2 1"));
  assert(!c.some((o) => o.contact), "no contact card to the passenger");
  assert(!c[0]!.text!.includes(`+${D1}`), "the passenger is never given the driver's phone number");
  assert(!JSON.stringify([no, c]).includes("₹"));
});

Deno.test("Meta bodies: buttons (≤3), contact card, location", () => {
  // deno-lint-ignore no-explicit-any
  const b = outBody({ text: "hi", buttons: [{ id: "A", title: "1" }, { id: "B", title: "2" }, { id: "C", title: "3" }, { id: "D", title: "4" }] }, P) as any;
  assertEquals(b.interactive.type, "button");
  assertEquals(b.interactive.action.buttons.length, 3);
  // deno-lint-ignore no-explicit-any
  const c = outBody({ contact: { name: "Ravi", phone: D1 } }, P) as any;
  assertEquals(c.type, "contacts"); assertEquals(c.contacts[0].phones[0].wa_id, D1);
  // deno-lint-ignore no-explicit-any
  const l = outBody({ location: { lat: 18.4, lng: 79.1, name: "Pickup" } }, P) as any;
  assertEquals(l.type, "location");
});

Deno.test("every button title fits WhatsApp's 20-character limit", async () => {
  const outs: Out[] = [];
  for (const l of ["te", "en"] as const) {
    const f = fake();
    outs.push(...await menuFor(P, l, f.ops), ...await menuFor(D1, l, f.ops));
    for (const t of ["KA_BOOK", "KA_ON", "KA_OFF", "KA_CANCEL", "KA_MY"]) outs.push(...((await handleAutos(msg({ from: t === "KA_ON" || t === "KA_OFF" ? D1 : P, text: t }), l, f.ops)) ?? []));
    outs.push(...((await handleAutos(msg({ kind: "location", loc: { lat: 1, lng: 1 } }), l, f.ops)) ?? []));
    outs.push(...((await handleAutos(msg({ from: D2, text: `KA_ACC:${RID}` }), l, f.ops)) ?? []));
    outs.push(...((await handleAutos(msg({ from: D2, text: `KA_ARR:${RID}` }), l, f.ops)) ?? []));
  }
  outs.push(...newsOut({ ride_id: "r", phone: P, ride_code: "1", destination_name: null, driver_name: null, driver_name_te: null, auto_number: null, driver_phone: D1, event: "NO_AUTO" }));
  let n = 0;
  for (const o of outs) for (const b of o.buttons ?? []) { n++; assert(b.title.length <= 20, `${b.title} is ${b.title.length}`); }
  assert(n >= 10, `only ${n} buttons checked`);
});
