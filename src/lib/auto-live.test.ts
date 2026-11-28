import { expect, test } from "bun:test";
import { ago, gpsFresh, mapLink, phoneShow, rideState } from "./auto-live";

test("ride states in plain words", () => {
  expect(rideState({ status: "AWAITING_LOCATION", started_at: null, destination: null, cancel_reason: null }).en).toContain("pick a place");
  expect(rideState({ status: "CONFIRMED", started_at: null, destination: "KAMAN", cancel_reason: null }).en).toBe("Driver coming");
  expect(rideState({ status: "CONFIRMED", started_at: "2026-11-26T06:00:00Z", destination: "KAMAN", cancel_reason: null }).en).toBe("Trip started");
  expect(rideState({ status: "NO_AUTO", started_at: null, destination: "KAMAN", cancel_reason: null }).tone).toBe("bad");
});
test("GPS fresh only for 3 minutes, and time ago", () => {
  const now = Date.parse("2026-11-26T06:10:00Z");
  expect(gpsFresh("2026-11-26T06:08:00Z", now)).toBe(true);
  expect(gpsFresh("2026-11-26T06:06:00Z", now)).toBe(false);
  expect(gpsFresh(null, now)).toBe(false);
  expect(ago("2026-11-26T06:09:50Z", now)).toBe("10 s ago");
  expect(ago("2026-11-26T06:00:00Z", now)).toBe("10 min ago");
});
test("map link and phone", () => {
  expect(mapLink(null, 1)).toBeNull();
  expect(mapLink(18.4, 79.1)).toBe("https://www.google.com/maps?q=18.4,79.1");
  expect(phoneShow("919885035970")).toBe("98850 35970");
});
test("the screen never asks for codes or PINs", async () => {
  const screen = await Bun.file(new URL("../routes/_authenticated/auto-live.tsx", import.meta.url)).text();
  expect(screen).not.toMatch(/pair_code|ride_code|key_hash/);
});
test("people: invites, numbers and plain errors", async () => {
  const { driverInvite, customerInvite, waNumber, waSend, addError, APK_URL, BOOK_URL } = await import("./auto-live");
  expect(waNumber("98850 35970")).toBe("919885035970");
  expect(waNumber("+91 98850-35970")).toBe("919885035970");
  const d = driverInvite("Sai", "919885035970", "556631");
  expect(d).toContain("9885035970"); expect(d).toContain("556631"); expect(d).toContain(APK_URL);
  expect(customerInvite("Lavanya")).toContain(BOOK_URL);
  expect(waSend("9885035970", "a b")).toBe("https://wa.me/919885035970?text=a%20b");
  expect(addError("ERROR: already_added").en).toContain("Already added");
  // Rule 00: the messages never mention medicines.
  expect(d + customerInvite("x")).not.toMatch(/medicine|మందు|order|bill/i);
});
