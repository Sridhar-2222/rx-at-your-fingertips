import { expect, test } from "bun:test";
import { linkMessageUrl, maskNumber, waLinkUi } from "./wa-link-content";
import { WHATSAPP_BOT_NUMBER } from "./launch-flags";
import { commandOf } from "./wa-ops";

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
