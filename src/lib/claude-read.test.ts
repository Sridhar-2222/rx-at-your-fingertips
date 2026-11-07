import { expect, test } from "bun:test";
import { CLAUDE_MAX_PHOTOS, CLAUDE_PRODUCT_PROMPT, CLAUDE_PRODUCT_SCHEMA, CLAUDE_READ_MODEL, claudeErrorCode, claudeFields } from "./claude-read-core";
import { planForError, queuedMark, READ_LANES, READER_ROUTE, readerOf } from "./photo-check";
import { readerChoiceFrom } from "./photo-batch";

test("Claude reads product labels only, with Haiku 5.5 and at most two photos", () => {
  expect(CLAUDE_READ_MODEL).toBe("claude-haiku-5-5");
  expect(CLAUDE_MAX_PHOTOS).toBe(2);
  expect(CLAUDE_PRODUCT_SCHEMA.additionalProperties).toBe(false);
  expect([...CLAUDE_PRODUCT_SCHEMA.required].sort()).toEqual(["batch", "expiry_date", "mrp", "pack", "product_name", "strength"]);
  expect(CLAUDE_PRODUCT_PROMPT).toContain("never guess");
});

test("answers are checked strictly: empty means unreadable, anything odd fills nothing", () => {
  const f = claudeFields(JSON.stringify({ product_name: "Dolo", strength: "650 mg", pack: "", batch: "DOB34", expiry_date: "2027-08-31", mrp: "33.60" }));
  expect(f).toMatchObject({ product_name: "Dolo", strength: "650 mg", pack: null, batch: "DOB34", expiry_date: "2027-08-31", mrp: 33.6 });
  expect(claudeFields(JSON.stringify({ product_name: "X", strength: "", pack: "", batch: "", expiry_date: "08/2027", mrp: "" })).expiry_date).toBeNull();
  for (const bad of ["not json", "[]", JSON.stringify({ product_name: "X", patient: "Ravi" }), JSON.stringify({ product_name: "x".repeat(500) })]) {
    expect(() => claudeFields(bad)).toThrow();
  }
});

test("key or credit problems pause reading; busy or overloaded waits and retries; refusals are kept aside", () => {
  expect(planForError(claudeErrorCode("auth"))).toBe("stop_all");
  expect(planForError(claudeErrorCode("bad_request"))).toBe("stop_all");
  expect(planForError(claudeErrorCode("rate_limit"))).toBe("retry_later");
  expect(planForError(claudeErrorCode("overloaded"))).toBe("retry_later");
  expect(planForError(claudeErrorCode("timeout"))).toBe("retry_later");
  expect(planForError(claudeErrorCode("refusal"))).toBe("skip_row");
});

test("each draft remembers the reader the person chose; old marks stay with Gemma", () => {
  expect(readerOf(queuedMark(new Date(), "claude"))).toBe("claude");
  expect(readerOf({ status: "queued" })).toBe("gemma");
  expect(READER_ROUTE.claude).toBe("/api/claude-read");
  expect(READ_LANES.gemma).toBe(1);
  expect(readerChoiceFrom("on")).toBe("openai");
  expect(readerChoiceFrom(null)).toBe("openai");
  expect(readerChoiceFrom("gemma")).toBe("gemma");
  expect(readerOf(queuedMark(new Date(), "openai"))).toBe("openai");
  expect(readerChoiceFrom("claude")).toBe("claude");
  expect(readerChoiceFrom("off")).toBe("off");
});
