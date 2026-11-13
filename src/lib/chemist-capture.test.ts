import { expect, test } from "bun:test";
import { PhotoPickGuard, applyReading, readStillCurrent, blankDetails, blankLine, captureDraftState, captureSaveProblem, captureUi, detailsReady, draftUi, isAlreadyUploaded, matchEntry, missingForStock, readUi, unresolvedProductFields, type CaptureKind } from "./chemist-capture";

const stock = [{ id: "e1", product_name: "Dolo 650mg" }, { id: "e2", product_name: "Pan 40" }];

test("product: fills empty fields only, never overwrites typed ones", () => {
  const d = { ...blankDetails(), batch: "TYPED" };
  const r = applyReading("product", d, { product_name: "Dolo", strength: "650 mg", pack: "15 tablets", batch: "B9", expiry_date: "2028-02-29", mrp: "₹33.50" }, []);
  expect(r.details.product_name).toBe("Dolo 650 mg");
  expect(r.details.batch).toBe("TYPED");
  expect(r.details.mrp).toBe("33.5");
  expect(r.details.expiry_date).toBe("2028-02-29");
});
test("bad date and unclear values stay empty", () => {
  const r = applyReading("product", blankDetails(), { product_name: null, expiry_date: "02/28", mrp: null }, []);
  expect(r.details.product_name).toBe("");
  expect(r.details.expiry_date).toBe("");
});
test("sale: lines matched to stock; unmatched names reported", () => {
  const r = applyReading("sale", blankDetails(), { lines: [{ product_name: "dolo 650 mg", quantity: 2 }, { product_name: "Azee 500", quantity: 1 }] }, stock);
  expect(r.details.lines.map((l) => l.entry_id)).toEqual(["e1", ""]);
  expect(r.details.lines[0]!.quantity).toBe("2");
  expect(r.unmatched).toEqual(["Azee 500"]);
});
test("purchase: header and new items kept; typed lines are not replaced", () => {
  const r = applyReading("purchase", blankDetails(), { supplier: "Sai Agencies", invoice: "INV-9", lines: [{ product_name: "Azee 500", quantity: 10, rate: 55 }] }, stock);
  expect(r.details.supplier).toBe("Sai Agencies");
  expect(r.details.lines[0]!.product_name).toBe("Azee 500");
  expect(r.unmatched).toEqual([]);
  const typed = { ...blankDetails(), lines: [{ ...blankLine(), entry_id: "e2", quantity: "3" }] };
  expect(applyReading("purchase", typed, { lines: [{ product_name: "X", quantity: 1 }] }, stock).details.lines[0]!.entry_id).toBe("e2");
});
test("matchEntry needs a real name", () => {
  expect(matchEntry("Pan 40", stock)).toBe("e2");
  expect(matchEntry("ab", stock)).toBe("");
});
test("zero-photo drafts are incomplete, photo drafts are not stock, and recorded drafts are stock", () => {
  expect(captureDraftState(0, "draft")).toBe("incomplete");
  expect(captureDraftState(2, "draft")).toBe("not-recorded");
  expect(captureDraftState(2, "recorded")).toBe("recorded");
  expect(draftUi.incomplete.en).toContain("not in stock");
  expect(draftUi.historyNote.en).toContain("Drafts are not stock");
});
test("product OCR warnings remain only on unreadable blank fields", () => {
  const details = { ...blankDetails(), product_name: "SENOSAN toothpaste" };
  expect(unresolvedProductFields(["product name", "pack", "batch", "expiry", "MRP"], details)).toEqual(["pack", "batch", "expiry", "MRP"]);
});
test("reading messages have Telugu", () => {
  for (const v of Object.values(readUi)) expect(v.te.length).toBeGreaterThan(0);
});

// ---------- One clear finish: "Save to stock" ----------

