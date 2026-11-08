import { describe, expect, test } from "bun:test";
import { commandText, matchCommand, STARTERS, type TeamCommand } from "./team-commands";

const cmds: TeamCommand[] = [
  {
    id: "1",
    name: "7-day diet plan",
    instruction: "Make a 7-day plan.",
    needs_photos: false,
    answer_lang: "te+en",
  },
  {
    id: "2",
    name: "Check product details",
    instruction: "Check each product.",
    needs_photos: true,
    answer_lang: "te+en",
  },
];

describe("team commands", () => {
  test("message = instruction + details + language", () => {
    expect(commandText(cmds[0]!, "diabetes, 55, male, veg")).toBe(
      "Make a 7-day plan.\nDetails: diabetes, 55, male, veg\nReply in Telugu and English: give each point in both languages.",
    );
    expect(commandText({ instruction: "Do it.", answer_lang: null })).toBe("Do it.");
  });
  test("a spoken command is found, with the rest as details", () => {
    expect(matchCommand("7 day diet plan for diabetes 55 male", cmds)).toMatchObject({
      cmd: { id: "1" },
    });
    expect(matchCommand("7-day diet plan for diabetes 55 male", cmds)?.details).toBe(
      "for diabetes 55 male",
    );
    expect(matchCommand("please check all 10 products details in telugu", cmds)).toMatchObject({
      cmd: { id: "2" },
    });
    expect(matchCommand("weather tomorrow", cmds)).toBeNull();
  });
  test("every role has starters with a name and instruction", () => {
    for (const k of ["hospital", "clinic", "chemist", "distributor"]) {
      expect(STARTERS[k]!.length).toBeGreaterThan(0);
      for (const s of STARTERS[k]!)
        expect(s.name.length > 0 && s.instruction.length > 20).toBe(true);
    }
  });
});
test("leading 'please' is dropped from the details", () => {
  expect(
    matchCommand("please check all 10 products details in telugu", [
      {
        id: "2",
        name: "Check product details",
        instruction: "x",
        needs_photos: true,
        answer_lang: null,
      },
    ])?.details,
  ).toBe("all 10 products in telugu");
});
