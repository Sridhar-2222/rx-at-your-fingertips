import { describe, expect, test } from "bun:test";
import { countStates, keepOnNewSession, pilotPhotoPath, mergeReadings, phoneCanRead, pilotMark, pilotState, POOR_PHOTO, readEnough, readerCounts, waitForCloud } from "./photo-pilot";
import { readQueue } from "./photo-check";

describe("pilot photos", () => {
  test("the mark is a queued Gemma read flagged as pilot, with the tap time as consent", () => {
    const m = pilotMark(new Date("2026-11-09T10:00:00Z"));
    expect(m).toEqual({ status: "queued", consent_at: "2026-11-09T10:00:00.000Z", reader: "gemma", pilot: true });
  });
  test("a reading counts only with a product name", () => {
    expect(readEnough({ product_name: "Callum D3" })).toBe(true);
    expect(readEnough({ product_name: "  ", batch: "B1" })).toBe(false);
    expect(readEnough(null)).toBe(false);
  });
  test("the second reader fills only what the first left empty", () => {
    expect(mergeReadings({ product_name: "", batch: "G12", mrp: null }, { product_name: "Pan 40", batch: "X", mrp: 120 }))
      .toEqual({ product_name: "Pan 40", batch: "G12", mrp: 120 });
  });
  test("busy or over-limit cloud waits; every other failure goes to the phone reader", () => {
    for (const c of ["timeout", "provider_error", "quota"] as const) expect(waitForCloud(c)).toBe(true);
    for (const c of ["not_configured", "bad_response", "blocked"] as const) expect(waitForCloud(c)).toBe(false);
  });
  test("phone OCR is skipped on phones with less than 3 GB", () => {
    expect(phoneCanRead(2)).toBe(false);
    expect(phoneCanRead(4)).toBe(true);
    expect(phoneCanRead(undefined)).toBe(true);
  });
  test("state of each photo for the end-of-session list", () => {
    expect(pilotState(null)).toBe("saving");
    expect(pilotState({ ai: { status: "queued" } })).toBe("reading");
    expect(pilotState({ ai: { status: "done" }, product_name: "Dolo 650" })).toBe("read");
    expect(pilotState({ ai: { status: "done" }, product_name: "" })).toBe("redo");
    expect(pilotState({ ai: { status: "failed", error: POOR_PHOTO, attempts: 3 } })).toBe("redo");
    expect(pilotState({ ai: { status: "failed", error: "timeout", attempts: 1 } })).toBe("reading");
    expect(countStates(["read", "read", "redo", "saving"])).toEqual({ saving: 1, reading: 0, read: 2, redo: 1 });
  });
  test("owner's reader counts say which OCR worked", () => {
    expect(readerCounts([
      { status: "done", via: "gemma" }, { status: "done", via: "phone_ocr" }, { status: "done", via: "gemma" },
      { status: "failed", error: POOR_PHOTO }, { status: "queued" }, undefined,
    ])).toEqual({ gemma: 2, phone_ocr: 1, not_read: 1 });
  });
  test("a poor photo is not read again by itself; a retake (new queued mark) is", () => {
    const photo = [{ path: "b/d/p.jpg", name: "p.jpg", type: "image/jpeg", side: "front", size: 1 }];
    const poor = { id: "a", photos: photo, details: { ai: { status: "failed", error: POOR_PHOTO, attempts: 3, pilot: true } } };
    const again = { id: "b", photos: photo, details: { ai: pilotMark() } };
    expect(readQueue([poor, again]).map((d) => d.id)).toEqual(["b"]);
  });
});

describe("pilot photo reliability (#203)", () => {
  test("retry reuses the same file path; a retake (new photo id) gets a new one", () => {
    expect(pilotPhotoPath("b", "c", "p1", "jpg")).toBe("b/c/p1.jpg");
    expect(pilotPhotoPath("b", "c", "p1", "jpg")).not.toBe(pilotPhotoPath("b", "c", "p2", "jpg"));
  });
  test("new session keeps photos that are still saving or being read", () => {
    const xs = [{ id: "a", state: "saving" as const }, { id: "b", state: "reading" as const }, { id: "c", state: "read" as const }, { id: "d", state: "redo" as const }];
    expect(keepOnNewSession(xs).map((x) => x.id)).toEqual(["a", "b"]);
  });
});
