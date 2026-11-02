import { expect, test } from "bun:test";
import { ciUi, inquiryErrText, inquiryPayload, inquiryServerErr, topicText, validateInquiry, type InquiryForm } from "./care-inquiries";

const base: InquiryForm = { kind: "question", topic: "timings", message: "Open on Sunday?", contact: "", rating: null };

test("questions need a 3-1000 character message and an optional phone", () => {
  expect(validateInquiry(base)).toBeNull();
  expect(validateInquiry({ ...base, message: " hi " })).toBe("message");
  expect(validateInquiry({ ...base, message: "x".repeat(1001) })).toBe("message");
  expect(validateInquiry({ ...base, contact: "+91 98480 00000" })).toBeNull();
  expect(validateInquiry({ ...base, contact: "call me" })).toBe("contact");
});
test("feedback needs a rating from 1 to 5; questions never send one", () => {
  expect(validateInquiry({ ...base, kind: "feedback" })).toBe("rating");
  expect(validateInquiry({ ...base, kind: "feedback", rating: 4 })).toBeNull();
  expect(inquiryPayload({ ...base, rating: 4 }).p_rating).toBeNull();
  expect(inquiryPayload({ ...base, kind: "feedback", rating: 4 }).p_rating).toBe(4);
  expect(inquiryPayload({ ...base, contact: "  " }).p_contact).toBeNull();
});
test("server errors map to clear messages", () => {
  expect(inquiryServerErr("too_many")).toBe(ciUi.tooMany);
  expect(inquiryServerErr("own_profile")).toBe(ciUi.ownProfile);
  expect(inquiryServerErr("timeout")).toBe(ciUi.failed);
});
test("all inquiry labels are bilingual", () => {
  for (const label of [...Object.values(ciUi), ...Object.values(topicText), ...Object.values(inquiryErrText)]) {
    expect(label.en.trim().length).toBeGreaterThan(0);
    expect(label.te).toMatch(/[ఀ-౿]/);
  }
});
