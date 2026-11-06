import { describe, expect, test } from "bun:test";
import { applyReading, blankDetails, OCR_TEXT_LIMIT } from "./chemist-capture";
import { chemistReviewLabel, noteProblem, REVIEW_FIELDS, REVIEW_STATES, reviewErrorText, reviewFailed, reviewUi, shown } from "./photo-review";
import { PRIVATE_PATHS } from "./auth-content";

describe("photo desk review rules", () => {
  test("send-back needs a real note; approval does not", () => {
    expect(noteProblem(false, "  ")).toBe("note_required");
    expect(noteProblem(false, "ok")).toBe("note_required");
    expect(noteProblem(false, "Wrong strength")).toBeNull();
    expect(noteProblem(true, "")).toBeNull();
    expect(noteProblem(true, "x".repeat(501))).toBe("note_too_long");
  });
  test("server errors map to clear messages, unknown ones to retry text", () => {
    expect(reviewErrorText({ message: "own_submission" }).en).toContain("own entry");
    expect(reviewErrorText(new Error("not_pending")).en).toContain("already reviewed");
    expect(reviewErrorText({ message: "network down" })).toBe(reviewFailed);
  });
  test("every state and field has English and Telugu text", () => {
    for (const s of REVIEW_STATES) { expect(reviewUi.tabs[s].te).toBeTruthy(); expect(chemistReviewLabel[s].te).toBeTruthy(); }
    for (const f of REVIEW_FIELDS) expect(reviewUi.fields[f].te).toBeTruthy();
  });
  test("empty values show a dash", () => {
    expect(shown(null)).toBe("—"); expect(shown(" ")).toBe("—"); expect(shown(12.5)).toBe("12.5");
  });
  test("review page is an allowed sign-in destination", () => {
    expect(PRIVATE_PATHS as readonly string[]).toContain("/photo-review");
  });
});

describe("product reading keeps strength and label text separately", () => {
  test("strength and read text fill only empty fields; name still includes strength", () => {
    const r = applyReading("product", blankDetails(), { product_name: "Dolo", strength: "650 mg", extracted_text: "DOLO 650\nParacetamol" }, []);
    expect(r.details.product_name).toBe("Dolo 650 mg");
    expect(r.details.strength).toBe("650 mg");
    expect(r.details.ocr_text).toBe("DOLO 650\nParacetamol");
    const typed = applyReading("product", { ...blankDetails(), strength: "500 mg", brand: "Micro" }, { strength: "650 mg" }, []);
    expect(typed.details.strength).toBe("500 mg");
    expect(typed.details.brand).toBe("Micro");
  });
  test("read text is capped", () => {
    const r = applyReading("product", blankDetails(), { extracted_text: "a".repeat(OCR_TEXT_LIMIT + 50) }, []);
    expect(r.details.ocr_text.length).toBe(OCR_TEXT_LIMIT);
  });
  test("old drafts without the new fields still work", () => {
    const old = { ...blankDetails() } as Record<string, unknown>;
    delete old.brand; delete old.strength; delete old.ocr_text;
    const r = applyReading("product", old as never, { strength: "5 mg" }, []);
    expect(r.details.strength).toBe("5 mg");
  });
});
