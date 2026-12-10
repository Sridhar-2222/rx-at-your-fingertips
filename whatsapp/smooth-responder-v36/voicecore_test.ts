import { assert, assertEquals } from "jsr:@std/assert@1";
const assertThrows = (f: () => void) => { let t = false; try { f(); } catch { t = true; } assert(t, "expected a throw"); };
import { VoiceRegistry, routeVoice, scoped, type BusinessModule } from "./voicecore.ts";

// Test-only sample modules (NOT product modules): they exist to prove the core is reusable without rebuilding it.
const pharmacy: BusinessModule = { kind: "pharmacy", intents: [
  { id: "stock.ask", patterns: [/stock|స్టాక్|स्टॉक/u], audiences: ["staff", "owner"], write: false },
  { id: "order.place", patterns: [/order|ఆర్డర్|ऑर्डर/u], audiences: ["customer"], write: true, slots: ["medicine", "qty"] },
] };
const hotel: BusinessModule = { kind: "hotel", intents: [
  { id: "room.enquiry", patterns: [/room|రూమ్|कमरा/u], audiences: ["customer"], write: false },
  { id: "booking.cancel", patterns: [/cancel|రద్దు|रद्द/u], audiences: ["staff", "owner"], write: true },
] };

function reg() {
  const r = new VoiceRegistry();
  r.registerModule(pharmacy); r.registerModule(hotel);
  r.onboard({ id: "t-pharm", name: "Sai Medicals", module: "pharmacy", vocabulary: ["Dolo"], voiceEnabled: true });
  r.onboard({ id: "t-hotel", name: "Hotel Kaman", module: "hotel", vocabulary: ["Deluxe"], voiceEnabled: true });
  r.onboard({ id: "t-off", name: "Quiet Shop", module: "pharmacy", vocabulary: [], voiceEnabled: false });
  return r;
}
const A = (tenantId: string, audience: "customer" | "staff" | "owner") => ({ tenantId, number: "919000000001", audience });

Deno.test("#576 core: one engine, two business types, each only answers its own vocabulary", () => {
  const r = reg();
  assertEquals(routeVoice(r, A("t-pharm", "staff"), "stock of Dolo").kind, "intent");
  assertEquals(routeVoice(r, A("t-hotel", "customer"), "room available").kind, "intent");
  assertEquals(routeVoice(r, A("t-hotel", "staff"), "stock of Dolo"), { kind: "refused", why: "no_match" });
  assertEquals(routeVoice(r, A("t-pharm", "customer"), "room available"), { kind: "refused", why: "no_match" });
});

Deno.test("#576 core: customer enquiries and internal operations share the engine but not the permissions", () => {
  const r = reg();
  assertEquals(routeVoice(r, A("t-pharm", "customer"), "stock of Dolo"), { kind: "refused", why: "not_allowed" });
  assertEquals(routeVoice(r, A("t-pharm", "owner"), "stock of Dolo").kind, "intent");
  assertEquals(routeVoice(r, A("t-hotel", "customer"), "cancel booking"), { kind: "refused", why: "not_allowed" });
});

Deno.test("#576 core: writes never execute from speech; they return a read-back confirmation", () => {
  const r = reg();
  const x = routeVoice(r, A("t-pharm", "customer"), "order Dolo");
  assertEquals(x.kind, "confirm");
  assertEquals(routeVoice(r, A("t-hotel", "owner"), "cancel booking").kind, "confirm");
});

Deno.test("#576 core: common role/navigation commands work for every tenant and need no module", () => {
  const r = reg();
  assertEquals(routeVoice(r, A("t-hotel", "customer"), "ఉద్యోగం కావాలి"), { kind: "command", word: "JOBS" });
  assertEquals(routeVoice(r, A("t-pharm", "staff"), "menu"), { kind: "command", word: "0" });
  assertEquals(routeVoice(r, A("unknown", "customer"), "సనాతన AI"), { kind: "command", word: "SANATANA" });
});

Deno.test("#576 core: unknown tenant, voice switched off, secrets and onboarding rules", () => {
  const r = reg();
  assertEquals(routeVoice(r, A("nobody", "owner"), "stock"), { kind: "refused", why: "no_tenant" });
  assertEquals(routeVoice(r, A("t-off", "owner"), "stock"), { kind: "refused", why: "voice_off" });
  assertEquals(routeVoice(r, A("t-pharm", "owner"), "my OTP is 123456"), { kind: "refused", why: "sensitive" });
  assertThrows(() => r.onboard({ id: "x", name: "x", module: "restaurant", vocabulary: [], voiceEnabled: true }));
  r.registerModule({ kind: "restaurant", intents: [{ id: "menu.ask", patterns: [/menu|మెనూ/u], audiences: ["customer"], write: false }] });
  r.onboard({ id: "t-rest", name: "Biryani House", module: "restaurant", vocabulary: [], voiceEnabled: true });
  assertEquals(routeVoice(r, A("t-rest", "customer"), "the food menu please"), { kind: "intent", tenantId: "t-rest", intent: "menu.ask", write: false });
  assertThrows(() => r.registerModule(pharmacy));
});

Deno.test("#576 isolation: a tenant-scoped accessor never returns another tenant's records", () => {
  const store = new Map<string, string[]>();
  const a = scoped(store, "t-pharm"), b = scoped(store, "t-hotel");
  a.add("Dolo 10 strips"); b.add("Room 12");
  assertEquals(a.list(), ["Dolo 10 strips"]);
  assertEquals(b.list(), ["Room 12"]);
  const copy = a.list(); copy.push("tamper");
  assertEquals(a.list(), ["Dolo 10 strips"]);
  assertEquals(scoped(store, "t-other").list(), []);
  assert(!b.list().includes("Dolo 10 strips"));
});
