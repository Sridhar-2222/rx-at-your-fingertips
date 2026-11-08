import { expect, test } from "bun:test";
import { directoryQuery, patientSearchShortcuts, usesPatientHome } from "./patient-home";
import { googleSearchUrl } from "./web-search";

test("Google shortcut opens its homepage without patient query or details", () => {
  expect(patientSearchShortcuts.google).toBe("https://www.google.com/");
});
test("Justdial shortcut opens its homepage without patient query or details (ChatGPT removed, owner 8 Nov 2026)", () => {
  expect(patientSearchShortcuts.justdial).toBe("https://www.justdial.com/");
  expect(Object.keys(patientSearchShortcuts)).not.toContain("chatgpt");
});

test("medicine search reuses Google without asserting inventory", () => {
  expect(googleSearchUrl("paracetamol", "medicine")).toBe("https://www.google.com/search?q=paracetamol%20medicine");
});
test("hospital requests preserve the requested town", () => {
  expect(directoryQuery("hospital Warangal")).toBe("Warangal");
  expect(directoryQuery("ఆసుపత్రి వరంగల్")).toBe("వరంగల్");
});
test("category-only emergency search leaves directory and helplines reachable", () => {
  expect(directoryQuery("emergency service")).toBe("");
  expect(directoryQuery("అత్యవసరం")).toBe("");
});
test("patient and skipped pilot entry share one home without a profile requirement", () => {
  expect(usesPatientHome("patient", 0, false)).toBe(true);
  expect(usesPatientHome(undefined, 0, true)).toBe(true);
  expect(usesPatientHome("chemist", 1, true)).toBe(false);
});