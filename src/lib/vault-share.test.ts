import { expect, test } from "bun:test";
import {
	daysLabel,
	SHARE_DAYS,
	timeLeft,
	timeLeftText,
	viewedText,
	vsUi,
} from "./vault-share";

test("every text has English and Telugu with the same placeholders", () => {
  for (const [k, v] of Object.entries(vsUi)) {
    expect(v.en.trim().length, k).toBeGreaterThan(0);
    expect(v.te.trim().length, k).toBeGreaterThan(0);
    expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual((v.en.match(/\{\w+\}/g) ?? []).sort());
  }
  for (const d of SHARE_DAYS) expect(daysLabel[d]).toBeDefined();
});

test("time left picks a readable unit and ends at expiry", () => {
  const now = Date.parse("2026-10-29T10:00:00Z");
  expect(timeLeft("2026-11-05T10:00:00Z", now)).toEqual({ unit: "d", n: 7 });
  expect(timeLeft("2026-10-30T10:00:00Z", now)).toEqual({ unit: "h", n: 24 });
  expect(timeLeft("2026-10-29T12:30:00Z", now)).toEqual({ unit: "h", n: 2 });
  expect(timeLeft("2026-10-29T10:00:30Z", now)).toEqual({ unit: "m", n: 1 });
  expect(timeLeft("2026-10-29T10:00:00Z", now)).toBeNull();
  expect(timeLeft("not a date", now)).toBeNull();
  const en = (s: { en: string }) => s.en;
  expect(timeLeftText("2026-10-29T12:30:00Z", now, en)).toBe("ends in 2 h");
  expect(timeLeftText("2026-10-29T09:00:00Z", now, en)).toBeNull();
});

test("opened count reads 1 time / 2 times in both languages", () => {
	const en = (s: { en: string }) => s.en;
	const te = (s: { te: string }) => s.te;
	expect(viewedText(1, en)).toBe("opened 1 time");
	expect(viewedText(2, en)).toBe("opened 2 times");
	expect(viewedText(12, en)).toBe("opened 12 times");
	expect(viewedText(1, te)).toBe("{n} సారి తెరిచారు");
	expect(viewedText(2, te)).toBe("{n} సార్లు తెరిచారు");
	expect(viewedText(11, te)).toBe("11  సార్లు తెరిచారు");
});
