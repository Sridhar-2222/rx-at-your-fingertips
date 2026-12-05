import { assertEquals, assert } from "jsr:@std/assert@1";
import type { Inbound } from "./bot.ts";
import { outBody, parsePayload } from "./bot.ts";
import { freePlace, oneLinePlace, passengerHome, handleAutos, matchPlace, newsText, PAGE_URL, POSTER_URL, type AutoOps, type Ride } from "./autos.ts";

function fake() {
  const rides: (Ride & { phone: string })[] = [];
  const calls: string[] = [];
  const ops: AutoOps = {
    async awaiting(n) { return rides.find((r) => r.phone === n && r.status === "AWAITING_LOCATION") ?? null; },
    async open(n) { return rides.find((r) => r.phone === n && (r.status === "SEARCHING" || r.status === "CONFIRMED")) ?? null; },
    async book(n, _s, place) {
      rides.forEach((r) => { if (r.phone === n && r.status === "AWAITING_LOCATION") r.status = "CANCELLED"; });
      const r = { id: "r" + (rides.length + 1), phone: n, status: "AWAITING_LOCATION", destination_name: place, ride_code: "4821" };
      rides.push(r); calls.push(`book:${place}`); return r;
    },
    async setPlace(id, place) { const r = rides.find((x) => x.id === id)!; r.destination_name = place; calls.push(`place:${place}`); return r; },
    async search(id) { const r = rides.find((x) => x.id === id)!; r.status = "SEARCHING"; calls.push("search"); return 2; },
    async radiusKm() { return 6; },
    async fromPlace(id, place) { const r = rides.find((x) => x.id === id)!; r.status = "SEARCHING"; calls.push(`from:${place}`); return 1; },
    async cancel(n) { const r = rides.find((x) => x.phone === n && x.status !== "CANCELLED"); if (r) r.status = "CANCELLED"; return !!r; },
    async hear() { return "బస్ స్టాండ్ కి వెళ్ళాలి"; },
    async say(_n, body) { calls.push(`say:${body}`); return { ok: true }; },
    async register(_n, name) { calls.push(`register:${name}`); return { ok: true, code: "123456", new: true }; },
  };
  return { ops, rides, calls };
}
const msg = (o: Partial<Inbound>): Inbound => ({ id: "m", from: "918008365262", text: "", kind: "text", phoneNumberId: "pid", ...o });

Deno.test("AUTO → places → number → location button → search", async () => {
  const { ops, calls } = fake();
  const a = await handleAutos(msg({ text: "AUTO" }), "te", ops);
  assert(a?.[0]?.image?.caption?.includes("ఎక్కడికి వెళ్ళాలి"));
  const b = await handleAutos(msg({ text: "3" }), "te", ops);
  assertEquals(b?.[0]?.askLocation, true);
  assert(b?.[0]?.text?.includes("బస్ స్టాండ్"));
  const c = await handleAutos(msg({ kind: "location", loc: { lat: 18.43, lng: 79.12 } }), "te", ops);
  assert(c?.[0]?.text?.includes("2 ఆటోలకు"));
  assertEquals(calls, ["book:null", "place:BUS_STAND", "search"]);
});

Deno.test("voice note books straight to the location step", async () => {
  const { ops, calls } = fake();
  const r = await handleAutos(msg({ kind: "audio", media: { id: "aud1", mime: "audio/ogg", filename: null } }), "en", ops);
  assertEquals(r?.[0]?.askLocation, true);
  assertEquals(calls, ["book:BUS_STAND"]);
});

Deno.test("one message with auto + place", async () => {
  const { ops, calls } = fake();
  const r = await handleAutos(msg({ text: "కమాన్ కి ఆటో కావాలి" }), "te", ops);
  assertEquals(r?.[0]?.askLocation, true);
  assertEquals(calls, ["book:KAMAN"]);
});

Deno.test("other messages are left to shops / seva / menu", async () => {
  const { ops } = fake();
  for (const t of ["hi", "SHOP", "2", "Sai Auto Parts", "8"]) assertEquals(await handleAutos(msg({ text: t }), "te", ops), undefined, t);
  assertEquals(await handleAutos(msg({ kind: "image", media: { id: "x", mime: "image/jpeg", filename: null } }), "te", ops), undefined);
});

