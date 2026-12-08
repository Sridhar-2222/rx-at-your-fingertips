import { describe, expect, test } from "bun:test";
import {
  answerShopQuestion, askIntent, askSubject, compositionKey, compositionMatches, existingFeatureMatches, expiryFrom, ingredientsProblem,
  nameScore, parseComposition, parseRule, parseSpokenProduct, purchaseCheck, ruleProblem, scienceQuestionProblem, shopWatch,
  toScienceAnswer, type LibraryProduct, type PurchaseInput, type StockEntry,
} from "./rxd-ai";

const T = "2026-12-05";
const lib = (o: Partial<LibraryProduct> & { id: string; product_name: string }): LibraryProduct => {
  const ingredients = o.ingredients ?? [];
  return { form: "tablet", route: "oral", release: "ir", composition_verified: true, ...o, ingredients, composition_key: compositionKey(ingredients) };
};
const PCM650 = [{ name: "paracetamol", strength: 650, unit: "mg" as const }];

describe("composition", () => {
  test("parses the pack's words, both strengths, IP suffix", () => {
    const r = parseComposition("Paracetamol IP 650 mg + Caffeine 50mg");
    expect(r.unclear).toEqual([]);
    expect(r.list).toEqual([{ name: "paracetamol", strength: 650, unit: "mg" }, { name: "caffeine", strength: 50, unit: "mg" }]);
    expect(compositionKey(r.list)).toBe("caffeine 50 mg + paracetamol 650 mg");
  });
  test("syrup strength per 5 ml and comma lists", () => {
    expect(parseComposition("Amoxycillin 250 mg/5 ml").list).toEqual([{ name: "amoxycillin", strength: 250, unit: "mg/5ml" }]);
    expect(parseComposition("Amoxycillin 500mg, Clavulanic acid 125 mg").list.length).toBe(2);
  });
  test("650 is not turned into 65; decimals kept", () => {
    expect(compositionKey(PCM650)).toBe("paracetamol 650 mg");
    expect(compositionKey([{ name: "x", strength: 2.5, unit: "mg" }])).toBe("x 2.5 mg");
  });
  test("database rules mirrored", () => {
    expect(ingredientsProblem(PCM650)).toBeNull();
    expect(ingredientsProblem([{ name: "paracetamol", unit: "mg" }])).toBe("unit_without_strength");
    expect(ingredientsProblem([{ name: "Paracetamol" }])).toBe("bad_name");
  });
  test("finder: only verified, same form+route+release counts as same", () => {
    const target = lib({ id: "t", product_name: "Dolo 650", ingredients: PCM650 });
    const stock: StockEntry[] = [{ id: "s1", product_name: "Calpol 650", quantity: 12, mrp: 30, bin: "B1", verified_at: "2026-12-01" }];
    const r = compositionMatches(target, [
      target,
      lib({ id: "a", product_name: "Calpol 650", ingredients: PCM650, stock_entry_id: "s1" }),
      lib({ id: "b", product_name: "Pacimol 650", ingredients: PCM650, composition_verified: false }),
      lib({ id: "c", product_name: "Dolo 650 SR", ingredients: PCM650, release: "sr" }),
      lib({ id: "d", product_name: "Crocin 500", ingredients: [{ name: "paracetamol", strength: 500, unit: "mg" }] }),
      lib({ id: "e", product_name: "PCM syrup", ingredients: PCM650, form: "syrup" }),
    ], stock);
    expect(r.same.map((m) => m.product.id)).toEqual(["a"]);
    expect(r.same[0]).toMatchObject({ qty: 12, counted: true, rack: "B1", mrp: 30 });
    expect(r.strength.map((m) => m.product.id).sort()).toEqual(["c", "d", "e"]);
  });
  test("finder: an unverified target finds nothing (never guess from the brand)", () => {
    const target = lib({ id: "t", product_name: "Dolo 650", ingredients: PCM650, composition_verified: false });
    expect(compositionMatches(target, [lib({ id: "a", product_name: "Calpol", ingredients: PCM650 })], [])).toEqual({ same: [], strength: [] });
  });
});

describe("voice product entry", () => {
  test("English line with every field", () => {
    expect(parseSpokenProduct("Dolo 650 10 strips rack A3 MRP 32 batch dl123 expiry 06/27")).toEqual({
      name: "Dolo 650", qty: 10, rack: "A3", mrp: 32, batch: "DL123", expiry: "2027-06-30",
    });
  });
  test("Telugu words", () => {
    const r = parseSpokenProduct("డోలో 650 పది స్ట్రిప్స్ ర్యాక్ A3 ఎమ్మార్పీ 32");
    expect(r).toMatchObject({ name: "డోలో 650", qty: 10, rack: "A3", mrp: 32, batch: null, expiry: null });
  });
  test("fields not said stay empty", () => {
    expect(parseSpokenProduct("Pan 40")).toEqual({ name: "Pan 40", qty: null, rack: null, mrp: null, batch: null, expiry: null });
    expect(parseSpokenProduct(" ")).toBeNull();
  });
  test("expiry month/year forms", () => {
    expect(expiryFrom("feb 2028")).toBe("2028-02-29");
    expect(expiryFrom("13/27")).toBeNull();
  });
});

