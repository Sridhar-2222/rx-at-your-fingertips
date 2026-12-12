import { describe, expect, test } from "bun:test";
import { formProblem, payload, phoneFrom, roundLoc } from "./pani-page";

const ok = { contact: "919876543210", name: "Ravi", village: "Karimnagar", lat: 18.43871, lng: 79.12812, avail: "today" as const };
describe("pani page", () => {
  test("WhatsApp number becomes 10 digits", () => expect(phoneFrom("919876543210")).toBe("9876543210"));
  test("good form passes", () => expect(formProblem(ok)).toBeNull());
  test("each field is checked", () => {
    expect(formProblem({ ...ok, contact: "12345" })).toContain("ఫోన్");
    expect(formProblem({ ...ok, name: " " })).toContain("పేరు");
    expect(formProblem({ ...ok, village: "" })).toContain("ఊరు");
    expect(formProblem({ ...ok, avail: "" })).toContain("ఎప్పుడు");
  });
  test("location optional and rounded", () => {
    expect(payload(ok).lat).toBe(roundLoc(18.43871));
    expect("lat" in payload({ ...ok, lat: null, lng: null })).toBe(false);
  });
});
