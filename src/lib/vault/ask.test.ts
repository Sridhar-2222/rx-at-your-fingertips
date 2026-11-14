import { expect, test } from "bun:test";
import { askPrompt, pickContext, toAnswer, validateAsk } from "./ask";

const items = [
  { id: "a", text: "Fridge warranty card · LG · ends March 2027" },
  { id: "b", text: "Electricity bill October 1,240 rupees" },
  { id: "c", text: "Recipe: sambar" },
];

test("only items sharing words with the question are picked; nothing matches = nothing sent", () => {
  expect(pickContext("When does my fridge warranty end?", items).map((x) => x.id)).toEqual(["a"]);
  expect(pickContext("electricity bill amount", items)[0]!.id).toBe("b");
  expect(pickContext("passport number", items)).toEqual([]);
  expect(pickContext("what is the", items)).toEqual([]); // only stop words
});

test("server refuses requests without consent or with odd input", () => {
  const ok = { consent: true, question: "fridge warranty?", items: [items[0]] };
  expect(validateAsk(ok).items).toHaveLength(1);
  for (const bad of [
    { ...ok, consent: false },
    { ...ok, question: "" },
    { ...ok, question: "x".repeat(301) },
    { ...ok, items: [] },
    { ...ok, items: [{ id: "a b c", text: "x" }] },
    { ...ok, items: [{ id: "a", text: "x".repeat(401) }] },
    { ...ok, items: Array.from({ length: 26 }, (_, i) => ({ id: `i${i}`, text: "x" })) },
    null,
  ]) expect(() => validateAsk(bad)).toThrow();
});

test("sources must be ids that were sent; invented ids are dropped", () => {
  const out = toAnswer({ answer: " Ends March 2027. ", sources: ["a", "zzz", "a", 5] }, [items[0]!]);
  expect(out).toEqual({ answer: "Ends March 2027.", sources: ["a"] });
  expect(toAnswer({}, [items[0]!])).toEqual({ answer: "", sources: [] });
});

test("prompt forbids outside knowledge and medical dosing, and asks for JSON", () => {
  const s = askPrompt("fridge?", [items[0]!], "te");
  expect(s).toContain("ONLY their own saved items");
  expect(s).toContain("medical dosing");
  expect(s).toContain("Telugu");
  expect(s).toContain("id=a");
});