describe("questions from the shop's records", () => {
  const stock: StockEntry[] = [
    { id: "1", product_name: "Dolo 650", quantity: 40, mrp: 32, bin: "A3", batch: "D1", expiry_date: "2027-06-30", verified_at: "2026-12-01" },
    { id: "2", product_name: "Pan 40", quantity: 0, mrp: null, bin: null, expiry_date: null, verified_at: null },
  ];
  const library = [lib({ id: "p1", product_name: "Dolo 650", ingredients: PCM650 })];
  test("intents in English and Telugu", () => {
    expect(askIntent("where is dolo")).toBe("where");
    expect(askIntent("డోలో ఎక్కడ ఉంది")).toBe("where");
    expect(askIntent("dolo price")).toBe("price");
    expect(askIntent("పాన్ 40 ఉందా")).toBe("stock");
    expect(askIntent("substitute for dolo")).toBe("same");
    expect(askSubject("డోలో 650 ఎక్కడ ఉంది?")).toBe("డోలో 650");
  });
  test("rack, price, stock, expiry, composition", () => {
    expect(answerShopQuestion("where is dolo 650", stock, library, T).text.en).toBe("Dolo 650: rack A3.");
    expect(answerShopQuestion("dolo 650 price", stock, library, T).text.en).toBe("Dolo 650: MRP ₹32.");
    expect(answerShopQuestion("do we have dolo 650", stock, library, T).text.en).toBe("Dolo 650: 40 in stock.");
    expect(answerShopQuestion("dolo 650 expiry", stock, library, T).text.en).toContain("2027-06");
    expect(answerShopQuestion("dolo 650 composition", stock, library, T).text.en).toContain("paracetamol 650 mg");
  });
  test("missing facts are said to be missing, never guessed", () => {
    expect(answerShopQuestion("pan 40 price", stock, library, T).text.en).toBe("Pan 40: MRP not recorded yet.");
    expect(answerShopQuestion("where is pan 40", stock, library, T).found).toBe(false);
    expect(answerShopQuestion("pan 40 composition", stock, library, T).text.en).toContain("never guess");
    expect(answerShopQuestion("is there zifi 200", stock, library, T).found).toBe(false);
  });
  test("name scores", () => {
    expect(nameScore("dolo 650", "Dolo 650")).toBe(1);
    expect(nameScore("dolo", "Dolo 650")).toBe(0.5);
  });
});

describe("owner instructions", () => {
  test("spoken instructions become rules", () => {
    expect(parseRule("Don't order Augmentin without my approval")).toMatchObject({ kind: "needs_approval", params: { product: "Augmentin" } });
    expect(parseRule("Inform me before purchases above 5,000 rupees")).toMatchObject({ kind: "purchase_limit", params: { rupees: 5000 } });
    expect(parseRule("Check expiry every Saturday")).toMatchObject({ kind: "weekly_check", params: { weekday: 6, what: "expiry" } });
    expect(parseRule("ప్రతి శనివారం ఎక్స్‌పైరీ తనిఖీ")).toMatchObject({ kind: "weekly_check", params: { weekday: 6, what: "expiry" } });
    expect(parseRule("Remind staff about pending distributor returns")).toMatchObject({ kind: "remind_staff", params: { what: "returns" } });
    expect(parseRule("Keep the shop clean")).toMatchObject({ kind: "note", params: {} });
  });
  test("rule params mirror the database", () => {
    expect(ruleProblem("purchase_limit", { rupees: 5000 })).toBeNull();
    expect(ruleProblem("purchase_limit", { rupees: 0 })).not.toBeNull();
    expect(ruleProblem("weekly_check", { weekday: 7, what: "expiry" })).not.toBeNull();
    expect(ruleProblem("note", {})).toBeNull();
  });
});

