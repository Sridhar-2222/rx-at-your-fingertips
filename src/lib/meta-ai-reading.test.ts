import { expect, test } from "bun:test";
import {
  bill_date,
  META_PROMPT,
  metaUi,
  parseMetaReply,
  whatsappTextLink,
} from "./meta-ai-reading";
import { applyReading } from "./chemist-capture";

const TELUGU = /[ఀ-౿]/;

test("label reply in the asked format fills the product fields", () => {
  const r = parseMetaReply(
    "product",
    "PRODUCT: Dolo 650 mg\nPACK: 15 tablets\nBATCH: DOBS3975\nEXPIRY: 02/2028\nMRP: 33.60",
  );
  expect(r.ok).toBe(true);
  expect(r.fields).toEqual({
    product_name: "Dolo 650 mg",
    pack: "15 tablets",
    batch: "DOBS3975",
    expiry_date: "2028-02-29",
    mrp: "33.60",
  });
  expect(r.unclear).toEqual([]);
});

test("chat formatting (bold, bullets, code box, ₹) is tolerated", () => {
  const r = parseMetaReply(
    "product",
    "Here you go:\n```\n**PRODUCT:** Ecosprin 75\n- PACK: 14\n* BATCH: 300025006\n**EXPIRY:** Oct 2026\nMRP: ₹ 229\n```",
  );
  expect(r.fields.product_name).toBe("Ecosprin 75");
  expect(r.fields.batch).toBe("300025006");
  expect(r.fields.expiry_date).toBe("2026-10-31");
  expect(r.fields.mrp).toBe("229");
});

test("? and unreadable values are left empty and listed, never guessed", () => {
  const r = parseMetaReply(
    "product",
    "PRODUCT: Benotiamine Plus\nPACK: ?\nBATCH: not clear\nEXPIRY: 13/2027\nMRP: abc",
  );
  expect(r.fields).toMatchObject({
    product_name: "Benotiamine Plus",
    pack: "",
    batch: "",
    expiry_date: "",
    mrp: "",
  });
  expect(r.unclear).toEqual(["pack", "batch", "expiry", "MRP"]);
});

test("invoice reply: header, item rows, unclear cells per row", () => {
  const text = [
    "SUPPLIER: Sri Vasudeva Medical Agencies",
    "INVOICE: SV/1234",
    "DATE: 03/11/2026",
    "ITEMS:",
    "| Product | Pack | Batch | Expiry | Qty | Rate | MRP |",
    "|---|---|---|---|---|---|---|",
    "| Dolo 650 | 15s | DOBS3975 | 02/2028 | 20 | 24.10 | 33.60 |",
    "| Pan 40 | 15s | ? | 11/27 | 10 | 98.5 | 155 |",
  ].join("\n");
  const r = parseMetaReply("purchase", text);
  expect(r.ok).toBe(true);
  expect(r.items).toBe(2);
  expect(r.fields.supplier).toBe("Sri Vasudeva Medical Agencies");
  expect(r.fields.invoice).toBe("SV/1234");
  expect(r.fields.date).toBe("2026-11-03");
  expect(r.fields.lines![0]).toEqual({
    product_name: "Dolo 650",
    pack: "15s",
    batch: "DOBS3975",
    expiry_date: "2028-02-29",
    quantity: "20",
    rate: "24.10",
    mrp: "33.60",
  });
  expect(r.fields.lines![1]!.batch).toBe("");
  expect(r.unclear).toEqual(["2: batch"]);
});

test("a reply that is not in the format is refused", () => {
  expect(parseMetaReply("purchase", "Sorry, I can't help with that.").ok).toBe(false);
  expect(parseMetaReply("product", "hello").ok).toBe(false);
});

test("bill dates: Indian day-first, short year, ISO; impossible dates empty", () => {
  expect(bill_date("03/11/2026")).toBe("2026-11-03");
  expect(bill_date("3-11-26")).toBe("2026-11-03");
  expect(bill_date("2026-11-03")).toBe("2026-11-03");
  expect(bill_date("31/02/2026")).toBe("");
  expect(bill_date("?")).toBe("");
});

test("parsed fields go through the existing applyReading: only empty fields are filled", () => {
  const r = parseMetaReply("product", "PRODUCT: Dolo 650\nBATCH: B1\nEXPIRY: 02/2028\nMRP: 33.6");
  const d = {
    product_name: "Dolo 650 mg (typed)",
    pack: "",
    batch: "",
    expiry_date: "",
    mrp: "",
    quantity: "",
    bin: "",
    supplier: "",
    invoice: "",
    date: "",
    lines: [],
  } as never;
  const out = applyReading("product", d, r.fields, []).details as unknown as Record<string, string>;
  expect(out.product_name).toBe("Dolo 650 mg (typed)");
  expect(out.batch).toBe("B1");
  expect(out.expiry_date).toBe("2028-02-29");
});

test("instructions ask for a fixed format and forbid guessing", () => {
  for (const k of ["product", "purchase"] as const) {
    expect(META_PROMPT[k]).toContain("Do not guess");
    expect(META_PROMPT[k]).toContain("ONLY in this exact format");
  }
  expect(whatsappTextLink("a b&c")).toBe("https://wa.me/?text=a%20b%26c");
});

test("all Meta AI text has real Telugu", () => {
  for (const s of Object.values(metaUi)) expect(TELUGU.test(s.te)).toBe(true);
});
