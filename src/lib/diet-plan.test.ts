import { describe, expect, test } from "bun:test";
import { CONDITIONS, conditionIn, dietPrompt, isDietQuestion } from "./diet-plan";

describe("diet plan question for Meta AI", () => {
  test("built only from the choices, with the safety line and language", () => {
    const q = dietPrompt({ condition: "diabetes", age: "senior", food: "veg", lang: "te" })!;
    expect(q).toContain(
      "precise 7-day South Indian (Telugu home food) vegetarian diet plan for an older adult aged 60 or more with Type 2 diabetes.",
    );
    expect(q).toContain("Day 1 to Day 7");
    expect(q).toContain("exact quantity in grams or ml AND a household measure");
    expect(q).toContain("daily calorie and protein target");
    expect(q).toContain("weekly grocery list");
    expect(q).toContain("Follow your doctor's advice");
    expect(q).toContain("Reply in Telugu");
    expect(q).toContain("Do not mention medicine doses");
  });
  test("missing or unknown choices give no question", () => {
    expect(dietPrompt({ condition: "", age: "adult", food: "veg", lang: "en" })).toBeNull();
    expect(dietPrompt({ condition: "diabetes", age: "x", food: "veg", lang: "en" })).toBeNull();
  });
  test("conditions where amounts matter are marked for a doctor check", () => {
    const check = CONDITIONS.filter((c) => c.doctorCheck).map((c) => c.id);
    expect(check).toEqual(["diabetes-insulin", "kidney", "dialysis", "pregnancy", "blood-thinner"]);
  });
});

describe("spotting a diet question in Say it", () => {
  test("English, Telugu and Hindi", () => {
    expect(isDietQuestion("diet for diabetes")).toBe(true);
    expect(isDietQuestion("షుగర్ ఉన్నవారికి ఆహారం")).toBe(true);
    expect(isDietQuestion("what to eat in typhoid")).toBe(true);
    expect(isDietQuestion("Dolo 650 side effects")).toBe(false);
  });
  test("the condition is found, specific ones first", () => {
    expect(conditionIn("diet for sugar")).toBe("diabetes");
    expect(conditionIn("diabetes on insulin diet")).toBe("diabetes-insulin");
    expect(conditionIn("dialysis patient food")).toBe("dialysis");
    expect(conditionIn("కిడ్నీ ఆహారం")).toBe("kidney");
    expect(conditionIn("food for bp")).toBe("bp");
    expect(conditionIn("healthy food")).toBeNull();
  });
});

test("from the patient record: sex, weight, height and BMI, never a name", () => {
  const q = dietPrompt({
    condition: "bp",
    age: "adult",
    food: "nonveg",
    lang: "en",
    sex: "male",
    weightKg: "70",
    heightCm: "165",
  })!;
  expect(q).toContain(
    "non-vegetarian diet plan for an adult man with high blood pressure (hypertension) (weight 70 kg, height 165 cm, BMI 25.7).",
  );
});

import { senderName } from "./diet-plan";
test("sender name on a diet chart is short plain text", () => {
  expect(senderName("  Sri Sai   Hospital ")).toBe("Sri Sai Hospital");
  expect(senderName("<b>x</b>")).toBe("b x /b");
  expect(senderName("a".repeat(200))?.length).toBe(80);
  expect(senderName(5)).toBeUndefined();
});
