import { expect, test } from "bun:test";
import { band, checkProblem, clampShelf, confirmDetails, daysLeft, fieldsOf, indiaToday, isWalk, requeue, sameInStock, shelfLabel, walkCounts, walkDetails } from "./shelf-walk";

test("a shelf-walk photo is one end flap on its shelf, quantity 1, queued for the background reader", () => {
  const d = walkDetails(3, new Date("2026-12-08T10:00:00Z"));
  expect(d.bin).toBe("Shelf 3");
  expect(d.back_not_applicable).toBe(true);
  expect(d.quantity).toBe("1");
  expect(d.walk).toBe(true);
  expect(d.ai.status).toBe("queued");
  expect(d.ai.pilot).toBe(true);
  expect(isWalk(d as unknown as Record<string, unknown>)).toBe(true);
  expect(isWalk({ bin: "Shelf 1" })).toBe(false);
});

test("shelf numbers stay between 1 and 200", () => {
  expect(clampShelf(0)).toBe(1);
  expect(clampShelf(Number.NaN)).toBe(1);
  expect(clampShelf(500)).toBe(200);
  expect(shelfLabel(4.4)).toBe("Shelf 4");
});

test("a retake is read again, typed fields stay", () => {
  const r = requeue({ product_name: "Typed", ai: { status: "failed", error: "poor_photo", attempts: 3 } });
  expect(r.product_name).toBe("Typed");
  expect((r.ai as { status: string }).status).toBe("queued");
});

test("counts follow the pilot states", () => {
  const c = walkCounts([
    { id: "a", details: { ai: { status: "queued" } } },
    { id: "b", details: { ai: { status: "done" }, product_name: "X" } },
    { id: "c", details: { ai: { status: "failed", error: "poor_photo" } } },
  ]);
  expect(c).toEqual({ saving: 0, reading: 1, read: 1, redo: 1 });
});

test("expiry bands: expired, within 90 days, later, unknown", () => {
  expect(daysLeft("2027-01-07", "2026-12-08")).toBe(30);
  expect(band("2026-12-01", "2026-12-08")).toBe("expired");
  expect(band("2027-03-08", "2026-12-08")).toBe("soon");
  expect(band("2027-03-09", "2026-12-08")).toBe("ok");
  expect(band("03/2027", "2026-12-08")).toBe("unknown");
  expect(band("", "2026-12-08")).toBe("unknown");
});

test("India date rolls over at 18:30 UTC", () => {
  expect(indiaToday(new Date("2026-12-08T18:29:00Z"))).toBe("2026-12-08");
  expect(indiaToday(new Date("2026-12-08T18:31:00Z"))).toBe("2026-12-09");
});

test("Add needs a name, a real expiry date and a quantity of at least 1", () => {
  const ok = { product_name: "Cefixime 200", batch: "B1", expiry_date: "2027-02-28", quantity: "4" };
  expect(checkProblem(ok)).toBeNull();
  expect(checkProblem({ ...ok, product_name: " " })).toBe("name");
  expect(checkProblem({ ...ok, expiry_date: "02/27" })).toBe("expiry");
  expect(checkProblem({ ...ok, quantity: "0" })).toBe("quantity");
  expect(checkProblem({ ...ok, quantity: "" })).toBe("quantity");
});

test("same name and batch already in stock is flagged; a different batch is not", () => {
  const stock = [{ product_name: "Cefixime-200", batch: "b 2231" }];
  expect(sameInStock({ product_name: "cefixime 200", batch: "B2231", expiry_date: "", quantity: "1" }, stock)).toBe(true);
  expect(sameInStock({ product_name: "cefixime 200", batch: "B9999", expiry_date: "", quantity: "1" }, stock)).toBe(false);
  expect(sameInStock({ product_name: "cefixime 200", batch: "", expiry_date: "", quantity: "1" }, stock)).toBe(false);
});

test("confirm details keep the draft and put the checked fields on top", () => {
  const d = { bin: "Shelf 2", mrp: "120", product_name: "read", walk: true };
  const out = confirmDetails(d, { product_name: " Checked ", batch: " B1 ", expiry_date: "2027-01-31", quantity: "03" });
  expect(out).toMatchObject({ bin: "Shelf 2", mrp: "120", product_name: "Checked", batch: "B1", expiry_date: "2027-01-31", quantity: "3", back_not_applicable: true });
  expect(fieldsOf({ product_name: "A" })).toEqual({ product_name: "A", batch: "", expiry_date: "", quantity: "1" });
});
