import { expect, test } from "bun:test";
import { validateImprovementDraft, type ImprovementDraft } from "./improvement-register-core";
const draft: ImprovementDraft = { route: "/shop-stock", department: "Chemist", service: "Product photos", observation: "Back photo did not save", priority: "high", status: "pending", responsibility: "AI coding agent", external_dependency: null, developer_response: null, resolution_notes: null };
test("persistent observations strip private URL parameters before storage", () => {
  expect(validateImprovementDraft({ ...draft, route: "/shop-stock/?token=secret#patient" }).route).toBe("/shop-stock");
});
test("unknown, external and sensitive routes cannot be submitted", () => {
  for (const route of ["https://example.com", "/auth", "/join/private-code", "/does-not-exist", ""]) expect(() => validateImprovementDraft({ ...draft, route })).toThrow();
});
test("blank observations and invalid states fail before a database write", () => {
  expect(() => validateImprovementDraft({ ...draft, observation: "  " })).toThrow();
  expect(() => validateImprovementDraft({ ...draft, status: "done" as never })).toThrow();
  expect(() => validateImprovementDraft({ ...draft, priority: "urgent" as never })).toThrow();
});
test("database field limits are respected and optional blanks become null", () => {
  expect(validateImprovementDraft({ ...draft, external_dependency: "  " }).external_dependency).toBeNull();
  for (const [field, max] of [["department", 120], ["service", 120], ["responsibility", 160], ["external_dependency", 500], ["developer_response", 20000], ["resolution_notes", 20000], ["observation", 20000]] as const) {
    expect(() => validateImprovementDraft({ ...draft, [field]: "x".repeat(max) })).not.toThrow();
    expect(() => validateImprovementDraft({ ...draft, [field]: "x".repeat(max + 1) })).toThrow();
  }
});
