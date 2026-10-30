import { expect, test } from "bun:test";
import { distributorInviteMessage, patientJoinMessage, waShareUrl } from "./whatsapp-share";

test("share link opens WhatsApp with the message, safely encoded", () => {
  const u = waShareUrl("Hi & welcome\nలింక్");
  expect(u.startsWith("https://wa.me/?text=")).toBe(true);
  expect(decodeURIComponent(u.split("text=")[1]!)).toBe("Hi & welcome\nలింక్");
});

test("messages are Telugu first, carry only the link or code, no health data", () => {
  const j = patientJoinMessage("TEST Medicals", "https://rx-fingertip.lovable.app/join/ABCD2345");
  expect(j.indexOf("మా షాప్")).toBeLessThan(j.indexOf("Open this link"));
  expect(j).toContain("/join/ABCD2345");
  const d = distributorInviteMessage(
    "TEST Pharma",
    "ABCD-2345",
    "https://rx-fingertip.lovable.app/",
  );
  expect(d).toContain("ABCD-2345");
  expect(d).toContain("https://rx-fingertip.lovable.app/orders");
  for (const m of [j, d]) expect(m).not.toMatch(/prescription|medicine name|₹/i);
});
