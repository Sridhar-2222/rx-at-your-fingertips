import { expect, test } from "bun:test";
import { directoryQuery, usesPatientHome } from "./patient-home";
import { googleSearchUrl } from "./web-search";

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