import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanPhone, deviceKey, listingLabel, normalizeCode, other, parseCatalog } from "./seva";

describe("seva", () => {
  test("device key is made once and kept", () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const a = deviceKey(st);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(deviceKey(st)).toBe(a);
  });

  test("codes", () => {
    expect(normalizeCode("knr 4821")).toBe("KNR-4821");
    expect(normalizeCode("KNR-4821")).toBe("KNR-4821");
    expect(normalizeCode("4821")).toBe("KNR-4821");
    expect(normalizeCode("48")).toBe(null);
    expect(normalizeCode("ABC-4821")).toBe(null);
  });

  test("phones", () => {
    expect(cleanPhone("98765 43210")).toBe("9876543210");
    expect(cleanPhone("+91 98765-43210")).toBe("+919876543210");
    expect(cleanPhone("12345")).toBe(null);
  });

  test("catalog parsing and labels", () => {
    const kinds = parseCatalog([
      { id: "jobs", icon: "💼", en: "Jobs", te: "ఉద్యోగాలు", a_en: "Employer: hiring", a_te: "యజమాని", b_en: "Employee: want work", b_te: "ఉద్యోగి",
        items: [{ id: "driver", icon: "🚗", en: "Driver", te: "డ్రైవర్" }, null] },
      null, { nope: 1 },
    ]);
    expect(kinds.length).toBe(1);
    expect(kinds[0]!.items.length).toBe(1);
    expect(listingLabel("jobs:driver:a", kinds, false)).toBe("🚗 Driver · Employer: hiring");
    expect(listingLabel("jobs:driver:b", kinds, true)).toBe("🚗 డ్రైవర్ · ఉద్యోగి");
    expect(listingLabel("rent:room:a", kinds, false)).toBe("room · a");
    expect(other("a")).toBe("b");
    expect(parseCatalog("x")).toEqual([]);
  });

  test("seed catalog has no medicine", () => {
    const sql = readFileSync(new URL("../../supabase/migrations/20261123190000_seva_generic.sql", import.meta.url), "utf8");
    const seed = sql.slice(sql.indexOf("insert into public.seva_items"), sql.indexOf("on conflict do nothing;", sql.indexOf("insert into public.seva_items")));
    expect(seed.length).toBeGreaterThan(100);
    expect(seed).not.toMatch(/medic|pharma|drug|tablet/i);
  });
});
