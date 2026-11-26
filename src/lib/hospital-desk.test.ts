import { describe, expect, test } from "bun:test";
import {
  defaultDepartments,
  dischargePrompt,
  followUpText,
  missingDefaults,
  parseMedicineLine,
  parseMedicines,
  prescriptionText,
  splitTests,
} from "./hospital-desk";

describe("departments", () => {
  test("hospital gets the owner's seven, a clinic two", () => {
    expect(defaultDepartments("hospital").map((d) => d.kind)).toEqual([
      "op",
      "emergency",
      "ip",
      "lab",
      "radiology",
      "pharmacy",
      "admin",
    ]);
    expect(defaultDepartments("clinic").map((d) => d.kind)).toEqual(["op", "pharmacy"]);
  });
  test("only missing ones are added again", () => {
    expect(missingDefaults("clinic", [{ kind: "op" }]).map((d) => d.kind)).toEqual(["pharmacy"]);
  });
});

describe("consultation by voice", () => {
  test("medicine line with dose, days and quantity", () => {
    expect(parseMedicineLine("Dolo 650 1-0-1 5 days x10")).toEqual({
      name: "Dolo 650",
      dose: "1-0-1",
      days: "5",
      qty: "10",
    });
    expect(parseMedicineLine("Pan 40 1 0 0 10 days")).toEqual({
      name: "Pan 40",
      dose: "1-0-0",
      days: "10",
      qty: "",
    });
    expect(parseMedicineLine("Crocin")).toEqual({ name: "Crocin", dose: "", days: "", qty: "" });
  });
  test("several medicines spoken at once", () => {
    expect(
      parseMedicines("Dolo 650 1-0-1 5 days, Pan 40 1-0-0 10 days and Cetzine HS").map(
        (m) => m.name,
      ),
    ).toEqual(["Dolo 650", "Pan 40", "Cetzine"]);
  });
  test("tests go to lab or radiology", () => {
    expect(splitTests("CBC, sugar, X-ray chest and USG abdomen")).toEqual([
      { kind: "lab", item: "CBC" },
      { kind: "lab", item: "sugar" },
      { kind: "radiology", item: "X-ray chest" },
      { kind: "radiology", item: "USG abdomen" },
    ]);
  });
});

test("prescription carries the hospital's name and the doctor's words only", () => {
  const txt = prescriptionText(
    "Sri Sai Hospital",
    { name: "Ravi", age: 55, sex: "male" },
    {
      token: 3,
      visit_date: "2026-11-08",
      complaints: "fever",
      diagnosis: "viral fever",
      advice: "rest",
      medicines: [{ name: "Dolo 650", dose: "1-0-1", days: "5", qty: "" }],
      follow_up: "2026-11-13",
    },
    ["CBC"],
    "en",
  );
  expect(txt.split("\n")[0]).toBe("Sri Sai Hospital");
  expect(txt).toContain("Token 3");
  expect(txt).toContain("1. Dolo 650 · 1-0-1 · 5 days");
  expect(txt).toContain("Tests (lab / X-ray / scan): CBC");
  expect(txt).toContain("Follow-up date: 2026-11-13");
});

test("follow-up reminder and discharge draft question", () => {
  expect(followUpText("Sri Sai Hospital", "Ravi", "2026-11-13", "en")).toContain("2026-11-13");
  const q = dischargePrompt(
    {
      token: 1,
      visit_date: "",
      complaints: null,
      diagnosis: "Dengue",
      advice: null,
      medicines: [],
      follow_up: null,
      bed: "A-3",
      ip_notes: [{ at: "2026-11-08T10:00:00Z", text: "platelets 80k" }],
    },
    "en",
  );
  expect(q).toContain("Use only what is written");
  expect(q).toContain("platelets 80k");
  expect(q).not.toContain("A-3");
});

test("discharge draft never includes medicine names or doses (medicines stay in the app)", () => {
  const q = dischargePrompt(
    {
      token: 2,
      visit_date: "",
      complaints: "fever",
      diagnosis: "Dengue",
      advice: "rest",
      medicines: [{ name: "Dolo 650", dose: "1-0-1", days: "5", qty: "10" }],
      follow_up: null,
      bed: null,
      ip_notes: [],
    },
    "en",
  );
  expect(q).toContain("Dengue");
  expect(q).not.toContain("Dolo");
  expect(q).not.toContain("1-0-1");
  expect(q).not.toContain("Medicines:");
});
