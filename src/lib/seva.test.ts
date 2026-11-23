import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanPhone, deviceKey, MAX_OFFERS, normalizeCode, readyToOffer, SERVICES, toggleOffer } from "./seva";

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
    expect(readyToOffer(["tailor"], "9876543210")).toBe(true);
    expect(readyToOffer([], "9876543210")).toBe(false);
    expect(readyToOffer(["tailor"], "")).toBe(false);
  });

  test("offers toggle with a limit", () => {
    let l: string[] = [];
    for (const s of SERVICES) l = toggleOffer(l, s.id);
    expect(l.length).toBe(MAX_OFFERS);
    expect(toggleOffer(l, l[0]!)).not.toContain(l[0]);
  });

  test("service list matches the database CHECK and has no medicine", () => {
    const sql = readFileSync(new URL("../../supabase/migrations/20261123113814_seva_directory.sql", import.meta.url), "utf8");
    const m = sql.match(/offers <@ array\[([^\]]+)\]/);
    const ids = (m?.[1] ?? "").split(",").map((x) => x.trim().replace(/'/g, ""));
    expect(ids).toEqual(SERVICES.map((s) => s.id));
    expect(ids.join(" ")).not.toMatch(/medic|pharm|drug/);
  });
});
