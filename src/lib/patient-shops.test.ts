import { expect, test } from "bun:test";
import {
  buildPreorder,
  buildShopJoin,
  joinUrl,
  normalizeCode,
  parseItems,
  patientCanCancel,
  prettyCode,
  psErrorText,
  psErrors,
  psUi,
  qrSvg,
  shopActions,
  rupeesToPaise,
  patientConnectCounts,
  collectChoices,
  paiseText,
  statusText,
} from "./patient-shops";

test("every text has non-empty English and Telugu", () => {
  for (const group of [psUi, statusText, psErrors]) {
    for (const [k, v] of Object.entries(group)) {
      expect(v.en.trim().length, k).toBeGreaterThan(0);
      expect(v.te.trim().length, k).toBeGreaterThan(0);
      expect(v.te, k).not.toBe(v.en);
    }
  }
});

test("placeholders match in both languages", () => {
  for (const [k, v] of Object.entries(psUi)) {
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
});

test("shop codes are normalised and validated", () => {
  expect(normalizeCode(" abcd-efgh ")).toBe("ABCDEFGH");
  expect(normalizeCode("ab cd ef 23")).toBe("ABCDEF23");
  expect(normalizeCode("ABCDEFG")).toBeNull(); // too short
  expect(normalizeCode("ABCDEFGI")).toBeNull(); // I is not in the alphabet
  expect(normalizeCode("ABCDEFG0")).toBeNull(); // 0 is not in the alphabet
  expect(normalizeCode("<script>")).toBeNull();
  expect(prettyCode("ABCDEFGH")).toBe("ABCD-EFGH");
  expect(joinUrl("https://rx.example/", "ABCDEFGH")).toBe("https://rx.example/join/ABCDEFGH");
});

test("joining a real pharmacy requires explicit consent even with a valid invitation", () => {
  expect(buildShopJoin("ABCDEFGH", false)).toEqual({ error: "consent_required" });
  expect(buildShopJoin("ABCDEFGH", true)).toEqual({ p_code: "ABCDEFGH", p_consent: true });
});

test("consent never substitutes for a valid eight-character pharmacy invitation", () => {
  expect(buildShopJoin("", true)).toEqual({ error: "bad_code" });
  expect(buildShopJoin("ABCDEFG", true)).toEqual({ error: "bad_code" });
  expect(buildShopJoin("ABCDEFG0", true)).toEqual({ error: "bad_code" });
  expect(buildShopJoin("abcd-efgh", true)).toEqual({ p_code: "ABCDEFGH", p_consent: true });
});

test("pre-order lines: blanks skipped, names tidied, quantities whole 1-1000", () => {
  expect(
    buildPreorder(
      [
        { name: "  Dolo   650 ", qty: "2" },
        { name: "", qty: "" },
      ],
      "",
    ),
  ).toEqual({ items: [{ name: "Dolo 650", qty: 2 }] });
  expect(buildPreorder([{ name: "", qty: "" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "0" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "1.5" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "1001" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "", qty: "3" }], "")).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "x".repeat(121), qty: "1" }], "")).toEqual({ error: "bad_items" });
  expect(
    buildPreorder(
      Array.from({ length: 21 }, (_, i) => ({ name: `m${i}`, qty: "1" })),
      "",
    ),
  ).toEqual({ error: "bad_items" });
  expect(buildPreorder([{ name: "Dolo", qty: "1" }], "n".repeat(301))).toEqual({
    error: "text_too_long",
  });
});

test("status transitions mirror the database rules", () => {
  expect(shopActions("requested")).toEqual(["ready", "arranging", "unavailable"]);
  expect(shopActions("arranging")).toEqual(["ready", "unavailable"]);
  expect(patientCanCancel("arranging")).toBe(true);
  expect(shopActions("ready")).toEqual(["collected", "unavailable"]);
  expect(shopActions("collected")).toEqual([]);
  expect(shopActions("cancelled")).toEqual([]);
  expect(patientCanCancel("ready")).toBe(true);
  expect(patientCanCancel("unavailable")).toBe(false);
  for (const s of ["requested", "ready", "unavailable", "collected", "cancelled"])
    expect(statusText[s]).toBeDefined();
});

