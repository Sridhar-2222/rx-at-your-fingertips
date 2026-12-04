import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { buttonLines, helpText, infoText, videosText } from "./pagetext.ts";

const page = {
  title: "Sai Hospital",
  emergency_phone: "0878 224 4444",
  emergency_info: "Casualty open 24 hours",
  departments: ["Cardiology", " "],
  specialities: ["Heart"],
  contacts: [{ label: "Ambulance", phone: "98765 43210" }, { label: "Lab", phone: "98765 11111" }],
  videos: [{ title: "Our hospital", url: "https://youtu.be/abc" }, { title: "bad", url: "http://x" }],
  words: [{ key: "HELP", on: true, label_en: "Help", label_te: "సహాయం" }, { key: "MY", on: false, label_en: "My", label_te: "నా" }],
};

Deno.test("help: 108 first, then hospital number, ambulance and note", () => {
  const t = helpText(page);
  assertEquals(t.split("\n")[0], "In an emergency call 108.");
  assertStringIncludes(t, "Sai Hospital: 0878 224 4444");
  assertStringIncludes(t, "Ambulance: 98765 43210");
  assertEquals(t.includes("Lab"), false);
});
Deno.test("help works with no page", () => assertEquals(helpText(null), "In an emergency call 108."));
Deno.test("info lists departments and numbers", () => {
  const t = infoText(page);
  assertStringIncludes(t, "Departments: Cardiology");
  assertStringIncludes(t, "Lab: 98765 11111");
});
Deno.test("videos keep https only", () => {
  assertEquals(videosText(page), "1. Our hospital https://youtu.be/abc");
  assertEquals(videosText(null), "No videos yet.");
});
Deno.test("buttons follow order and on/off", () => assertEquals(buttonLines(page), ["HELP - Help"]));
