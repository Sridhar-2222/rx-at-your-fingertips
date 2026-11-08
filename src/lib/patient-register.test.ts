import { describe, expect, test } from "bun:test";
import {
  ageGroup,
  blankPatient,
  bmi,
  conditionsIn,
  formProblem,
  parseSpokenPatient,
  toRow,
} from "./patient-register";

describe("voice registration", () => {
  test("English sentence fills every field it names", () => {
    const f = parseSpokenPatient(
      "Ravi Kumar, 55, male, sugar and BP, 165 cm, 70 kg, phone 98765 43210",
    );
    expect(f).toMatchObject({
      name: "Ravi Kumar",
      age: "55",
      sex: "male",
      height_cm: "165",
      weight_kg: "70",
      phone: "9876543210",
    });
    expect(f.conditions).toEqual(["diabetes", "bp"]);
  });
  test("Telugu words and feet/inches", () => {
    const f = parseSpokenPatient("లక్ష్మి 62 సంవత్సరాలు స్త్రీ థైరాయిడ్ 5 feet 2 inches 58 కిలోలు");
    expect(f).toMatchObject({
      name: "లక్ష్మి",
      age: "62",
      sex: "female",
      height_cm: "157",
      weight_kg: "58",
    });
    expect(f.conditions).toEqual(["thyroid"]);
  });
  test("'name is' and 'age' forms; insulin and dialysis kept as one condition", () => {
    const f = parseSpokenPatient("name is Suresh age 48 diabetes on insulin and dialysis");
    expect(f.name).toBe("Suresh");
    expect(f.age).toBe("48");
    expect(f.conditions).toEqual(["diabetes-insulin", "dialysis"]);
  });
  test("only what was said changes; earlier typing is kept", () => {
    const base = { ...blankPatient(), name: "Anil", note: "follow up" };
    expect(parseSpokenPatient("70 kg", base)).toMatchObject({
      name: "Anil",
      note: "follow up",
      weight_kg: "70",
      age: "",
    });
  });
  test("conditionsIn finds several", () => {
    expect(conditionsIn("bp kidney and thyroid")).toEqual(["bp", "kidney", "thyroid"]);
  });
});

describe("saving rules", () => {
  test("nothing is mandatory except one detail and consent", () => {
    expect(formProblem(blankPatient(), true)).toBe("nothing");
    expect(formProblem({ ...blankPatient(), name: "Ravi" }, false)).toBe("consent");
    expect(formProblem({ ...blankPatient(), conditions: ["bp"] }, true)).toBeNull();
    expect(formProblem({ ...blankPatient(), age: "300" }, true)).toBe("age");
  });
  test("empty fields become null", () => {
    expect(toRow({ ...blankPatient(), name: " Ravi " })).toMatchObject({
      name: "Ravi",
      phone: null,
      age: null,
      sex: null,
      conditions: [],
    });
  });
  test("BMI and age group", () => {
    expect(bmi("165", "70")).toBe(25.7);
    expect(bmi("", "70")).toBeNull();
    expect([ageGroup(8), ageGroup(16), ageGroup(40), ageGroup(70), ageGroup(null)]).toEqual([
      "child",
      "teen",
      "adult",
      "senior",
      "adult",
    ]);
  });
});

import { patientShareText } from "./patient-register";
import { staffAdded, staffInvite } from "./share-text";
test("share texts carry what staff need and nothing else", () => {
  const txt = patientShareText(
    {
      name: "Ravi",
      age: 55,
      sex: "male",
      phone: null,
      conditions: ["diabetes", "bp"],
      height_cm: 165,
      weight_kg: 70,
      note: null,
    },
    "en",
  );
  expect(txt).toBe(
    "Patient register: Ravi\nAge (years): 55 · Sex: Male\nHealth conditions: Diabetes (sugar), High BP\n165 cm · 70 kg · BMI 25.7",
  );
  expect(staffInvite("Shop 33", "en")).toContain("https://rx-fingertip.lovable.app/auth");
  expect(staffAdded("Shop 33", "a@b.in", "en")).toContain("sign in with a@b.in");
});

test("food habit by voice and on the shared text", () => {
  expect(parseSpokenPatient("Ravi 55 male non veg sugar").food).toBe("nonveg");
  expect(parseSpokenPatient("Ravi 55 male non veg sugar").name).toBe("Ravi");
  expect(parseSpokenPatient("లక్ష్మి 60 శాకాహారం").food).toBe("veg");
  expect(parseSpokenPatient("Anil eggetarian").food).toBe("egg");
  expect(toRow({ ...blankPatient(), food: "egg" })).toMatchObject({ food: "egg" });
  expect(formProblem({ ...blankPatient(), food: "veg" }, true)).toBeNull();
});

test("shared patient text starts with the hospital or doctor's name", () => {
  const r = {
    name: "Ravi",
    age: 55,
    sex: null,
    phone: null,
    conditions: [],
    height_cm: null,
    weight_kg: null,
    note: null,
  };
  expect(patientShareText(r, "en", "Dr Rao Clinic").split("\n")[0]).toBe("Dr Rao Clinic");
  expect(patientShareText(r, "en").split("\n")[0]).toBe("Patient register: Ravi");
});
