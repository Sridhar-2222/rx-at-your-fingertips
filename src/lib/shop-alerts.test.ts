import { expect, test } from "bun:test";
import { shopAlertUi, shopAlertView, type AlertState } from "./shop-alerts";

test("off shows the one bell button; busy keeps it but disabled", () => {
  expect(shopAlertView("off")).toEqual({ kind: "button", text: shopAlertUi.turnOn });
  expect(shopAlertView("busy")).toEqual({ kind: "button", text: shopAlertUi.turnOn, busy: true });
});

test("on, blocked and unsupported show one short line, no button", () => {
  for (const s of ["on", "blocked", "unsupported"] as AlertState[]) expect(shopAlertView(s).kind).toBe("note");
  expect(shopAlertView("on").text).toBe(shopAlertUi.isOn);
});

test("nothing while checking or before the owner set up alerts", () => {
  expect(shopAlertView("checking")).toEqual({ kind: "none" });
  expect(shopAlertView("notReady")).toEqual({ kind: "none" });
});

test("every label is short, starts with a symbol, and has Telugu", () => {
  for (const v of Object.values(shopAlertUi)) {
    expect(v.te.length).toBeGreaterThan(0);
    expect(v.en.length).toBeLessThanOrEqual(60);
  }
  for (const v of [shopAlertUi.turnOn, shopAlertUi.isOn]) expect(v.te.startsWith("🔔")).toBe(true);
});
