import { expect, test } from "bun:test";
import { META_BATCH_MAX, metaBatchPrompt, parseMetaBatch } from "./meta-ai-reading";

test("the batch instruction numbers the photos and asks for the strict format", () => {
  const t = metaBatchPrompt(3);
  expect(t).toContain("3 photos");
  expect(t).toContain("#1");
  expect(t).toContain("up to #3");
  expect(t).toContain("Do not guess");
  expect(META_BATCH_MAX).toBe(10);
});

test("a numbered reply fills each product in order; ? stays empty", () => {
  const reply = [
    "Here you go:",
    "#1",
    "PRODUCT: Dolo 650",
    "PACK: 15 tablets",
    "BATCH: DOB3456",
    "EXPIRY: 08/2027",
    "MRP: 33.60",
    "",
    "**#2**",
    "PRODUCT: Pan 40",
    "BATCH: ?",
    "EXPIRY: 06/2027",
    "MRP: ₹155",
    "3. PRODUCT: Azithral 500",
    "MRP: 119",
  ].join("\n");
  const r = parseMetaBatch(reply, 3);
  expect(r.map((x) => x.ok)).toEqual([true, true, true]);
  expect(r[0]!.fields).toMatchObject({ product_name: "Dolo 650", batch: "DOB3456", expiry_date: "2027-08-31", mrp: "33.60" });
  expect(r[1]!.fields.batch).toBe("");
  expect(r[1]!.unclear).toContain("batch");
  expect(r[1]!.fields.mrp).toBe("155");
  expect(r[2]!.fields.product_name).toBe("Azithral 500");
});

test("missing blocks and numbers beyond the photos sent are left out, never shifted", () => {
  const r = parseMetaBatch("#2\nPRODUCT: Pan 40\nMRP: 155\n#7\nPRODUCT: Ghost\n", 3);
  expect(r.map((x) => x.ok)).toEqual([false, true, false]);
  expect(r[1]!.fields.product_name).toBe("Pan 40");
  // pack sizes and MRP lines inside a block never start a new block
  const s = parseMetaBatch("#1\nPRODUCT: Calpol\nPACK: 2 bottles\nMRP: 3\n", 3);
  expect(s[0]!.fields).toMatchObject({ product_name: "Calpol", pack: "2 bottles", mrp: "3" });
  expect(s[1]!.ok).toBe(false);
});

test("ten photos in one reply, including #10, each land on their own product", () => {
  const reply = Array.from({ length: 10 }, (_, i) => `#${i + 1}\nPRODUCT: Med ${i + 1}\nMRP: ${10 + i}`).join("\n");
  const r = parseMetaBatch(reply, META_BATCH_MAX);
  expect(r.map((x) => x.fields.product_name)).toEqual(Array.from({ length: 10 }, (_, i) => `Med ${i + 1}`));
  expect(r[9]!.fields.mrp).toBe("19");
});
