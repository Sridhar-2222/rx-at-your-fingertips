import { mapLocalOcrToCapture, mergeProductParses } from "../../src/lib/chemist-photo-ocr";
const B = import.meta.dir;
const truth = await Bun.file(`${B}/truth.json`).json(); const reads: any[] = await Bun.file(`${B}/reads.json`).json();
const norm = (s: any) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const FIELDS = ["product_name", "batch", "expiry_date", "mrp", "pack"];
const verdict = (f: string, fs: any, t: any) => { const v = f === "product_name" ? [fs.product_name, fs.strength].filter(Boolean).join(" ") || null : fs[f];
  if (v == null || v === "") return "empty"; if (f === "product_name") return norm(v).includes(norm(t.name)) ? "ok" : "wrong";
  if (f === "batch") return norm(v) === norm(t.batch) ? "ok" : "wrong"; if (f === "expiry_date") return v === t.exp_iso ? "ok" : "wrong";
  if (f === "mrp") return Number(v) === Number(t.mrp) ? "ok" : "wrong"; return String(v).match(/\d+/)?.[0] === t.pack.match(/\d+/)?.[0] ? "ok" : "wrong"; };
const pg = (side: string, r: any) => ({ side, name: side, type: "image/jpeg", path: side, size: 1, text: r.text, confidence: r.conf });
const conds = [...new Set(reads.map((r) => r.cond))]; let second = 0;
const run = (mode: string) => { const tot: any = { ok: 0, wrong: 0, empty: 0 }; const per: any = {};
  for (const c of conds) { per[c] = 0; for (let i = 0; i < truth.length; i++) {
    const get = (v: string) => mapLocalOcrToCapture("product", ["front", "back"].map((s) => pg(s, reads.find((x) => x.item === i && x.cond === c && x.side === s).reads[v])) as any);
    let res = get(mode === "today" ? "baseline" : "enhanced");
    if (mode === "shipped" && res.unclear.length) { second++; res = mergeProductParses(res, get("baseline")); }
    for (const f of FIELDS) { const v = verdict(f, res.fields, truth[i]); tot[v]++; if (v === "ok") per[c]++; } } }
  return { tot, per }; };
const a = run("today"), b = run("shipped");
console.log("condition".padEnd(12), "today".padStart(7), "shipped".padStart(9)); for (const c of conds) console.log(c.padEnd(12), String(a.per[c]).padStart(7), String(b.per[c]).padStart(9));
console.log("TOTAL ok".padEnd(12), String(a.tot.ok).padStart(7), String(b.tot.ok).padStart(9)); console.log("wrong".padEnd(12), String(a.tot.wrong).padStart(7), String(b.tot.wrong).padStart(9)); console.log("empty".padEnd(12), String(a.tot.empty).padStart(7), String(b.tot.empty).padStart(9));
console.log(`second (original-photo) reading needed for ${second} of ${truth.length * conds.length} products`);
