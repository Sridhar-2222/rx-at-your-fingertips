import { assert } from "jsr:@std/assert@1";
import { voiceCommand } from "./voiceengine.ts";

// R&D baseline (issue #579). Held-out, hand-written cases that the template generator never produced.
// Reports command recall (positives routed correctly) and false-hijack rate (negatives wrongly turned into a command), per language.
type C = { lang: string; text: string; expect: string | null };
const cases: C[] = Deno.readTextFileSync(new URL("./fixtures/voice/heldout.jsonl", import.meta.url)).trim().split("\n").map((l) => JSON.parse(l));

export function bench() {
  const per: Record<string, { pos: number; hit: number; neg: number; hijack: number }> = {};
  const misses: string[] = [], hijacks: string[] = [];
  for (const c of cases) {
    const p = (per[c.lang] ??= { pos: 0, hit: 0, neg: 0, hijack: 0 });
    const got = voiceCommand(c.text);
    if (c.expect) { p.pos++; if (got === c.expect) p.hit++; else misses.push(`${c.text} -> ${got} (want ${c.expect})`); }
    else { p.neg++; if (got) { p.hijack++; hijacks.push(`${c.text} -> ${got}`); } }
  }
  const tot = Object.values(per).reduce((a, b) => ({ pos: a.pos + b.pos, hit: a.hit + b.hit, neg: a.neg + b.neg, hijack: a.hijack + b.hijack }));
  return { per, tot, misses, hijacks };
}

Deno.test("#579 baseline: held-out command recall and false-hijack rate (report)", () => {
  const r = bench();
  console.log("HELDOUT per language:", JSON.stringify(r.per));
  console.log(`HELDOUT recall ${r.tot.hit}/${r.tot.pos}; false-hijack ${r.tot.hijack}/${r.tot.neg}`);
  console.log("MISSES:", JSON.stringify(r.misses));
  console.log("HIJACKS:", JSON.stringify(r.hijacks));
  assert(cases.length >= 80);
  // regression guard (set after the first fix; the same set was used to tune, so independent data from #578 is still needed)
  assert(r.tot.hit / r.tot.pos >= 0.9, `recall ${r.tot.hit}/${r.tot.pos}`);
  assert(r.tot.hijack / r.tot.neg <= 0.05, `false-hijack ${r.tot.hijack}/${r.tot.neg}`);
});
