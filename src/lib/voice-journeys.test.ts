import { describe, expect, it } from "vitest";
import {
  amountIn, answer, itemsIn, JOURNEYS, journeysFor, nextStep, phoneIn, pickChoice, prescriptionLines, reminderMessage, saidNo,
  type Draft, type Journey,
} from "./voice-journeys";

const J = (id: string) => JOURNEYS.find((j) => j.id === id) as Journey;
/** Walk a journey with spoken answers; returns the final draft and step (-1 = read-back). */
function walk(j: Journey, start: Draft, said: (string | { pick: string })[]) {
  let d = start, i = nextStep(j, d, 0);
  for (const s of said) {
    const step = j.steps[i]!;
    const opts = step.choices === "shops" ? [{ id: "s1", label: "Sai Medicals" }, { id: "s2", label: "Ravi Pharmacy" }] : undefined;
    const picked = typeof s === "object" ? opts?.find((o) => o.label === s.pick) : undefined;
    const r = answer(j, i, d, typeof s === "string" ? s : s.pick, picked);
    if ("again" in r) throw new Error("again at " + step.key + ": " + r.again.en);
    d = r.draft; i = r.next;
  }
  return { d, i };
}

describe("understanding", () => {
  it("reads amounts in digits, English and Telugu words", () => {
    expect(amountIn("5000")).toBe(5000);
    expect(amountIn("₹ 12,500 rupees")).toBe(12500);
    expect(amountIn("five thousand")).toBe(5000);
    expect(amountIn("2 thousand 500")).toBe(2500);
    expect(amountIn("ఐదు వేలు")).toBe(5000);
    expect(amountIn("1.5 lakh")).toBe(150000);
    expect(amountIn("nothing")).toBeNull();
  });
  it("reads Indian mobile numbers said with spaces", () => {
    expect(phoneIn("98480 12345")).toBe("9848012345");
    expect(phoneIn("plus 91 9848012345")).toBe("9848012345");
    expect(phoneIn("12345")).toBeNull();
  });
  it("splits a spoken order into items with quantities", () => {
    expect(itemsIn("dolo 650 two strips and pan 40")).toEqual([{ name: "dolo 650", qty: 2 }, { name: "pan 40", qty: 1 }]);
  });
  it("picks a choice only when one clearly matches", () => {
    const c = [{ id: "a", label: "Sai Medicals" }, { id: "b", label: "Sai Ram Pharmacy" }, { id: "c", label: "Ravi Pharmacy" }];
    expect(pickChoice("ravi", c)?.id).toBe("c");
    expect(pickChoice("sai", c)).toBeNull();
    expect(pickChoice("sai medicals", c)?.id).toBe("a");
  });
  it("understands no in English, Telugu and Hindi", () => {
    for (const s of ["No", "వద్దు", "లేదు", "नहीं", "skip"]) expect(saidNo(s)).toBe(true);
    expect(saidNo("dolo")).toBe(false);
  });
});

describe("journeys per role", () => {
  it("patients get orders and nearby help; businesses get their own tasks", () => {
    expect(journeysFor(["patient"]).map((j) => j.id)).toEqual(["order", "nearby"]);
    expect(journeysFor(["patient", "distributor"]).map((j) => j.id)).toEqual(["order", "ask_shop", "remind", "nearby"]);
    expect(journeysFor(["patient", "clinic"]).map((j) => j.id)).toContain("prescription");
    expect(journeysFor(["patient", "hospital"]).map((j) => j.id)).toContain("register");
  });
  it("every journey ends with a read-back and an explicit button", () => {
    for (const j of JOURNEYS) { expect(j.doIt.en.length).toBeGreaterThan(3); expect(j.doIt.te.length).toBeGreaterThan(3); for (const s of j.steps) expect(s.ask.te).toBeTruthy(); }
  });
});

describe("walking a journey by voice", () => {
  it("order: medicines, more, shop, note → read-back", () => {
    const { d, i } = walk(J("order"), {}, ["dolo 650 two strips", "pan 40", { pick: "Ravi Pharmacy" }, "no"]);
    expect(i).toBe(-1);
    expect(d.items).toEqual([{ name: "dolo 650", qty: 2 }, { name: "pan 40", qty: 1 }]);
    expect(J("order").review(d, "en")).toContain("Shop: Ravi Pharmacy");
  });
  it("order with one shop skips the shop question", () => {
    const one = { shop: { id: "s1", label: "Sai Medicals" } };
    const { i } = walk(J("order"), one, ["dolo 650", "no", "no"]);
    expect(i).toBe(-1);
  });
  it("asks again instead of guessing", () => {
    const j = J("remind");
    const d = { shop: { id: "s1", label: "Sai" }, name: "Kumar" };
    const r = answer(j, 2, d, "some money");
    expect("again" in r).toBe(true);
  });
  it("never takes passwords or codes", () => {
    const r = answer(J("remind"), 1, { shop: { id: "s1", label: "Sai" } }, "my password is 1234");
    expect("again" in r).toBe(true);
  });
  it("register: name, age and sex, problems, phone, body → saved form", () => {
    const one = { shop: { id: "h1", label: "City Hospital" } };
    const { d, i } = walk(J("register"), one, ["Ravi Kumar", "55 male", "sugar and BP", "98480 12345", "165 cm 70 kg"]);
    expect(i).toBe(-1);
    const f = d.form as { name: string; age: string; sex: string; conditions: string[]; phone: string; height_cm: string; weight_kg: string };
    expect(f.name).toBe("Ravi Kumar");
    expect(f.age).toBe("55");
    expect(f.sex).toBe("male");
    expect(f.conditions.length).toBeGreaterThan(0);
    expect(f.phone).toBe("9848012345");
    expect(f.height_cm).toBe("165");
    expect(f.weight_kg).toBe("70");
    expect(J("register").tick).toBeTruthy();
  });
  it("prescription: medicines split on 'next', advice, review days", () => {
    const one = { shop: { id: "c1", label: "Dr Rao Clinic" } };
    const { d, i } = walk(J("prescription"), one, ["Lakshmi 40", "Metformin 500 after food twice daily 30 days next Amlodipine 5 morning", "no", "fasting sugar test", "30"]);
    expect(i).toBe(-1);
    const lines = prescriptionLines(d, "en");
    expect(lines[0]).toBe("Dr Rao Clinic");
    expect(lines).toContain("1. Metformin 500 after food twice daily 30 days");
    expect(lines).toContain("2. Amlodipine 5 morning");
    expect(lines).toContain("Review after 30 days");
  });
  it("reminder message is polite and has the amount", () => {
    expect(reminderMessage("Kumar", 5000, "en")).toContain("₹5,000");
    expect(reminderMessage("Kumar", 5000, "te")).toContain("బాకీ ₹5,000");
  });
});