Deno.test("cancel only when there is a ride", async () => {
  const { ops } = fake();
  assertEquals(await handleAutos(msg({ text: "రద్దు" }), "te", ops), undefined);
  await handleAutos(msg({ text: "AUTO" }), "te", ops);
  const r = await handleAutos(msg({ text: "రద్దు" }), "te", ops);
  assert(r?.[0]?.text?.includes("రద్దు చేశాము"));
});

Deno.test("pickup by place number, no location needed", async () => {
  const { ops, calls } = fake();
  await handleAutos(msg({ text: "AUTO" }), "te", ops);
  const b = await handleAutos(msg({ text: "5" }), "te", ops);
  assert(b?.[0]?.askLocation && b[0].text?.includes("Send location"));
  const c = await handleAutos(msg({ text: "3" }), "te", ops);
  assert(c?.[0]?.text?.includes("1 ఆటోలకు"));
  assertEquals(calls, ["book:null", "place:KAMAN", "from:BUS_STAND"]);
});

Deno.test("no auto nearby says the live distance", async () => {
  const { ops } = fake();
  ops.search = async () => 0;
  await handleAutos(msg({ text: "AUTO" }), "en", ops);
  await handleAutos(msg({ text: "5" }), "en", ops);
  const r = await handleAutos(msg({ kind: "location", loc: { lat: 18.43, lng: 79.12 } }), "en", ops);
  assert(r?.[0]?.text?.includes("within 6 km"));
});

Deno.test("place matching and news text", () => {
  assertEquals(matchPlace("సివిల్ హాస్పిటల్ కి"), "CIVIL_HOSPITAL");
  assertEquals(matchPlace("husnabad"), "HUSNABAD");
  assertEquals(matchPlace("hello"), null);
  const t = newsText({ ride_id: "r", phone: "91", event: "CONFIRMED", ride_code: "4821", destination_name: "KAMAN", driver_name: "Sai", driver_name_te: null, auto_number: "TS02TEST01", driver_phone: "919885035970" })!;
  assert(t.includes("4 8 2 1") && t.includes("TS02TEST01") && t.includes("+919885035970"));
  assertEquals(newsText({ ride_id: "r", phone: "91", event: "WEIRD", ride_code: "1", destination_name: null, driver_name: null, driver_name_te: null, auto_number: null, driver_phone: null }), null);
});

Deno.test("bot.ts: location pins, voice notes and the Send-location button", () => {
  const p = { entry: [{ changes: [{ value: { metadata: { phone_number_id: "pid" }, messages: [
    { id: "a", from: "918008365262", type: "location", location: { latitude: 18.43, longitude: 79.12 } },
    { id: "b", from: "918008365262", type: "audio", audio: { id: "aud1", mime_type: "audio/ogg; codecs=opus" } },
    { id: "c", from: "918008365262", type: "location", location: { latitude: 999, longitude: 1 } },
  ] } }] }] };
  const { messages } = parsePayload(p);
  assertEquals(messages[0]!.loc, { lat: 18.43, lng: 79.12 });
  assertEquals(messages[1]!.media?.id, "aud1");
  assertEquals(messages[2]!.loc, undefined);
  const body = outBody({ text: "hi", askLocation: true }, "918008365262") as Record<string, any>;
  assertEquals(body.interactive.type, "location_request_message");
});

Deno.test("v17: during a confirmed ride, 1–5 and own words go to the driver; menu words and other numbers do not", async () => {
  const { ops, rides, calls } = fake();
  rides.push({ id: "c1", phone: "918008365262", status: "CONFIRMED", destination_name: "KAMAN", ride_code: "4821" });
  const a = await handleAutos(msg({ text: "1" }), "te", ops);
  assert(a?.[0]?.text?.includes("డ్రైవర్‌కి పంపాం"));
  const b = await handleAutos(msg({ text: "SBI ATM దగ్గర ఉన్నాను" }), "en", ops);
  assert(b?.[0]?.text?.includes("Sent to your driver"));
  assertEquals(await handleAutos(msg({ text: "0" }), "te", ops), undefined);
  assertEquals(await handleAutos(msg({ text: "8" }), "te", ops), undefined);
  assertEquals(calls, ["say:నేను కింద / బయట ఉన్నాను · I'm downstairs / outside", "say:SBI ATM దగ్గర ఉన్నాను"]);
});

Deno.test("v17: no ride → words are not relayed", async () => {
  const { ops, calls } = fake();
  assertEquals(await handleAutos(msg({ text: "నేను కింద ఉన్నాను" }), "te", ops), undefined);
  assertEquals(calls.filter((c) => c.startsWith("say:")), []);
});

