import { describe, expect, it } from "bun:test";
import { SCREENS, screenById } from "./work-screens";

describe("owner's work screens", () => {
  it("has the 32 screens in order", () => {
    expect(SCREENS.map((s) => s.id)).toEqual(Array.from({ length: 32 }, (_, i) => String(i + 1).padStart(2, "0")));
  });
  it("every button that opens a screen points at a real one", () => {
    const ids = new Set(SCREENS.map((s) => s.id));
    for (const s of SCREENS) for (const btn of s.buttons) if (btn.to) expect(ids.has(btn.to)).toBe(true);
  });
  it("opens on screen 01 and its first button leads to BHAROSE HOME", () => {
    expect(screenById(undefined).id).toBe("01");
    expect(screenById("01").buttons[0]!.to).toBe("02");
  });
});
