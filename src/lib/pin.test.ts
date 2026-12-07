import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { pinOk, waNumber } from "./pin";
test("pin rules", () => { expect(pinOk("2580")).toBe(true); expect(pinOk("1234")).toBe(false); expect(pinOk("12a4")).toBe(false); expect(pinOk("12345")).toBe(false); });
test("numbers", () => { expect(waNumber("98765 43210")).toBe("919876543210"); expect(waNumber("+91 98765-43210")).toBe("919876543210"); expect(waNumber("123")).toBe(null); });
test("weak list same as SQL", () => {
  const sql = readFileSync("supabase/migrations/20261207161554_wa_pin.sql", "utf8");
  for (const w of ["0000", "1234", "4321", "9999"]) expect(sql).toContain(`'${w}'`);
});
