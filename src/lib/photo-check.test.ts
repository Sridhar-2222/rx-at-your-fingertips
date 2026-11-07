import { describe, expect, test } from "bun:test";
import { aiStatusOf, checkUi, missingToConfirm, planForError, queuedMark, readPaths, TABLE_FIELDS } from "./photo-check";
import { PRIVATE_PATHS } from "./auth-content";
import { applyReading, blankDetails } from "./chemist-capture";

const ph = (side: string, type = "image/jpeg") => ({ path: `b/d/${side}.jpg`, name: side, type, side, size: 1 });

describe("AI reading consent and state", () => {
  test("only an explicit mark sends a draft to the reader", () => {
    expect(aiStatusOf({})).toBe("none");
    expect(aiStatusOf(null)).toBe("none");
    expect(aiStatusOf({ ai: { status: "weird" } })).toBe("none");
    expect(aiStatusOf({ ai: queuedMark(new Date("2026-11-07T10:00:00Z")) })).toBe("queued");
    expect(queuedMark(new Date("2026-11-07T10:00:00Z")).consent_at).toBe("2026-11-07T10:00:00.000Z");
    expect(aiStatusOf({ ai: { status: "done" } })).toBe("done");
  });
  test("sends front then back, at most two images", () => {
    expect(readPaths([ph("extra"), ph("back"), ph("front")])).toEqual(["b/d/front.jpg", "b/d/back.jpg"]);
    expect(readPaths([ph("front", "application/pdf"), ph("back")])).toEqual(["b/d/back.jpg"]);
  });
  test("error handling: stop, retry or skip", () => {
    expect(planForError("quota")).toBe("stop_all");
    expect(planForError("not_configured")).toBe("stop_all");
    expect(planForError("timeout")).toBe("retry_later");
    expect(planForError("provider_error")).toBe("retry_later");
    expect(planForError("blocked")).toBe("skip_row");
    expect(planForError("bad_response")).toBe("skip_row");
  });
});

test("confirm needs a product name and a quantity of 0 or more", () => {
  expect(missingToConfirm({ product_name: "Dolo 650", quantity: "10" })).toEqual([]);
  expect(missingToConfirm({ product_name: "Dolo 650", quantity: "0" })).toEqual([]);
  expect(missingToConfirm({ product_name: " ", quantity: "" })).toEqual(["product_name", "quantity"]);
  expect(missingToConfirm({ product_name: "X", quantity: "-1" })).toEqual(["quantity"]);
  expect(missingToConfirm({ product_name: "X", quantity: "abc" })).toEqual(["quantity"]);
});

test("every table text has Telugu and the page is a private sign-in destination", () => {
  for (const [k, v] of Object.entries(checkUi)) {
    if (k === "fields" || k === "status") for (const x of Object.values(v as Record<string, { te: string }>)) expect(x.te.length).toBeGreaterThan(0);
    else expect((v as { te: string }).te.length).toBeGreaterThan(0);
  }
  for (const f of TABLE_FIELDS) expect(checkUi.fields[f].en.length).toBeGreaterThan(0);
  expect(PRIVATE_PATHS as readonly string[]).toContain("/photo-check");
});

test("strength is not repeated when the name already carries it", () => {
  const r = (name: string, strength: string) => applyReading("product", blankDetails(), { product_name: name, strength }, []).details.product_name;
  expect(r("Pan 40", "40 mg")).toBe("Pan 40");
  expect(r("Dolo", "650 mg")).toBe("Dolo 650 mg");
  expect(r("Azithral 500", "500mg")).toBe("Azithral 500");
  expect(r("Telma 40", "4 mg")).toBe("Telma 40 4 mg"); // a different number is still added
  expect(r("Calpol", "2.5 mg")).toBe("Calpol 2.5 mg");
  expect(r("Calpol 2.5", "2.5 mg")).toBe("Calpol 2.5");
});
