import { describe, expect, it } from "vitest";
import { tradeAlertPlan, tradeAlertText } from "./trade-alert";

const order = (status: string) => ({ chemist_id: "C", distributor_id: "D", status });
const members = [
  { user_id: "chem1", business_id: "C" }, { user_id: "chem2", business_id: "C" }, { user_id: "dist1", business_id: "D" },
  { user_id: "both", business_id: "C" }, { user_id: "both", business_id: "D" },
];

describe("who gets a trade order alert", () => {
  it("tells the chemist's staff when the distributor answers", () => {
    for (const s of ["accepted", "part_fulfilled", "rejected"])
      expect(tradeAlertPlan(order(s), members, "dist1")).toEqual({ from: "D", to: ["chem1", "chem2", "both"] });
  });
  it("tells the distributor's staff about a new order", () => {
    expect(tradeAlertPlan(order("submitted"), members, "chem1")).toEqual({ from: "C", to: ["dist1", "both"] });
  });
  it("uses the order status, not the first shop, for someone in both shops", () => {
    expect(tradeAlertPlan(order("accepted"), members, "both")?.from).toBe("D");
    expect(tradeAlertPlan(order("submitted"), members, "both")?.from).toBe("C");
  });
  it("refuses strangers, the wrong side and other statuses", () => {
    expect(tradeAlertPlan(order("accepted"), members, "stranger")).toBeNull();
    expect(tradeAlertPlan(order("accepted"), members, "chem1")).toBeNull();
    expect(tradeAlertPlan(order("submitted"), members, "dist1")).toBeNull();
    for (const s of ["cancelled", "billed", "toString"]) expect(tradeAlertPlan(order(s), members, "both")).toBeNull();
  });
});

describe("alert words", () => {
  it("says confirmed, part confirmed or not available, in both languages", () => {
    expect(tradeAlertText("accepted", "Sai Agencies", "en")).toEqual({ title: "✅ Sai Agencies", body: "Your order is confirmed. Tap to see it.", url: "/orders?task=orders" });
    for (const lang of ["en", "te"] as const)
      expect(new Set(["accepted", "part_fulfilled", "rejected"].map((s) => tradeAlertText(s, "", lang).body)).size).toBe(3);
    expect(tradeAlertText("accepted", "", "te").title).toBe("✅ డిస్ట్రిబ్యూటర్");
  });
  it("keeps the new order alert for the distributor", () => {
    expect(tradeAlertText("submitted", "Mega", "en").title).toBe("📦 New order · Mega");
  });
});