test("server errors map to friendly text; unknown falls back", () => {
  expect(psErrorText("ERROR: bad_code").en).toContain("not valid");
  expect(psErrorText("too_many_open").en).toContain("5 pre-orders");
  expect(psErrorText("weird").en).toBe(psErrors.generic!.en);
  expect(psErrorText(undefined).en).toBe(psErrors.generic!.en);
});

test("items JSON is parsed defensively", () => {
  expect(parseItems([{ name: "A", qty: 2 }, { name: 3, qty: 1 }, null, "x"])).toEqual([
    { name: "A", qty: 2 },
  ]);
  expect(parseItems(null)).toEqual([]);
});

test("QR code renders as SVG", () => {
  const svg = qrSvg("https://rx.example/join/ABCDEFGH");
  expect(svg.startsWith("<svg")).toBe(true);
  expect(svg).toContain("<path");
});

import { preorderItems } from "./patient-shops";
test("a request can be just a prescription; empty rows are skipped", () => {
  const blank = { name: "", qty: "1" };
  expect(preorderItems([blank], "", true, "As per prescription")).toEqual({
    items: [{ name: "As per prescription", qty: 1 }],
  });
  expect(preorderItems([blank], "", false, "x")).toEqual({ error: "bad_items" });
  expect(preorderItems([{ name: "Dolo 650", qty: "2" }, blank], "", false, "x")).toEqual({
    items: [{ name: "Dolo 650", qty: 2 }],
  });
  expect(preorderItems([{ name: "Dolo 650", qty: "0" }], "", true, "x")).toEqual({
    error: "bad_items",
  });
});

test("Patient Connect answers: price in rupees and collect-by choices (issue #682 Stage 1.1)", () => {
  expect(rupeesToPaise("")).toBe(null);
  expect(rupeesToPaise("185")).toBe(18500);
  expect(rupeesToPaise("₹1,850.5")).toBe(185050);
  expect(rupeesToPaise("-5")).toBe("bad");
  expect(rupeesToPaise("12.345")).toBe("bad");
  expect(rupeesToPaise("abc")).toBe("bad");
  expect(paiseText(18500)).toBe("₹185");
  // 10:00 India time: today 6 pm is offered; 18:00 India time: it is not
  const morning = collectChoices(new Date("2026-12-07T04:30:00Z"));
  expect(morning.map((c) => c.key)).toEqual(["today_eve", "tmrw_am", "tmrw_eve", "dayafter_am"]);
  expect(morning[0]!.at).toBe("2026-12-07T12:30:00.000Z");
  expect(morning[1]!.at).toBe("2026-12-08T05:30:00.000Z");
  const evening = collectChoices(new Date("2026-12-07T12:30:00Z"));
  expect(evening.map((c) => c.key)).toEqual(["tmrw_am", "tmrw_eve", "dayafter_am"]);
  // late night India time (00:30 on the 8th) counts from the 8th
  expect(collectChoices(new Date("2026-12-07T19:00:00Z"))[0]!.at).toBe("2026-12-08T12:30:00.000Z");
});

test("Patient Connect tile counts (issue #682 Stage 1.2)", () => {
  expect(patientConnectCounts([{ status: "requested" }, { status: "requested" }, { status: "arranging" }, { status: "ready" }, { status: "collected" }])).toEqual({ waiting: 2, arranging: 1 });
  expect(patientConnectCounts([])).toEqual({ waiting: 0, arranging: 0 });
});