test("missing list is empty exactly when the record step would accept it", () => {
  const product = (name: string, qty: string) => ({ ...blankDetails(), product_name: name, quantity: qty });
  const purchase = (supplier: string, invoice: string, lines: ReturnType<typeof blankLine>[]) => ({ ...blankDetails(), supplier, invoice, lines });
  const line = (entry_id: string, product_name: string, quantity: string) => ({ ...blankLine(), entry_id, product_name, quantity });
  const cases: [CaptureKind, ReturnType<typeof blankDetails>][] = [
    ["product", product("Dolo 650", "10")], ["product", product("Dolo 650", "0")], ["product", product("", "10")],
    ["product", product("Dolo 650", "")], ["product", product("Dolo 650", "-1")], ["product", product("Dolo 650", "abc")],
    ["purchase", purchase("Sri Vasudeva", "INV-1", [line("", "Pan 40", "5")])], ["purchase", purchase("", "INV-1", [line("", "Pan 40", "5")])],
    ["purchase", purchase("Sri Vasudeva", "", [line("", "Pan 40", "5")])], ["purchase", purchase("Sri Vasudeva", "INV-1", [line("", "", "5")])],
    ["purchase", purchase("Sri Vasudeva", "INV-1", [line("", "Pan 40", "0")])],
    ["sale", purchase("", "", [line("e1", "", "2")])], ["sale", purchase("", "", [line("", "Pan 40", "2")])], ["sale", purchase("", "", [line("e1", "", "")])],
  ];
  for (const [kind, d] of cases) {
    for (const verified of [true, false]) {
      expect(missingForStock(kind, d, verified).length === 0, `${kind} ${JSON.stringify(d.lines)} ${d.product_name}/${d.quantity} ${verified}`)
        .toBe(detailsReady(kind, d) && verified);
    }
  }
});

test("missing list names the exact boxes, and the tick, in both languages", () => {
  const m = missingForStock("product", { ...blankDetails(), product_name: "", quantity: "" }, false);
  expect(m.map((x) => x.en)).toEqual([captureUi.name.en, captureUi.quantity.en, captureUi.tickToSave.en]);
  for (const x of m) expect(x.te.trim().length).toBeGreaterThan(0);
  expect(missingForStock("purchase", { ...blankDetails(), supplier: "S", invoice: "" }, true).map((x) => x.en)).toEqual([captureUi.invoice.en, captureUi.eachLinePurchase.en]);
});

test("a photo already in storage counts as uploaded", () => {
  expect(isAlreadyUploaded({ message: "The resource already exists", statusCode: "409" })).toBe(true);
  expect(isAlreadyUploaded({ message: 'duplicate key value violates unique constraint "idx_objects_current_version"', statusCode: "400" })).toBe(true);
  expect(isAlreadyUploaded({ error: "Duplicate", message: "x" })).toBe(true);
  expect(isAlreadyUploaded({ message: "new row violates row-level security policy", statusCode: "403" })).toBe(false);
  expect(isAlreadyUploaded({ message: "Payload too large", statusCode: "413" })).toBe(false);
  expect(isAlreadyUploaded(null)).toBe(false);
});

test("every capture message has Telugu", () => {
  for (const [k, v] of Object.entries({ ...captureUi, ...draftUi, ...readUi })) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect(v.te, k).not.toBe(v.en);
  }
});


test("front and back picker results stay independent while a newer same-side result wins", () => {
  const picks = new PhotoPickGuard();
  const front = picks.start("front");
  const back = picks.start("back");
  expect(picks.accepts(front)).toBe(true);
  expect(picks.accepts(back)).toBe(true);

  const newerFront = picks.start("front");
  expect(picks.accepts(front)).toBe(false);
  expect(picks.accepts(newerFront)).toBe(true);
  expect(picks.accepts(back)).toBe(true);
});

test("resetting a capture invalidates every pending picker result", () => {
  const picks = new PhotoPickGuard();
  const front = picks.start("front");
  const back = picks.start("back");
  picks.cancelAll();
  expect(picks.accepts(front)).toBe(false);
  expect(picks.accepts(back)).toBe(false);
  expect(picks.accepts(picks.start("front"))).toBe(true);
});

test("save failures map to safe actionable categories", () => {
  expect(captureSaveProblem({ message: "bad_photo" })).toBe("photo");
  expect(captureSaveProblem({ message: "photos_required" })).toBe("photos");
  expect(captureSaveProblem({ message: "bad_qty" })).toBe("details");
  expect(captureSaveProblem({ message: "new row violates row-level security policy" })).toBe("access");
  expect(captureSaveProblem({ message: "review_required" })).toBe("review");
  expect(captureSaveProblem(new Error("network unavailable"))).toBe("unknown");
});

test("late reading after a retake (#203)", () => {
    expect(readStillCurrent(["b/c/old.jpg"], [{ path: "b/c/new.jpg" }])).toBe(false);
    expect(readStillCurrent(["b/c/new.jpg"], [{ path: "b/c/new.jpg" }])).toBe(true);
    expect(readStillCurrent(undefined, [{ path: "x" }])).toBe(true);
    expect(readStillCurrent(["a"], null)).toBe(false);
});
