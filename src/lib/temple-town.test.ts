import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inDistrict, type BankRow, type Cities } from "./temple-bank";
import {
  findTowns,
  inTown,
  townKey,
  townNames,
  townOrder,
  townsOf,
  wideCity,
  withWords,
} from "./temple-town";

const bank = join(import.meta.dir, "..", "..", "public", "temple-bank");
const read = <T>(p: string) => JSON.parse(readFileSync(join(bank, `${p}.json`), "utf8")) as T;
const district = (d: string) => read<BankRow[]>(`states/telangana/${d}`);
const names = (d: string, q: string) => findTowns(townsOf(district(d)), q).map((t) => t.name);

describe("my town", () => {
  it("is found in Telugu or English, also in another spelling", () => {
    expect(names("karimnagar", "చొప్పదండి")[0]).toBe("Choppadandi");
    expect(names("karimnagar", "chopadandi")[0]).toBe("Choppadandi");
    expect(names("rajanna-sircilla", "వేములవాడ")[0]).toBe("Vemulawada");
    expect(names("rajanna-sircilla", "Vemulwada")[0]).toBe("Vemulawada");
    expect(names("hyderabad", "హైదరాబాద్")[0]).toBe("Hyderabad");
    expect(names("karimnagar", "కరీంనగర్")[0]).toBe("Karimnagar");
    expect(names("karimnagar", "Upparapalli")[0]).toBe("Godisala"); // its other name
    expect(names("karimnagar", "qwrtpk")).toEqual([]);
  });
  it("reads every place in a long address, without roads and house numbers", () => {
    expect(townNames("49/1 Karl Marx Sarani, Ward 79, Kolkata")).toContain("Kolkata");
    expect(townNames("Bypass Rd, Bandher Par, Cooch Behar")).toEqual([
      "Bandher Par",
      "Cooch Behar",
    ]);
    expect(townNames("Gopalpoor (Gopalapuram)")).toEqual(["Gopalpoor", "Gopalapuram"]);
  });
  it("counts what its list shows, and a city that is a district has all of it", () => {
    for (const d of ["karimnagar", "jagtial", "warangal", "rajanna-sircilla"]) {
      const rows = district(d);
      for (const t of townsOf(rows).slice(0, 25)) {
        expect(rows.filter((r) => inTown(r, t.k) === 1).length).toBe(t.n);
        expect(rows.filter((r) => inTown(r, t.k) === 2).length).toBe(t.rest);
      }
    }
    const all = read<BankRow[]>("states/tamil-nadu/chennai");
    expect(townsOf(all, "Chennai")[0]!.n).toBe(all.length);
    expect(all.every((r) => inTown(r, townKey("Chennai"), townKey("Chennai")) === 1)).toBe(true);
  });
  it("puts the best known first, a city or village mark before no mark, doubtful last", () => {
    const row = (check: 0 | 1 | 2 | 3, reach: 0 | 1 | 2 | 3 | 4 | 5 = 0): BankRow => [
      "",
      "x",
      "",
      "",
      "",
      check,
      "",
      reach,
    ];
    const rows = [row(3), row(0), row(2), row(1), row(0, 5), row(0, 4), row(1, 3), row(0, 1)];
    expect([...rows].sort(townOrder)).toEqual([...rows].reverse());
    expect(rows.filter(inDistrict)).toHaveLength(2); // a city or village mark is not for the whole district
  });
  it("takes the checked city of a temple: Rekurthi is in Karimnagar, Hyderabad runs over four districts", () => {
    const here = district("karimnagar").filter((r) => inTown(r, townKey("Karimnagar")) === 1);
    expect(here).toHaveLength(33);
    expect(here.filter((r) => r[2] === "Rekurthi")).toHaveLength(2);
    expect(here.filter((r) => r[7])).toHaveLength(8);
    const wide = wideCity(read<Cities>("states/cities"), "telangana", townKey("Hyderabad"))!;
    const all = wide.d.flatMap(district).filter((r) => inTown(r, townKey("Hyderabad")) === 1);
    expect(all).toHaveLength(wide.n);
  });
  it("has no popular place where no source shows one: Huzurabad, Jammikunta", () => {
    for (const t of ["Huzurabad", "Jammikunta"]) {
      const here = district("karimnagar").filter((r) => inTown(r, townKey(t)) === 1);
      expect(here.length).toBeGreaterThan(3);
      expect(here.some((r) => r[7])).toBe(false);
    }
  });
  it("searches inside the town", () => {
    const here = district("rajanna-sircilla").filter((r) => inTown(r, townKey("Vemulawada")) === 1);
    expect(withWords(here, "రాజరాజేశ్వర").some((r) => r[6] === "TMP0005")).toBe(true);
    expect(withWords(here, "temple")).toHaveLength(here.length);
    expect(withWords(here, "qwrtpk")).toEqual([]);
  });
});