Deno.test("v17: REGISTER gives the app code; the name comes from the message or the WhatsApp profile", async () => {
  const { ops, calls } = fake();
  const a = await handleAutos(msg({ text: "REGISTER Ravi", name: "Profile" }), "en", ops);
  assert(a?.[0]?.text?.includes("123456") && a[0].text.includes("8008365262"));
  await handleAutos(msg({ text: "register", name: "Profile" }), "en", ops);
  assertEquals(calls, ["register:Ravi", "register:Profile"]);
});

Deno.test("v39: passenger messages stay short — at most two lines, no lists", async () => {
  const base = { ride_id: "r", phone: "91", ride_code: "4821", destination_name: "KAMAN", driver_name: "Sai", driver_name_te: null, auto_number: "TS02", driver_phone: "919" };
  for (const event of ["CONFIRMED", "ARRIVED", "STARTED", "COMPLETED", "NO_AUTO", "CANCELLED"]) {
    const t = newsText({ ...base, event })!;
    assert(t.split("\n").length <= 2 && !/\n\d – /.test(t), event);
  }
  assert(newsText({ ...base, event: "STARTED" })!.includes("Sai") && newsText({ ...base, event: "STARTED" })!.includes("TS02"));
  const { ops } = fake();
  for (const lang of ["te", "en"] as const) {
    const a = await handleAutos(msg({ text: "AUTO" }), lang, ops);
    assert(!(a?.[0]?.text ?? "").includes("\n"), `ask place is one line (${lang})`);
  }
});

Deno.test("v36b: ANY typed destination is taken in its own words (not only the 6 common places)", async () => {
  const { ops, calls, rides } = fake();
  await handleAutos(msg({ text: "AUTO" }), "en", ops);
  const r = await handleAutos(msg({ text: "Manakondur" }), "en", ops);
  assertEquals(r?.[0]?.askLocation, true);
  assert(r?.[0]?.text?.includes("Manakondur"), r?.[0]?.text);
  assertEquals(calls, ["book:null", "place:Manakondur"]);
  // A pickup place we have no map point for → asked for the location pin (works anywhere).
  const p = await handleAutos(msg({ text: "Rekurthi" }), "en", ops);
  assertEquals(p?.[0]?.askLocation, true);
  assert(p?.[0]?.text?.includes("Send location"));
  const c = await handleAutos(msg({ kind: "location", loc: { lat: 18.4, lng: 79.1 } }), "en", ops);
  assert(c?.[0]?.text?.includes("alerted 2"));
  assertEquals(rides[0]!.destination_name, "Manakondur");
});

Deno.test("v36b: Telugu filler words are trimmed; bot words never become a place", () => {
  assertEquals(freePlace("రేకుర్తి కి ఆటో కావాలి"), "రేకుర్తి");
  assertEquals(freePlace("to Jammikunta please"), "Jammikunta");
  for (const w of ["hi", "menu", "0", "JOBS", "SHOP", "12", "https://x.y", "a"]) assertEquals(freePlace(w), null, w);
});

Deno.test("v36b: Hi while the destination question waits goes back to the menu, not into a ride", async () => {
  const { ops, calls } = fake();
  await handleAutos(msg({ text: "AUTO" }), "en", ops);
  assertEquals(await handleAutos(msg({ text: "hi" }), "en", ops), undefined);
  assertEquals(calls, ["book:null"]);
});

Deno.test("v36b: an unrecognised voice note becomes the destination in its own words", async () => {
  const { ops, calls } = fake();
  ops.hear = async () => "మానకొండూరు";
  const r = await handleAutos(msg({ kind: "audio", media: { id: "a", mime: "audio/ogg", filename: null } }), "te", ops);
  assertEquals(r?.[0]?.askLocation, true);
  assertEquals(calls, ["book:మానకొండూరు"]);
});

Deno.test("v36c: one-line auto with ANY place goes straight to Send location", async () => {
  for (const [text, place] of [["auto to Manakondur", "Manakondur"], ["రేకుర్తి కి ఆటో కావాలి", "రేకుర్తి"], ["need an auto to Jammikunta please", "Jammikunta"], ["ఆటో వేములవాడ కి", "వేములవాడ"]] as const) {
    const { ops, calls } = fake();
    const r = await handleAutos(msg({ text }), "en", ops);
    assertEquals(r?.[0]?.askLocation, true, text);
    assertEquals(calls, [`book:${place}`], text);
  }
});

