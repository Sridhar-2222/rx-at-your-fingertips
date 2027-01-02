// Writes the search files of Temple Circles from the state lists. Run after every build.py "state" command:
//   bun scripts/temple-bank/search.ts
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inDistrict, type BankRow, type BankState, type Popular } from "../../src/lib/temple-bank";
import { nameWords, type FindFile, type FindMeta } from "../../src/lib/temple-search";

const bank = join(import.meta.dir, "..", "..", "public", "temple-bank");
const read = <T>(p: string) => JSON.parse(readFileSync(join(bank, `${p}.json`), "utf8")) as T;
const files = new Map<string, FindFile>();
const last = new Map<string, number>();
const d: FindMeta["d"] = [];
const popular: Popular[] = [];
const m: FindMeta["m"] = {};
let id = 0;
for (const s of read<BankState[]>("states/index"))
  for (const x of s.d) {
    const rows = read<BankRow[]>(`states/${s.sl}/${x.sl}`);
    const group = (r: BankRow) => (r[6] ? 0 : inDistrict(r) ? r[7]! : [6, 4, 5, 7][r[5]]!);
    const count = [0, 1, 2, 3, 4, 5, 6].map((g) => rows.filter((r) => group(r) === g).length);
    if (rows.some((r, i) => i > 0 && group(r) < group(rows[i - 1]!)))
      throw new Error(`order of ${s.sl}/${x.sl}`);
    d.push([s.sl, x.sl, rows.length, count]);
    rows.slice(0, count[0]).forEach((r, i) => (m[r[6]!] = [s.sl, x.sl, i]));
    popular.push(
      ...rows.filter((r) => r[7] === 1 || r[7] === 2).map((r) => ({ st: s.sl, d: x.sl, r })),
    );
    for (const r of rows) {
      for (const w of nameWords(`${r[0]} ${r[1]} ${r[2]} ${r[3]} ${r[9] ?? ""}`)) {
        const key = w.slice(0, 2);
        const f = files.get(key) ?? files.set(key, Object.create(null) as FindFile).get(key)!;
        (f[w] ??= []).push(id - (last.get(w) ?? 0));
        last.set(w, id);
      }
      id++;
    }
  }
const out = join(bank, "find");
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
let size = 0;
for (const [k, f] of files) {
  const t = JSON.stringify(f);
  size += t.length;
  writeFileSync(join(out, `${k}.json`), `${t}\n`);
}
writeFileSync(
  join(out, "meta.json"),
  `${JSON.stringify({ k: [...files.keys()].sort(), d, m } satisfies FindMeta)}\n`,
);
writeFileSync(join(out, "popular.json"), `${JSON.stringify(popular)}\n`);
console.log(
  popular.length,
  "popular,",
  id,
  "temples,",
  files.size,
  "files,",
  Math.round(size / 1024),
  "KB",
);
