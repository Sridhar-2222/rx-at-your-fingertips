import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { handleCare, parseCare, pickDistrict, topHospitals, type CareOps, type Hospital } from "./care.ts";
import type { Inbound } from "./bot.ts";

const msg = (text: string): Inbound => ({ id: "x", from: "919000000001", text, kind: "text", phoneNumberId: null });
const H = (name: string, type: string, phone: string | null, town = "Town"): Hospital => ({ hospital_name: name, city_or_mandal: town, district: "Karimnagar", contact_number: phone, facility_type: type });
const say = (r: { text?: string }[] | undefined) => (r ?? []).map((x) => x.text ?? "").join("\n");

Deno.test("care: words — HOSPITALS / 108 / ambulance with or without a place; bare 'hospital' is the role menu", () => {
  assertEquals(parseCare("HOSPITALS"), { place: null });
  assertEquals(parseCare("108"), { place: null });
  assertEquals(parseCare("ambulance  Karim nagar"), { place: "Karim nagar" });
  assertEquals(parseCare("ఆసుపత్రులు కరీంనగర్"), { place: "కరీంనగర్" });
  assertEquals(parseCare("hospital"), null);
  assertEquals(parseCare("7"), null); // a number may belong to another step
  assertEquals(parseCare("hello"), null);
});

Deno.test("care: district picked by name or first letters", () => {
  const ds = ["Karimnagar", "Hyderabad", "Rajanna Sircilla"];
  assertEquals(pickDistrict("karimnagar", ds), "Karimnagar");
  assertEquals(pickDistrict("hyder", ds), "Hyderabad");
  assertEquals(pickDistrict("sircilla town", ds), "Rajanna Sircilla");
  assertEquals(pickDistrict("Vemulawada", ds), null);
});

Deno.test("care: phone needed, government first, duplicates once, at most 8", () => {
  const rows = [H("Zed Nursing", "Nursing Home", "1"), H("Gov GH", "Government Hospital", "2"), H("No Phone", "Hospital", null), H("Gov GH", "Government Hospital", "2"),
    ...Array.from({ length: 10 }, (_, i) => H(`Hosp ${i}`, "Hospital", `9${i}`))];
  const top = topHospitals(rows);
  assertEquals(top.length, 8);
  assertEquals(top[0]!.hospital_name, "Gov GH");
  assert(!top.some((r) => r.hospital_name === "No Phone"));
});

Deno.test("care: bare word → emergency numbers and how to ask; with a place → the list, never a page link", async () => {
  const asked: [string | null, string | null][] = [];
  const ops: CareOps = { async districts() { return ["Karimnagar"]; }, async hospitals(d, t) { asked.push([d, t]); return [H("Gov GH", "Government Hospital", "0878-2244")]; } };
  const a = say(await handleCare(msg("108"), "en", ops));
  assertStringIncludes(a, "108 — ambulance"); assertStringIncludes(a, "HOSPITALS Karimnagar");
  const b = say(await handleCare(msg("HOSPITALS karimnagar"), "te", ops));
  assertStringIncludes(b, "Gov GH"); assertStringIncludes(b, "0878-2244");
  const c = say(await handleCare(msg("HOSPITALS Vemulawada"), "en", ops));
  assertEquals(asked, [["Karimnagar", null], [null, "Vemulawada"]]);
  for (const t of [a, b, c]) assert(!/http|page|పేజీ|medicin|tablet|మందు/i.test(t), t);
  const failing: CareOps = { async districts() { throw new Error("down"); }, async hospitals() { return []; } };
  assertStringIncludes(say(await handleCare(msg("HOSPITALS Karimnagar"), "en", failing)), "108");
});