Deno.test("v36c: a shop name that only contains auto is not a ride", async () => {
  for (const text of ["Sri Auto Parts", "auto", "auto to hi", "auto to 12"]) assertEquals(oneLinePlace(text), null, text);
  const { ops, calls } = fake();
  assertEquals(await handleAutos(msg({ text: "Sri Auto Parts" }), "en", ops), undefined);
  assertEquals(calls, []);
});

Deno.test("v36d: a passenger (booked before) gets the auto question on Hi and books with just a place", async () => {
  const { ops, calls } = fake();
  ops.isPassenger = async () => true;
  const h = await passengerHome(msg({ text: "Hi" }), "en", ops);
  assertEquals(h, undefined);   // v61: Hi is the native list (homemenu.ts)
  const r = await passengerHome(msg({ text: "Kothirampur" }), "en", ops);
  assertEquals(r?.[0]?.askLocation, true);
  assertEquals(calls, ["book:KOTHIRAMPUR"]);
  const f = await passengerHome(msg({ text: "Manakondur" }), "en", ops);
  assertEquals(f?.[0]?.askLocation, true);
  assertEquals(calls.at(-1), "book:Manakondur");
});

Deno.test("v36d: 0, numbers, codes and other services are left to the menu; new numbers get the normal menu", async () => {
  const { ops, calls } = fake();
  ops.isPassenger = async () => true;
  for (const t of ["0", "menu", "2", "SAVE my note", "UETJ-9F6X", "JOBS", "SHOP", "MY PAPERS"]) {
    assertEquals(await passengerHome(msg({ text: t }), "en", ops), undefined, t);
  }
  ops.isPassenger = async () => false;
  assertEquals(await passengerHome(msg({ text: "Hi" }), "en", ops), undefined);
  assertEquals(await passengerHome(msg({ text: "Kothirampur" }), "en", ops), undefined);
  assertEquals(calls, []);
});

Deno.test("v36d: while a ride is searching, Hi and words are not turned into a new booking", async () => {
  const { ops, rides, calls } = fake();
  ops.isPassenger = async () => true;
  rides.push({ id: "r1", phone: "918008365262", status: "SEARCHING", destination_name: "KAMAN", ride_code: "1" });
  assertEquals(await passengerHome(msg({ text: "Hi" }), "en", ops), undefined);
  assertEquals(await passengerHome(msg({ text: "Rekurthi" }), "en", ops), undefined);
  assertEquals(calls, []);
});

Deno.test("v51 full screen: AUTO opens the booking page when it is switched on, else the chat question", async () => {
  const f = fake();
  f.ops.flowId = async (name) => (name === "auto_book" ? "1713851213765467" : null);
  const a = await handleAutos(msg({ text: "AUTO" }), "te", f.ops);
  assertEquals(a?.[0]?.flow?.id, "1713851213765467");
  assertEquals(a?.[0]?.flow?.token, "auto:book");
  assertEquals(a?.[0]?.flow?.screen, "BOOK");
  const body = outBody(a![0]!, "918008365262") as { type: string; interactive: { type: string; action: { parameters: { flow_cta: string; flow_action_payload: { screen: string; data: Record<string, unknown> } } } } };
  assertEquals(body.type, "interactive");
  assertEquals(body.interactive.type, "flow");
  assert(body.interactive.action.parameters.flow_cta.length <= 20);
  assertEquals(body.interactive.action.parameters.flow_action_payload.screen, "BOOK");
  assert(typeof body.interactive.action.parameters.flow_action_payload.data.note === "string");
  // switched off, or the lookup fails → the old chat question
  const g = fake();
  g.ops.flowId = async () => null;
  assert((await handleAutos(msg({ text: "AUTO" }), "te", g.ops))?.[0]?.image?.caption?.includes("ఎక్కడికి వెళ్ళాలి"));
  const h = fake();
  h.ops.flowId = async () => { throw new Error("db down"); };
  const x = await handleAutos(msg({ text: "AUTO" }), "te", h.ops);
  assertEquals(x?.[0]?.flow, undefined);
});

