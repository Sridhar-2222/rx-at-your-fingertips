import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { BankRow, BankState, BankTemple } from "./temple-bank";
import {
  findAll,
  findMain,
  nameWords,
  plain,
  type FindFile,
  type FindMeta,
  type Scope,
} from "./temple-search";

const root = join(import.meta.dir, "..", "..", "public", "temple-bank");
const read = <T>(p: string) => JSON.parse(readFileSync(join(root, `${p}.json`), "utf8")) as T;
const meta = read<FindMeta>("find/meta");
const states = read<BankState[]>("states/index");
const temples = read<BankTemple[]>("temples");
const loaded: string[] = [];
const find = (q: string, s: Scope = {}) =>
  findAll(q, s, meta, states, async (k) => {
    loaded.push(k);
    return read<FindFile>(`find/${k}`);
  });
const rowOf = (h: { st: string; d: string; row: number }) =>
  read<BankRow[]>(`states/${h.st}/${h.d}`)[h.row]!;

describe("one spelling for Telugu and English", () => {
  it("meets for names people write in many ways", () => {
    for (const same of [
      ["మానసా దేవి", "Manasa devi", "Maanasa Devi", "మనసా దేవి"],
      ["లక్ష్మీ నరసింహ", "Laxmi Narasimha", "Lakshmi Narasimha"],
      ["వెంకటేశ్వర", "Venkateswara", "Venkateshwara"],
      ["ఎల్లమ్మ", "Yellamma", "Ellamma"],
      ["ఆంజనేయ స్వామి", "Anjaneya Swamy", "Anjaneya Swami"],
      ["శివ", "Shiva", "Siva"],
    ])
      expect(new Set(same.map((x) => plain(x).join(" "))).size).toBe(1);
  });
  it("leaves out words that every temple has", () =>
    expect(nameWords("Sri Hanuman Temple గుడి ఆలయం")).toEqual(["hanuman"]));
});

describe("search files", () => {
  it("match the state lists line by line in number and order", () => {
    expect(meta.d.map((d) => `${d[0]}/${d[1]}/${d[2]}`)).toEqual(
      states.flatMap((s) => s.d.map((d) => `${s.sl}/${d.sl}/${d.n}`)),
    );
    for (const [st, d, n, main, checked] of meta.d) {
      const rows = read<BankRow[]>(`states/${st}/${d}`);
      expect(rows.length).toBe(n);
      expect(rows.filter((r) => r[6]).length).toBe(main);
      expect(rows.filter((r) => !r[6] && r[5]).length).toBe(checked);
    }
  });
  it("has every file it names and none over 300 KB", () => {
    for (const k of meta.k) expect(existsSync(join(root, "find", `${k}.json`))).toBe(true);
    for (const f of readdirSync(join(root, "find")))
      expect(readFileSync(join(root, "find", f)).length).toBeLessThan(300_000);
  });
  it("finds the same lines as reading every list of a state", async () => {
    for (const q of ["Manasa devi", "పోచమ్మ", "Jagannath"]) {
      const words = nameWords(q);
      let n = 0;
      for (const s of states.filter((x) => x.sl === "telangana"))
        for (const d of s.d) {
          const place = [...plain(`${d.en} ${d.te}`), ...plain(`${s.en} ${s.te}`)];
          for (const r of read<BankRow[]>(`states/${s.sl}/${d.sl}`))
            if (!r[6]) {
              const own = nameWords(`${r[0]} ${r[1]} ${r[2]} ${r[3]}`);
              if (
                words.every(
                  (w) =>
                    own.some((x) => x.startsWith(w) || x === w.replace(/a$/, "")) ||
                    place.some((x) => x.startsWith(w)),
                )
              )
                n++;
            }
        }
      expect((await find(q, { st: "telangana" })).total).toBe(n);
    }
  });
});

describe("search", () => {
  it("finds what the owner looked for: Manasa devi near Karimnagar", async () => {
    const r = await find("Manasa devi");
    expect(r.hits.some((h) => h.d === "karimnagar" && /Manasa/.test(rowOf(h)[1]))).toBe(true);
    expect(r.by.reduce((n, b) => n + b.n, 0)).toBe(r.total);
  });
  it("keeps to the chosen state and district", async () => {
    const all = await find("hanuman");
    const st = await find("hanuman", { st: "telangana" });
    const d = await find("hanuman", { st: "telangana", d: "karimnagar" });
    expect(all.total).toBeGreaterThan(st.total);
    expect(st.total).toBeGreaterThan(d.total);
    expect(st.hits.every((h) => h.st === "telangana")).toBe(true);
    expect(d.hits.every((h) => h.d === "karimnagar")).toBe(true);
  });
  it("takes a place as one of the words", async () => {
    const r = await find("hanuman karimnagar");
    expect(r.total).toBeGreaterThan(0);
    const [, , lines, main] = meta.d.find((d) => d[1] === "karimnagar")!;
    expect((await find("కరీంనగర్")).total).toBeGreaterThanOrEqual(lines - main);
  });
  it("loads only the files of the words", async () => {
    loaded.length = 0;
    await find("kondagattu");
    expect(loaded).toEqual(["ko"]);
  });
  it("puts checked lines first and never lists a main temple twice", async () => {
    const r = await find("jagannath", { st: "odisha", d: "puri" });
    const rows = r.hits.map(rowOf);
    expect(rows.every((x) => !x[6])).toBe(true);
    expect(rows.map((x) => x[5])).toEqual(rows.map((x) => x[5]).sort((a, b) => b - a));
  });
  it("finds main temples by either language, the name itself first", () => {
    for (const q of ["కొండగట్టు", "kondagattu"])
      expect(findMain(temples, q, {})[0]?.n).toContain("Kondagattu");
    expect(findMain(temples, "kondagattu", { st: "odisha" })).toEqual([]);
    expect(findMain(temples, "temple", {})).toEqual([]);
  });
});
