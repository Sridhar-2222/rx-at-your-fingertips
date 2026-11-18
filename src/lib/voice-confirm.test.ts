import { describe, expect, test } from "bun:test";
import { confirmText, PHRASES } from "./voice-confirm";

describe("voice confirm phrases", () => {
  test("every event has English and Telugu", () => {
    for (const [ev, pair] of Object.entries(PHRASES)) {
      expect(pair.en({ count: 2, name: "X", amount: "100" }).length, ev).toBeGreaterThan(5);
      expect(pair.te({ count: 2, name: "X", amount: "100" }).length, ev).toBeGreaterThan(5);
    }
  });
  test("order sent names the distributor, or a fallback", () => {
    expect(confirmText("order_sent", { count: 8, name: "Sri Vasudeva" }, "en")).toBe(
      "Order of 8 items sent to Sri Vasudeva.",
    );
    expect(confirmText("order_sent", { count: 3 }, "en")).toBe(
      "Order of 3 items sent to your distributor.",
    );
    expect(confirmText("order_sent", { count: 3 }, "te")).toContain("మీ డిస్ట్రిబ్యూటర్");
  });
  test("payment and photos", () => {
    expect(confirmText("payment_saved", { amount: "5,000", name: "Ravi" }, "en")).toBe(
      "Payment of 5,000 rupees saved for Ravi.",
    );
    expect(confirmText("photos_uploaded", { count: 20 }, "en")).toBe("20 photos uploaded.");
    expect(confirmText("photos_retake", { count: 2 }, "te")).toContain("2 ఫోటోలు");
  });
  test("long names are cut", () => {
    expect(
      confirmText("order_sent", { count: 1, name: "A".repeat(200) }, "en").length,
    ).toBeLessThan(100);
  });
});
