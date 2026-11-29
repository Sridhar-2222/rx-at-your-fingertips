// v28: during a ride, bot words owned by other services are not relayed to the passenger.
import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound } from "./bot.ts";
import { handleDriver, type DriverMe, type DriverOps } from "./drivers.ts";

function inRide() {
  const said: string[] = [];
  const me: DriverMe = { name: "Owner test", status: "BUSY", online: false, offer: null,
    ride: { ride_id: "721e7ee2-c4c7-49e5-a65f-4a6edddc1e19", passenger_phone: "919811111111", destination_name: null, pickup_place: null,
      arrived: false, started: false, pickup_lat: 18.44, pickup_lng: 79.13 } };
  const no = async () => ({ ok: true });
  const ops: DriverOps = { async me() { return me; }, loc: async () => ({ ok: true }), off: no, accept: async () => ({ ok: true }), skip: no,
    arrived: no, start: async () => ({ ok: true }), done: async () => ({ ok: true }), async say(_n, b) { said.push(b); return { ok: true }; } };
  return { ops, said };
}
const msg = (text: string): Inbound => ({ id: "m", from: "919800000001", text, kind: "text", phoneNumberId: "pid" });

Deno.test("v28: HEALTH JOBS and other service words are not relayed during a ride", async () => {
  for (const t of ["Health jobs", "HEALTH JOBS", "resume", "హెల్త్ జాబ్స్", "JOBS", "Job", "ఉద్యోగం", "JOBS LOGIN 123456", "help", "UNDO", "తీసేయి", "my papers", "hi"]) {
    const { ops, said } = inRide();
    assertEquals(await handleDriver(msg(t), "en", ops), undefined, t);
    assertEquals(said, [], t);
  }
});

Deno.test("v28: ordinary words during a ride still reach the passenger", async () => {
  const { ops, said } = inRide();
  const out = await handleDriver(msg("coming in 5 minutes"), "en", ops);
  assert(out !== undefined);
  assertEquals(said, ["coming in 5 minutes"]);
});
