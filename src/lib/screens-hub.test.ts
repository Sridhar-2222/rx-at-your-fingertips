import { expect, test } from "bun:test";
import { LIBRARY, SCREENS } from "./screens-hub";
import { pageStays } from "./bot-only";
test("every hub screen stays open in bot-only mode", () => { for (const s of [...SCREENS, ...LIBRARY]) expect(pageStays(s.href.split("?")[0]!)).toBe(true); });
test("paused auto screens are not in the hub", () => { expect(SCREENS.some((s) => s.href === "/passenger" || s.href === "/driver")).toBe(false); });
