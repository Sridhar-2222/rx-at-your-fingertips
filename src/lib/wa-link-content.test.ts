import { expect, test } from "bun:test";
import { isRecentLink, linkMessageUrl, maskNumber, waLinkUi } from "./wa-link-content";
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";
import { commandOf } from "./wa-ops";
import { BOT_NUMBER as ROLE_BOT } from "./role-vault";
import { BOT_NUMBER as GO_BOT } from "./wa-go";

test("the one-tap link sends exactly the command the bot understands", () => {
  const url = linkMessageUrl("+1 555 145 5973", "042917");
  expect(url).toBe("https://wa.me/15551455973?text=LINK%20042917");
  expect(commandOf(decodeURIComponent(url.split("text=")[1]!))).toEqual({ t: "link", code: "042917" });
  expect(WHATSAPP_BOT_NUMBER).toMatch(/^[0-9]{10,15}$/);
});

test("only the last four digits are ever shown", () => {
  expect(maskNumber("919876543210")).toBe("…3210");
  expect(maskNumber("12")).toBe("…");
});

test("all page text has real Telugu", () => {
  for (const s of Object.values(waLinkUi)) expect(/[ఀ-౿]/.test(s.te)).toBe(true);
});

test("a fresh link is flagged on the home screen for a week, then not", () => {
  const now = new Date("2026-11-06T00:00:00Z");
  expect(isRecentLink("2026-11-05T23:00:00Z", now)).toBe(true);
  expect(isRecentLink("2026-10-30T00:00:01Z", now)).toBe(true);
  expect(isRecentLink("2026-10-29T23:59:59Z", now)).toBe(false);
  expect(isRecentLink("2026-11-07T00:00:00Z", now)).toBe(false);
  expect(isRecentLink(null, now)).toBe(false);
  expect(isRecentLink("not a date", now)).toBe(false);
});

test("the link page sends codes to the live Bharose AI number, not the old Meta test number", () => {
  expect(WHATSAPP_BOT_NUMBER).toBe(ROLE_BOT);
  expect(WHATSAPP_BOT_NUMBER).toBe(GO_BOT);
  expect(WHATSAPP_BOT_NUMBER).not.toBe("15551455973");
});

test("the page never offers medicine ordering or health papers on WhatsApp, and never says app", () => {
  const { whatMedicine, whatPhoto, ...rest } = waLinkUi;
  for (const s of Object.values(rest)) {
    expect(s.en).not.toMatch(/\b(order|medicine|prescription|report|dolo)\b/i);
    expect(s.en).not.toMatch(/\bapp\b/i);
    expect(s.te).not.toMatch(/యాప్|మందు|ప్రిస్క్రిప్షన్/);
  }
  // The two lines that name them only say they stay on the page.
  expect(whatMedicine.en).toContain("only on the page");
  expect(whatPhoto.en).toContain("never on WhatsApp");
});
