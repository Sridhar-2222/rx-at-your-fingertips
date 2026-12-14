import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { CHEM_AI_ROW, chemistAi as chemistAiNow, isChemAi, rxDesk as chemistAi, wantsChemAi, type ChemAiOps } from "./chemai.ts";
// v133: CHEMIST opens Bharose Pharma; these tests keep covering the Rx Desk reply (RX / RX DESK, and the rollback).
import { HOME_ROWS, homeMenu, WORK_ROWS } from "./homemenu.ts";
import type { ChemShop } from "./chemist.ts";

const base = "https://rx-fingertip.lovable.app";
function ops(o: { linked?: boolean; shops?: ChemShop[]; code?: string | null; busy?: boolean } = {}) {
  const asked: string[] = [];
  const x: ChemAiOps = {
    appBase: base,
    async linked() { return o.linked ?? true; },
    async shops() { return o.shops ?? []; },
    async goCode(_n, path) { asked.push(path); return o.code === undefined ? "abc123" : o.code; },
    async busy() { return o.busy ?? false; },
  };
  return { x, asked };
}
const shop = (role: string, kind: "chemist" | "distributor" = "chemist", name = "Sai Medicals"): ChemShop => ({ business_id: "b1", name, kind, role });

Deno.test("Hi list shows 👷 work first (v119, owner), 🙋 need a worker (v120), then 💊 Chemist AI, in Telugu and English, within WhatsApp limits", () => {
  assertEquals(Object.keys(HOME_ROWS)[0], "hm.r.worker");
  assertEquals(Object.keys(HOME_ROWS)[1], "hm.r.needworker");
  assertEquals(Object.keys(HOME_ROWS)[2], CHEM_AI_ROW);
  const te = homeMenu("te")[0]!.list!.rows;
  const en = homeMenu("en")[0]!.list!.rows;
  assertEquals(te[0]!.title, "👷 నాకు పని కావాలి");
  assertEquals(te[3]!.title, "🙋 పనివారు కావాలి"); // v132: 🏥 Hospital jobs sits right under 🎓 I want a job
  assertEquals(te[1]!.title, "🎓 ఉద్యోగం కావాలి"); // v125: work menu; Chemist AI stays in HOME_ROWS and its words
  assert(!te.some((r) => r.id === CHEM_AI_ROW));
  assert(te.length <= 10 && en.length <= 10);
  for (const r of [...te, ...en]) { assert(r.title.length <= 24); assert((r.description ?? "").length <= 72); }
  // existing roles are kept
  for (const id of ["hm.r.devotee", "hm.r.pujari", "hm.r.worker", "hm.r.employer", "hm.r.youth"]) assert(id in HOME_ROWS, id);
  assertEquals(en.map((r) => r.id), Object.keys(WORK_ROWS));
});

Deno.test("words in Telugu and English (typed or from a voice note) open Chemist AI; other text does not", () => {
  for (const w of [CHEM_AI_ROW, "Chemist", "CHEMIST AI", "medical shop", "Medical Shop.", "మెడికల్ షాప్", "కెమిస్ట్", "కెమిస్ట్ AI", "Rx Desk", "pharmacy", "chemist please", "మెడికల్ షాప్ కావాలి", "open rx desk", "I am a chemist"]) assert(isChemAi(w), w);
  for (const w of ["", "hi", "0", "2", "jobs", "pharmacist", "I need a chemist near the bus stand tomorrow", "chemist job in karimnagar", "dolo 650"]) assertEquals(isChemAi(w), false, w);
});

Deno.test("typed words wait for another open step; the row tap always opens", async () => {
  const busy = ops({ busy: true }).x;
  assertEquals(await wantsChemAi("9", "chemist", busy), false);
  assertEquals(await wantsChemAi("9", CHEM_AI_ROW, busy), true);
  assertEquals(await wantsChemAi("9", "chemist", ops().x), true);
});

Deno.test("owner of a linked medical shop gets a one-time signed-in link to Rx Desk", async () => {
  const { x, asked } = ops({ shops: [shop("owner")] });
  const out = await chemistAi("9", "en", x);
  assertEquals(asked, ["/rx-desk"]);
  assertEquals(out[0]!.cta!.url, `${base}/go/abc123`);
  assertStringIncludes(out[0]!.text!, "Sai Medicals — Owner");
  assertStringIncludes(out[0]!.text!, "TODAY, MONEY, DUES, STAFF");
  assert(out[0]!.cta!.button.length <= 20);
});

Deno.test("employee gets the same Rx Desk link and is told Employee (Rx Desk shows the staff home)", async () => {
  const out = await chemistAi("9", "te", ops({ shops: [shop("staff")] }).x);
  assertEquals(out[0]!.cta!.url, `${base}/go/abc123`);
  assertStringIncludes(out[0]!.text!, "ఉద్యోగి");
  assertEquals(out[0]!.text!.includes("TODAY"), false);
});

Deno.test("no link made → plain Rx Desk button; distributor-only accounts and unlinked numbers get the plain button + help", async () => {
  assertEquals((await chemistAi("9", "en", ops({ shops: [shop("owner")], code: null }).x))[0]!.cta!.url, `${base}/rx-desk`);
  const d = await chemistAi("9", "en", ops({ shops: [shop("owner", "distributor")] }).x);
  assertEquals(d[0]!.cta!.url, `${base}/rx-desk`);
  assertStringIncludes(d[0]!.text!, "no medical shop");
  const u = await chemistAi("9", "en", ops({ linked: false }).x);
  assertEquals(u[0]!.cta!.url, `${base}/rx-desk`);
  assertStringIncludes(u[0]!.text!, "/whatsapp-link");
});

Deno.test("rule 00: no medicine, order, bill or patient words in any Chemist AI reply", async () => {
  const outs = [
    ...(await chemistAi("9", "en", ops({ shops: [shop("owner")] }).x)), ...(await chemistAi("9", "te", ops({ shops: [shop("owner")] }).x)),
    ...(await chemistAi("9", "en", ops({ linked: false }).x)), ...(await chemistAi("9", "te", ops({ shops: [] }).x)),
  ];
  const all = outs.map((o) => o.text).join("\n");
  assertEquals(/medicine|tablet|order|bill|prescri|patient|మందు|ఆర్డర్|బిల్|రోగి/i.test(all), false, all);
});

Deno.test("v133: CHEMIST opens Bharose Pharma alone, never asks for an Rx Desk link", async () => {
  const o = ops({ shops: [shop("owner")] });
  const out = await chemistAiNow("9", "en", o.x);
  assertEquals(out.length, 1);
  assertEquals(out[0]!.cta!.url, "https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/");
  const all = out.map((x) => x.text).join("\n") + (await chemistAiNow("9", "te", o.x)).map((x) => x.text).join("\n");
  assertEquals(/medicine|tablet|order|bill|prescri|patient|మందు|ఆర్డర్|బిల్|రోగి/i.test(all), false, all);
});
