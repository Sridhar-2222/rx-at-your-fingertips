import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { TITLES, VIEWS } from "./sanatana";
import {
  DHARMA_ROWS,
  TABS,
  bankAt,
  bankOfSite,
  bankSearch,
  findRows,
  photoPage,
  photoSrc,
  rowMapUrl,
  stateCards,
  tabsOf,
  type BankFact,
  type BankRow,
  type BankState,
  type BankTemple,
} from "./temple-bank";
import { findMain } from "./temple-search";

const dir = new URL("../../public/temple-bank/", import.meta.url).pathname;
const read = <T>(f: string) => JSON.parse(readFileSync(dir + f, "utf8")) as T;
const temples = read<BankTemple[]>("temples.json");
const facts = read<Record<string, BankFact[]>>("facts.json");
const states = read<BankState[]>("states/index.json");
const dharma = read<{ fest: { n: string; te: string; d: string }[]; life: BankFact[] }>("dharma.json");

describe("temple data bank files", () => {
  test("155 temples, each once, with a Telugu name and state", () => {
    expect(temples).toHaveLength(155);
    expect(new Set(temples.map((t) => t.id)).size).toBe(155);
    for (const t of temples) expect(t.te && t.st && t.sl).toBeTruthy();
  });
  test("a site place belongs to one temple only", () => {
    const ids = temples.flatMap((t) => t.site ?? []);
    expect(new Set(ids).size).toBe(ids.length);
    expect(bankOfSite(temples, "tk-vemulawada")?.id).toBe("TMP0005");
    expect(bankOfSite(temples, "tk-medaram")).toBeUndefined();
  });
  test("every photo has an author and a free licence, and no photo is used twice", () => {
    const ph = temples.flatMap((t) => (t.ph ? [t.ph] : []));
    expect(ph).toHaveLength(140);
    expect(new Set(ph.map((p) => p.file)).size).toBe(140);
    for (const p of ph) {
      expect(p.by.length).toBeGreaterThan(1);
      expect(p.lic).toMatch(/^(CC BY(-SA)? \d\.\d|CC0|Public domain|GPL|FAL|GODL-India)$/);
    }
  });
  test("facts belong to a temple, sit in a known tab and hold none of our working notes", () => {
    const ids = new Set(temples.map((t) => t.id));
    for (const [id, list] of Object.entries(facts)) {
      expect(ids.has(id)).toBe(true);
      for (const f of list) {
        expect(TABS.some((t) => t.id === f.b)).toBe(true);
        expect(f.x).not.toMatch(/\bpage\b|_Bank|Temple_Master|not found/i);
        if (f.u) expect(f.u).toMatch(/^https?:\/\/\S+$/);
      }
    }
    for (const t of temples) expect([t.t, t.p, t.k, t.d].join(" ")).not.toMatch(/\bpage\b|_Bank|\bcheck\b/i);
  });
  test("state lists: the index matches the files, and a line that is a main temple points at it", () => {
    const ids = new Set(temples.map((t) => t.id));
    const seen: string[] = [];
    for (const s of states) {
      expect(readdirSync(`${dir}states/${s.sl}`)).toHaveLength(s.d.length);
      let n = 0;
      for (const d of s.d) {
        expect(d.te).toBeTruthy();
        expect(existsSync(`${dir}states/${s.sl}/${d.sl}.json`)).toBe(true);
        const rows = read<BankRow[]>(`states/${s.sl}/${d.sl}.json`);
        expect(rows).toHaveLength(d.n);
        n += rows.length;
        for (const r of rows) {
          if (!(r[0] || r[1])) throw new Error(`no name in ${s.sl}/${d.sl}`);
          if (r[6]) seen.push(r[6]);
        }
      }
      expect(n).toBe(s.n);
    }
    expect(new Set(seen).size).toBe(seen.length);
    for (const id of seen) expect(ids.has(id)).toBe(true);
  });
  test("festivals have Telugu names and run in date order", () => {
    const at = dharma.fest.map((f) => {
      const m = f.d.match(/(\d+) (?:to \w+ \d+ )?(\w{3}) 2027/)!;
      return Date.parse(`${m[1]} ${m[2]} 2027`);
    });
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    for (const f of dharma.fest) expect(f.te).toBeTruthy();
  });
});

describe("temple data bank rules", () => {
  test("search by Telugu name, English name or town", () => {
    for (const q of ["వేములవాడ", "vemulawada", "Raja Rajeshwara"]) expect(findMain(temples, q, {}).map((t) => t.id)).toContain("TMP0005");
    expect(findMain(temples, "  ", {})).toEqual([]);
    const rows: BankRow[] = [["శివాలయం", "Shiva Temple", "Odela", "", "శివుడు", 0], ["", "Rama Temple", "Manthani", "", "", 1]];
    expect(findRows(rows, "odela")).toHaveLength(1);
    expect(findRows(rows, "")).toHaveLength(2);
  });
  test("only tabs with something to show", () => {
    const t = { id: "TMP1", n: "x", s: "", sl: "", st: "" } as BankTemple;
    expect(tabsOf(t, [])).toEqual([]);
    expect(tabsOf({ ...t, t: "6 AM" }, [{ b: "hist", t: "legend", x: "y" }]).map((x) => x.id)).toEqual(["travel", "hist"]);
  });
  test("a new state in the index shows with no code change, and no state shows twice", () => {
    const more = [...states, { sl: "goa", en: "Goa", te: "గోవా", n: 5, d: [] }, { sl: "ladakh", en: "Ladakh", te: "", n: 2, d: [] }];
    const cards = stateCards(more, temples);
    expect(new Set(cards.map((c) => c.sl)).size).toBe(cards.length);
    expect(cards.find((c) => c.sl === "goa")).toMatchObject({ n: 5, main: 3 });
    expect(cards.find((c) => c.sl === "ladakh")!.te).toBe("Ladakh");
  });
  test("the photo opens from Commons and its credit opens the photo's own page, never a search", () => {
    const p = { file: "A b, c (1).jpg", by: "x", lic: "CC0" };
    expect(photoSrc(p)).toBe("https://commons.wikimedia.org/wiki/Special:FilePath/A%20b%2C%20c%20(1).jpg?width=960");
    expect(photoPage(p)).toBe("https://commons.wikimedia.org/wiki/File:A_b%2C_c_(1).jpg");
    expect(rowMapUrl(["", "X Temple", "", "", "", 0], "Medak", "Telangana")).toContain("X%20Temple%2C%20Medak%2C%20Telangana");
  });
  test("the address keeps the place, and odd values are dropped", () => {
    const s = bankSearch("?t=abc&v=yatra&d=old", { st: "telangana", d: "medak" });
    expect(s).toBe("?t=abc&v=tbank&d=medak&st=telangana".replace("d=medak&st=telangana", "st=telangana&d=medak"));
    expect(bankAt(s)).toEqual({ st: "telangana", d: "medak", tb: null, tab: null });
    expect(bankAt("?st=../x&tb=TMP5&tab=zz")).toEqual({ st: null, d: null, tb: null, tab: null });
  });
  test("the new screens are known to the app", () => {
    for (const v of ["tbank", ...DHARMA_ROWS.map((r) => r.view)] as const) {
      expect(VIEWS).toContain(v);
      expect(TITLES[v]).toBeTruthy();
    }
  });
});
