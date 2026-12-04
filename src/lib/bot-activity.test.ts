import { expect, test } from "bun:test";
import { ago, phoneShow, rowText, rowTone, statusWord, type ActivityRow } from "./bot-activity";

const row = (o: Partial<ActivityRow>): ActivityRow => ({ dir: "in", who: "919059549808", kind: "text", intent: null, status: "ok", at: "2026-11-28T05:00:00Z", ...o });

test("phone shows the 10 digits only", () => {
  expect(phoneShow("919059549808")).toBe("9059549808");
  expect(phoneShow("15551455973")).toBe("15551455973");
});
test("ago in seconds, minutes, hours, days", () => {
  const t = Date.parse("2026-11-28T05:00:00Z");
  expect(ago("2026-11-28T04:59:30Z", t)).toBe("30 s");
  expect(ago("2026-11-28T04:50:00Z", t)).toBe("10 min");
  expect(ago("2026-11-28T02:00:00Z", t)).toBe("3 h");
  expect(ago("2026-11-26T05:00:00Z", t)).toBe("2 d");
});
test("row text and tone", () => {
  expect(rowText(row({ intent: "menu" }))).toBe("menu");
  expect(rowText(row({ kind: "location" }))).toBe("location");
  expect(rowText(row({ dir: "out", kind: "alert" }))).toBe("alert");
  expect(rowTone(row({ status: "error" }))).toBe("bad");
  expect(rowTone(row({ dir: "out", status: "failed" }))).toBe("bad");
  expect(rowTone(row({ dir: "out", status: "dry_run" }))).toBe("wait");
  expect(rowTone(row({ status: "waiting" }))).toBe("wait");
  expect(rowTone(row({ dir: "out", status: "delivered" }))).toBe("ok");
  expect(statusWord("dry_run")).toContain("test mode");
});
