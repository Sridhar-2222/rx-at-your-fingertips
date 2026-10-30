import { expect, test } from "bun:test";
import { validityMessage, validityUi, type FieldInfo } from "./form-validity";

const ok = {
  valueMissing: false,
  typeMismatch: false,
  badInput: false,
  tooShort: false,
  tooLong: false,
  rangeUnderflow: false,
  rangeOverflow: false,
  stepMismatch: false,
  patternMismatch: false,
};
const field = (v: Partial<typeof ok>, more: Partial<FieldInfo> = {}): FieldInfo => ({
  validity: { ...ok, ...v },
  tag: "INPUT",
  type: "text",
  minLength: -1,
  maxLength: -1,
  min: "",
  max: "",
  ...more,
});

test("empty required field says so in Telugu by default and in English when chosen", () => {
  expect(validityMessage(field({ valueMissing: true }), "te")).toBe("దయచేసి ఈ భాగం నింపండి.");
  expect(validityMessage(field({ valueMissing: true }), "en")).toBe("Please fill in this field.");
});

test("each kind of problem gets its own message", () => {
  expect(validityMessage(field({ valueMissing: true }, { tag: "SELECT", type: "" }), "te")).toBe(
    validityUi.requiredChoice.te,
  );
  expect(validityMessage(field({ valueMissing: true }, { type: "checkbox" }), "en")).toBe(
    validityUi.requiredCheck.en,
  );
  expect(validityMessage(field({ typeMismatch: true }, { type: "email" }), "te")).toBe(
    validityUi.email.te,
  );
  expect(validityMessage(field({ tooShort: true }, { type: "password", minLength: 8 }), "te")).toBe(
    "చాలా చిన్నది: కనీసం 8 అక్షరాలు ఉండాలి.",
  );
  expect(validityMessage(field({ rangeUnderflow: true }, { type: "number", min: "0" }), "en")).toBe(
    "Must be 0 or more.",
  );
  expect(validityMessage(field({ badInput: true }, { type: "date" }), "en")).toBe(
    validityUi.date.en,
  );
});

test("every message has real Telugu", () => {
  for (const s of Object.values(validityUi)) expect(/[ఀ-౿]/.test(s.te)).toBe(true);
});
