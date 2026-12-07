import { assertEquals } from "jsr:@std/assert@1";
import type { Inbound } from "./bot.ts";
import { handleHosp, NO_ID, parseReg, regReply, YES_ID, type HospOps, type Reg, type RegResult, type RegState } from "./hospital.ts";

const msg = (text: string): Inbound => ({ id: "w1", from: "919000000001", text, kind: "text", phoneNumberId: null });

function fake(result: RegResult = { code: "PA SRI", hospital: "Demo Hospital" }, other = false) {
  let st: RegState | null = null;
  const saved: Reg[] = [];
  const ops: HospOps = {
    async state() { return st; },
    async setState(_n, s) { if (other) return false; st = s; return true; },
    async clear() { st = null; },
    async register(_n, r) { saved.push(r); return result; },
  };
  return { ops, saved, get st() { return st; } };
}

Deno.test("parse: full line", () =>
  assertEquals(parseReg("REG Sridhar 55 Karimnagar 98765 43210"), { name: "Sridhar", age: 55, place: "Karimnagar", phone: "9876543210" }));
Deno.test("parse: two names and +91", () =>
  assertEquals(parseReg("reg Rajitha Renukunta 48 Karimnagar +91 9876543210"), { name: "Rajitha Renukunta", age: 48, place: "Karimnagar", phone: "9876543210" }));
Deno.test("parse: REGISTER is not REG", () => assertEquals(parseReg("REGISTER"), null));
Deno.test("parse: name only", () => assertEquals(parseReg("REG Lakshmi"), { name: "Lakshmi", age: null, place: "", phone: "" }));

Deno.test("REG alone shows how", async () => {
  const f = fake();
  const out = await handleHosp(msg("REG"), "en", f.ops);
  assertEquals(out?.[0]?.text?.includes("REG Name Age Place Phone"), true);
  assertEquals(f.st, null);
});

Deno.test("REG line asks for consent first; nothing saved yet", async () => {
  const f = fake();
  const out = await handleHosp(msg("REG Sridhar 55 Karimnagar 9876543210"), "en", f.ops);
  assertEquals(out?.[0]?.buttons?.map((b) => b.id), [YES_ID, NO_ID]);
  assertEquals(f.saved.length, 0);
  assertEquals(f.st?.r.name, "Sridhar");
});

Deno.test("patient agreed → saved with code", async () => {
  const f = fake();
  await handleHosp(msg("REG Sridhar 55 Karimnagar 9876543210"), "te", f.ops);
  const out = await handleHosp(msg(YES_ID), "te", f.ops);
  assertEquals(f.saved.length, 1);
  assertEquals(out?.[0]?.text?.includes("PA SRI"), true);
  assertEquals(out?.[0]?.text?.includes("Demo Hospital"), true);
  assertEquals(f.st, null);
});

Deno.test("cancel → nothing saved", async () => {
  const f = fake();
  await handleHosp(msg("REG Sridhar 55 Karimnagar"), "en", f.ops);
  const out = await handleHosp(msg(NO_ID), "en", f.ops);
  assertEquals(f.saved.length, 0);
  assertEquals(out?.[0]?.text?.includes("Nothing was saved"), true);
});

Deno.test("not staff → clear message", async () => {
  const f = fake("not_hospital_staff");
  await handleHosp(msg("REG Sridhar 55 Karimnagar"), "en", f.ops);
  const out = await handleHosp(msg("yes"), "en", f.ops);
  assertEquals(out?.[0]?.text?.includes("not staff"), true);
});

Deno.test("another step waiting is never replaced", async () => {
  const f = fake(undefined, true);
  const out = await handleHosp(msg("REG Sridhar 55 Karimnagar"), "en", f.ops);
  assertEquals(out?.[0]?.buttons, undefined);
  assertEquals(f.saved.length, 0);
});

Deno.test("other words pass through", async () => {
  const f = fake();
  assertEquals(await handleHosp(msg("hi"), "en", f.ops), undefined);
});

Deno.test("rule 00: no medicine words in replies", () => {
  const r = regReply({ name: "A", age: 40, place: "B", phone: "" }, "PA A", "H", "en") + regReply({ name: "A", age: 40, place: "B", phone: "" }, "PA A", "H", "te");
  assertEquals(/medicine|tablet|prescription|order|bill|payment|మందు|మాత్ర/i.test(r), false);
});