Deno.test("v51 full screen: the page's answer books like a typed place and asks for the location", async () => {
  const f = fake();
  const r = await handleAutos(msg({ kind: "interactive", text: "", flow: { token: "auto:book", data: { to: "బస్ స్టాండ్" } } }), "te", f.ops);
  assertEquals(r?.[0]?.askLocation, true);
  assert(r?.[0]?.text?.includes("బస్ స్టాండ్"));
  assertEquals(f.calls, ["book:BUS_STAND"]);
  // any village in the person's own words works too
  const g = fake();
  const v = await handleAutos(msg({ kind: "interactive", text: "", flow: { token: "auto:book", data: { to: "  రేకుర్తి  " } } }), "te", g.ops);
  assertEquals(v?.[0]?.askLocation, true);
  assert(v?.[0]?.text?.includes("రేకుర్తి"));
  // a ride already confirmed keeps its own reply; other screens' answers are not ours
  const c = fake();
  c.rides.push({ id: "r9", phone: "918008365262", status: "CONFIRMED", destination_name: "KAMAN", ride_code: "1" });
  assert((await handleAutos(msg({ kind: "interactive", text: "", flow: { token: "auto:book", data: { to: "కమాన్" } } }), "te", c.ops))?.[0]?.text?.includes("ఇప్పటికే బుక్"));
  assertEquals(await handleAutos(msg({ kind: "interactive", text: "", flow: { token: "td:reg", data: { name: "x" } } }), "te", fake().ops), undefined);
});

Deno.test("v51 full screen: a returning passenger's Hi no longer opens the page (v61 list)", async () => {
  const f = fake();
  f.ops.isPassenger = async () => true;
  f.ops.flowId = async () => "1713851213765467";
  const r = await passengerHome(msg({ text: "Hi" }), "te", f.ops);
  assertEquals(r, undefined);   // v61: Hi is the native list (homemenu.ts), not the auto page
});

Deno.test("v51c: AUTO sends the large poster (link, 4:5) with the question as its caption", async () => {
  const a = await handleAutos(msg({ text: "AUTO" }), "te", fake().ops);
  assert(a?.[0]?.image?.link?.startsWith("https://raw.githubusercontent.com/"));
  const body = outBody(a![0]!, "918008365262") as { type: string; image: { link: string; caption: string } };
  assertEquals(body.type, "image");
  assert(body.image.caption.includes("ఎక్కడికి"));
});

Deno.test("v56: 'Auto AI' / 'ఆటో AI' / 'auto friend' start a booking like AUTO", async () => {
  for (const word of ["Auto AI", "AUTO AI", "ఆటో AI", "auto friend"]) {
    const f = fake();
    const r = await handleAutos({ from: "919000000000", kind: "text", text: word } as Inbound, "te", f.ops);
    assert(r !== undefined, word);
  }
});

Deno.test("v56: with the auto_page switch on, AUTO sends a button that opens the booking page; off = poster", async () => {
  const on = fake();
  on.ops.flowId = async (name) => (name === "auto_page" ? "page" : null);
  const a = await handleAutos(msg({ text: "AUTO" }), "te", on.ops);
  assertEquals(a?.[0]?.cta?.url, PAGE_URL);
  assertEquals(a?.[0]?.cta?.button, "ఆటో బుక్");
  assert(!a?.[0]?.image);
  const body = outBody(a![0]!, "918008365262") as any;
  assertEquals(body.interactive.type, "cta_url");
  assertEquals(body.interactive.header.image.link, POSTER_URL);
  assertEquals(body.interactive.action.parameters.url, PAGE_URL);
  const off = fake();
  off.ops.flowId = async () => null;
  const b = await handleAutos(msg({ text: "AUTO" }), "te", off.ops);
  assert(b?.[0]?.image && !b?.[0]?.cta);
});

Deno.test("v56: the page's wa.me text 'PLACE కి ఆటో' books like a typed place", async () => {
  const { ops, calls } = fake();
  const r = await handleAutos(msg({ text: "రేకుర్తి కి ఆటో" }), "te", ops);
  assertEquals(r?.[0]?.askLocation, true);
  assertEquals(calls, ["book:రేకుర్తి"]);
});

Deno.test("v56: cta needs an https page link and a button label", () => {
  assertEquals(outBody({ text: "x", cta: { button: "Go", url: "http://x.test" } }, "918008365262"), null);
  assertEquals(outBody({ text: "x", cta: { button: " ", url: "https://x.test" } }, "918008365262"), null);
});

Deno.test("v80: brand and service words are never a destination", () => {
  for (const w of ["Bharose AI", "bharosa", "భరోసే AI", "Sanathana AI", "Bhakthula sthalam", "Games", "Ananda Vedika", "temple"]) assertEquals(freePlace(w), null, w);
  assertEquals(freePlace("Manakondur"), "Manakondur");
});
