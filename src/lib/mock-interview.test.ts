import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { questions, result, scoreAnswer, SECTORS } from "./mock-interview";

const bot = readFileSync("whatsapp/smooth-responder-v36/mock.ts", "utf8");
const app = readFileSync("src/lib/mock-interview.ts", "utf8");
const block = (s: string) => s.slice(s.indexOf("const GENERAL"), s.indexOf("/** Professional speech"));

test("questions and scoring are the bot's, byte for byte", () => expect(block(app)).toBe(block(bot)));
test("8 sectors, 5 questions each, other = general", () => {
  expect(SECTORS.length).toBe(8);
  for (let g = -1; g < 8; g++) expect(questions(g).length).toBe(5);
});
test("scoring", () => {
  expect(scoreAnswer("ok").pts).toBe(0);
  expect(scoreAnswer("I worked 3 years as a staff nurse in a district hospital.").pts).toBe(3);
  expect(result([3, 3, 3, 3, 3], ["Thank you sir. I have 3 years."]).total).toBe(15);
});