test("one loop: the shop code waits on this phone for a day, then is dropped", async () => {
  const { savePendingCode, readPendingCode, clearPendingCode, PENDING_CODE_KEY } = await import("./patient-shops");
  const m = new Map<string, string>();
  const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  const now = 1_800_000_000_000;
  savePendingCode("ABCD2345", s, now);
  expect(readPendingCode(s, now + 60_000)).toBe("ABCD2345");
  expect(readPendingCode(s, now + 25 * 3600_000)).toBeNull();
  expect(m.has(PENDING_CODE_KEY)).toBe(false);
  m.set(PENDING_CODE_KEY, "not json");
  expect(readPendingCode(s, now)).toBeNull();
  m.set(PENDING_CODE_KEY, JSON.stringify({ code: "bad!", at: now }));
  expect(readPendingCode(s, now)).toBeNull();
  savePendingCode("ABCD2345", s, now);
  clearPendingCode(s);
  expect(readPendingCode(s, now)).toBeNull();
  expect(readPendingCode(null, now)).toBeNull();
});

test("one loop: requests this week counts only the last 7 days", async () => {
  const { requestsThisWeek } = await import("./patient-shops");
  const now = Date.parse("2026-12-07T12:00:00Z");
  const day = 86_400_000;
  const rows = [now - day, now - 6 * day, now - 8 * day, now + 10 * day].map((t) => ({ created_at: new Date(t).toISOString() }));
  expect(requestsThisWeek([...rows, { created_at: "bad" }], now)).toBe(2);
});

// One loop (#682): new-request alert to the shop's phones.
import { NEW_REQUEST_ALERT_WINDOW_MS, newRequestAlertBlock, newRequestAlertText } from "./patient-shops";
import { pageStays } from "./bot-only";

const NOW = Date.parse("2026-12-17T08:00:00Z");
const po = (over: Partial<{ patient_id: string; status: string; created_at: string }> = {}) => ({
  patient_id: "cust-1", status: "requested", created_at: new Date(NOW - 60_000).toISOString(), ...over,
});

test("only the customer who asked may ring the shop", () => {
  expect(newRequestAlertBlock(po(), "cust-1", NOW)).toBeNull();
  expect(newRequestAlertBlock(po(), "someone-else", NOW)).toBe("not_yours");
});

test("no alert once the shop answered or the customer cancelled", () => {
  for (const status of ["ready", "arranging", "unavailable", "collected", "cancelled"])
    expect(newRequestAlertBlock(po({ status }), "cust-1", NOW)).toBe("not_waiting");
});

test("no replays: only within 10 minutes of asking", () => {
  expect(newRequestAlertBlock(po({ created_at: new Date(NOW - NEW_REQUEST_ALERT_WINDOW_MS + 1000).toISOString() }), "cust-1", NOW)).toBeNull();
  expect(newRequestAlertBlock(po({ created_at: new Date(NOW - NEW_REQUEST_ALERT_WINDOW_MS - 1000).toISOString() }), "cust-1", NOW)).toBe("too_old");
  expect(newRequestAlertBlock(po({ created_at: new Date(NOW + 5 * 60_000).toISOString() }), "cust-1", NOW)).toBe("too_old");
  expect(newRequestAlertBlock(po({ created_at: "not a date" }), "cust-1", NOW)).toBe("too_old");
});

test("alert text names no medicine and no person, Telugu first", () => {
  const te = newRequestAlertText(null);
  const en = newRequestAlertText("en");
  expect(te.title).toContain("కొత్త");
  expect(newRequestAlertText("te")).toEqual(te);
  expect(en.body).toBe("A customer asked: is it available? Tap to answer.");
  for (const m of [te, en]) {
    expect(m.url).toBe("/patient-orders");
    expect(`${m.title} ${m.body}`).not.toMatch(/tablet|mg|syrup|capsule|ml\b/i);
  }
});

test("the alert opens a page the chemist can reach in bot-only mode", () => {
  expect(pageStays("/patient-orders")).toBe(true);
  expect(pageStays("/push-setup")).toBe(true);
});