describe("purchase check", () => {
  const base: PurchaseInput = {
    product: "Dolo 650", plannedQty: null, plannedRate: null,
    stock: [{ id: "1", product_name: "Dolo 650", quantity: 100, expiry_date: "2027-06-30", verified_at: "2026-12-01" }],
    purchases: [], sales30: 30, pendingOrders: 0, shortageOpen: false, alternatives: [], rules: [], creditDays: null, today: T,
  };
  test("plenty of stock → check, with the reason in numbers", () => {
    const r = purchaseCheck(base);
    expect(r.verdict).toBe("check");
    expect(r.reasons.map((x) => x.text.en).join(" ")).toContain("about 100 days");
  });
  test("owner's approval rule and limit stop the purchase", () => {
    const r = purchaseCheck({ ...base, plannedQty: 200, plannedRate: 30, rules: [
      { id: "r1", kind: "needs_approval", text: "Ask me before Dolo", params: { product: "Dolo" }, active: true },
      { id: "r2", kind: "purchase_limit", text: "Above 5000", params: { rupees: 5000 }, active: true },
    ] });
    expect(r.verdict).toBe("wait");
    expect(r.amount).toBe(6000);
    expect(r.reasons.filter((x) => x.level === "stop").length).toBe(2);
  });
  test("no need shown in the records → 'clear', never 'needed'", () => {
    const r = purchaseCheck({ ...base, stock: [{ id: "1", product_name: "Dolo 650", quantity: 40, expiry_date: "2027-06-30", verified_at: "x" }] });
    expect(r.verdict).toBe("clear");
    expect(r.reasons.map((x) => x.text.en).join(" ")).toContain("about 40 days");
  });
  test("low stock → needed", () => {
    expect(purchaseCheck({ ...base, stock: [{ id: "1", product_name: "Dolo 650", quantity: 5, expiry_date: "2027-06-30", verified_at: "x" }] }).verdict).toBe("ok");
  });
  test("unknown sales/stock are listed, not invented", () => {
    const r = purchaseCheck({ ...base, stock: [], sales30: null, pendingOrders: null });
    expect(r.unknown.map((x) => x.en).join("|")).toContain("Current stock");
    expect(r.unknown.map((x) => x.en).join("|")).toContain("Sales in the last 30 days");
    expect(r.reasons.some((x) => /days of stock/.test(x.text.en))).toBe(false);
  });
  test("near expiry, duplicate order, recent purchase, higher rate", () => {
    const r = purchaseCheck({ ...base, plannedQty: 10, plannedRate: 40,
      stock: [{ id: "1", product_name: "Dolo 650", quantity: 5, expiry_date: "2027-01-15", verified_at: "x" }],
      pendingOrders: 1, purchases: [{ qty: 50, rate: 30, party: "Sri Dist", moved_on: "2026-12-02" }] });
    const all = r.reasons.map((x) => x.text.en).join(" ");
    expect(all).toContain("expire within 90 days");
    expect(all).toContain("open distributor order");
    expect(all).toContain("3 day(s) ago");
    expect(all).toContain("higher than last time");
  });
});

describe("watch list", () => {
  test("rule due today, missing records, contradictions, unread sources", () => {
    const r = shopWatch({
      today: T, weekday: 6,
      rules: [{ id: "r", kind: "weekly_check", text: "Check expiry every Saturday", params: { weekday: 6, what: "expiry" }, active: true }],
      stock: [
        { id: "1", product_name: "Dolo 650", quantity: 5, batch: "B1", mrp: 30, expiry_date: "2027-01-01", bin: "A1", verified_at: "x" },
        { id: "2", product_name: "Dolo 650", quantity: 5, batch: "b1", mrp: 32, expiry_date: "2027-01-01", bin: "A1", verified_at: "x" },
        { id: "3", product_name: "Old", quantity: 2, mrp: null, expiry_date: "2026-01-01", bin: null, verified_at: null },
      ],
      library: null, openQuestions: 1, requestsUpdated: null, overdueTasks: 0,
    });
    const ids = r.items.map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["rule-r", "expired", "no-mrp", "no-rack", "unchecked", "clash", "questions"]));
    expect(r.items[0]!.level).toBe("must");
    expect(r.unread.map((x) => x.en)).toEqual(["Product library"]);
  });
});

describe("feature requests", () => {
  test("credit customers request finds the existing khata/dues screen first", () => {
    const hits = existingFeatureMatches("I want to see my credit customers and dues");
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) expect(h.id).toMatch(/^[a-z0-9_-]{2,60}$/);
  });
  test("no match for nonsense", () => {
    expect(existingFeatureMatches("zzz qqq")).toEqual([]);
  });
});

describe("science answers", () => {
  test("only allowed sources; label always added; unsure without sources", () => {
    const a = toScienceAnswer({ topic: "mechanism", summary: "Inhibits COX.", points: ["a"], certainty: "general", sources: ["nfi", "made_up"] })!;
    expect(a.sources).toEqual(["nfi", "label"]);
    expect(a.certainty).toBe("general");
    expect(toScienceAnswer({ summary: "x", certainty: "general", sources: [] })!.certainty).toBe("uncertain");
    expect(toScienceAnswer({ summary: "" })).toBeNull();
  });
  test("personal details are refused before sending", () => {
    expect(scienceQuestionProblem("patient 9876543210 on warfarin")).toBe("personal");
    expect(scienceQuestionProblem("warfarin and aspirin interaction")).toBeNull();
  });
});
