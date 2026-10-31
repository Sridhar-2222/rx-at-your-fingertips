import { expect, test } from "bun:test";
import { googleSearchUrl, speechLang, VERTICALS, wsUi } from "./web-search";

test("builds a Google URL, empty input gives nothing", () => {
  expect(googleSearchUrl("  dolo 650  ")).toBe("https://www.google.com/search?q=dolo%20650");
  expect(googleSearchUrl("   ")).toBeNull();
});
test("vertical adds context once; Telugu text is encoded", () => {
  expect(googleSearchUrl("cardiologist", "doctor")).toBe("https://www.google.com/search?q=cardiologist%20doctor%20near%20me");
  expect(googleSearchUrl("child doctor", "doctor")).toBe("https://www.google.com/search?q=child%20doctor");
  expect(googleSearchUrl("జ్వరం మందు", "all")).toContain("q=%E0%B0");
});
test("speech follows app language; every label has Telugu", () => {
  expect(speechLang("te")).toBe("te-IN");
  expect(speechLang("en")).toBe("en-IN");
  for (const v of [...VERTICALS.map((x) => x.label), ...Object.values(wsUi)]) expect(v.te.length).toBeGreaterThan(0);
});
