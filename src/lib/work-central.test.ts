import { describe, expect, test } from "bun:test";
import { EMERGENCY, WORK_GROUPS, actionLink } from "./work-central";
import { pageStays } from "./bot-only";
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";

describe("Fingertip Work central page", () => {
  test("both sides, business and business opportunities on one page", () => {
    expect(WORK_GROUPS.map((g) => g.id)).toEqual(["want", "give", "business"]);
    const ids = WORK_GROUPS.flatMap((g) => g.actions.map((a) => a.id));
    expect(ids).toEqual(["worker", "seeker", "employer", "jobpost", "business", "opportunities"]);
  });
  test("every button opens the live bot number; no medicine words", () => {
    for (const a of WORK_GROUPS.flatMap((g) => g.actions)) {
      expect(actionLink(a).startsWith(`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=`)).toBe(true);
      expect(`${a.te} ${a.en} ${a.sub} ${a.word}`).not.toMatch(/medicine|order|prescription|మందు/i);
    }
  });
  test("emergency numbers and the page stays open in bot-only mode", () => {
    expect(EMERGENCY.map((e) => e.n)).toEqual(["108", "100", "101", "112"]);
    expect(pageStays("/work")).toBe(true);
  });
});
