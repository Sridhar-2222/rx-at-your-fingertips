import { expect, test } from "bun:test";
import { ALL_REACH_AREAS, reachArea } from "./reach-home";
import { areaBenefit, itemBenefit, itemSearch, orderTask, healthTask, privateTask } from "./benefit-navigation";
import { exactAction } from "./say-it";

test("every existing role menu has a short English and Telugu benefit without changing saved IDs", () => {
  for (const area of ALL_REACH_AREAS) {
    const label = areaBenefit(area);
    expect(label.en.length).toBeLessThanOrEqual(28);
    expect(label.te).toMatch(/[ఀ-౿]/);
    expect(reachArea(area.id)).toBe(area);
    for (const item of area.items) {
      expect(itemBenefit(item).te).toMatch(/[ఀ-౿]/);
      if (!item.to) expect(itemSearch(area, item)).toEqual({});
    }
  }
});

test("a dues or returns button opens that task rather than the new-order form", () => {
  const area = reachArea("distributor-dues")!;
  expect(itemSearch(area, area.items[0]!)).toEqual({ task: "dues" });
  const returns = reachArea("chemist-buy")!;
  expect(itemSearch(returns, returns.items.find((i) => i.title.en === "Returns")!)).toEqual({ task: "returns" });
  const partners = reachArea("distributor-chemists")!;
  expect(itemSearch(partners, partners.items[0]!)).toEqual({ task: "partners" });
});

test("health readings and refill reminders land in their own jobs", () => {
  const health = reachArea("patient-health")!;
  expect(itemSearch(health, health.items[0]!)).toEqual({ task: "health" });
  const medicines = reachArea("patient-medicines")!;
  expect(itemSearch(medicines, medicines.items[1]!)).toEqual({ task: "reminders" });
  expect(healthTask("toString")).toBe("records");
});

test("unknown task URLs and the wrong trade side always show a useful default", () => {
  for (const value of [null, undefined, {}, "__proto__", "toString", "https://example.com"]) expect(orderTask(value)).toBe("orders");
  expect(orderTask("stock", "chemist")).toBe("orders");
  expect(orderTask("new", "distributor")).toBe("orders");
  expect(orderTask("dues", "distributor")).toBe("dues");
});

test("spoken old names and new benefit names both find the existing work screen", () => {
  expect(exactAction("Stock", "chemist")?.to).toBe("/stock-book");
  expect(exactAction("Check my stock", "chemist")?.to).toBe("/stock-book");
  expect(exactAction("నా సరుకు చూడండి", "chemist")?.to).toBe("/stock-book");
  expect(exactAction("Find expiring medicines", "chemist")?.to).toBe("/stock-records");
  expect(exactAction("Collect my dues", "distributor")?.search).toEqual({ task: "dues" });
  expect(exactAction("Remind me to refill", "patient")?.search).toEqual({ task: "reminders" });
});

test("sign-in keeps only an allowlisted task for its matching private page", () => {
  expect(privateTask("/orders", "dues")).toBe("dues");
  expect(privateTask("/my-records", "reminders")).toBe("reminders");
  expect(privateTask("/orders", "reminders")).toBeUndefined();
  expect(privateTask("/pharmacy", "dues")).toBeUndefined();
  expect(privateTask("https://example.com", "dues")).toBeUndefined();
  expect(privateTask("/orders", "__proto__")).toBeUndefined();
});
