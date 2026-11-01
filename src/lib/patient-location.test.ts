import { describe, expect, test } from "bun:test";
import { canConfirmShare, capturePin, createLocationRun, deliveryMessage, GPS_OPTIONS, gpsError, isLocationCommand, mapsLink, POOR_ACCURACY_METRES, shareError } from "./patient-location";

const pin = { latitude: 17.385, longitude: 78.4867, accuracy: 24, capturedAt: Date.UTC(2026, 10, 1, 4, 51) };
describe("patient-initiated location sharing", () => {
  test("only explicit EN/TE location commands request GPS; spoken coordinates are never parsed", () => {
    for (const text of ["send my location", "Share my current location!", "please share my location", "నా లొకేషన్ పంపండి", "నా ప్రస్తుత స్థానం పంపు", "నా లొకేషన్ షేర్ చేయండి"]) expect(isLocationCommand(text)).toBe(true);
    for (const text of ["17.385, 78.4867", "share my prescription", "do not share my location", "my house is near the temple", "నా ఇంటి నంబర్ 17"]) expect(isLocationCommand(text)).toBe(false);
  });
  test("one fresh fix requested with bounded timeout", () => {
    expect(GPS_OPTIONS).toEqual({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
  test("invalid GPS values are rejected rather than guessed", () => {
    const position = (latitude: number, longitude: number, accuracy: number, timestamp = pin.capturedAt) => ({ coords: { latitude, longitude, accuracy } as GeolocationCoordinates, timestamp });
    expect(capturePin(position(17.385, 78.4867, 24))).toEqual(pin);
    for (const p of [position(NaN, 0, 1), position(91, 0, 1), position(0, 181, 1), position(0, 0, -1), position(0, 0, Infinity), position(0, 0, 1, 0)]) expect(capturePin(p)).toBeNull();
    expect(capturePin(position(0, 0, 0))?.latitude).toBe(0);
  });
  test("confirmation and recipient choice required for GPS or manual sharing", () => {
    expect(canConfirmShare(false, true, pin, "")).toBe(false);
    expect(canConfirmShare(true, false, pin, "")).toBe(false);
    expect(canConfirmShare(true, true, null, " ")).toBe(false);
    expect(canConfirmShare(true, true, pin, "")).toBe(true);
    expect(canConfirmShare(true, true, null, "House 12, temple road")).toBe(true);
  });
  test("no-link message names no invented contact and supports reviewed external recipient choice", () => {
    expect(deliveryMessage("", "", pin, "en")).toContain("My delivery location for my chemist.");
    expect(deliveryMessage("", "", pin, "te")).toContain("నా మెడికల్ షాప్ కోసం");
    expect(canConfirmShare(true, true, pin, "")).toBe(true);
    expect(canConfirmShare(false, true, pin, "")).toBe(false);
  });
  test("pin, accuracy and IST capture time travel separately from optional address", () => {
    expect(mapsLink(pin)).toBe("https://www.google.com/maps/search/?api=1&query=17.385,78.4867");
    const text = deliveryMessage("Chosen chemist", "House 12", pin, "en");
    expect(text).toContain(mapsLink(pin)); expect(text).toContain("24 m"); expect(text).toContain("IST"); expect(text).toContain("House 12"); expect(text).toContain("not continuous tracking");
    expect(deliveryMessage("Shop", "House 12", null, "en")).toBe("My delivery location for Shop.\nHouse / landmark: House 12");
    expect(deliveryMessage("షాప్", "ఇల్లు 12", pin, "te")).toContain("ఇల్లు 12");
  });
  test("late capture and voice results cannot cross clear, recipient change or unmount", () => {
    const guard = createLocationRun();
    for (let i = 0; i < 3; i++) { const run = guard.begin(); expect(guard.accepts(run)).toBe(true); guard.invalidate(); expect(guard.accepts(run)).toBe(false); }
    const old = guard.begin(); const next = guard.begin(); expect(guard.accepts(old)).toBe(false); expect(guard.accepts(next)).toBe(true);
  });
  test("permission/timeout/unavailable errors and cancelled shares are distinguished", () => {
    expect(gpsError(1)).toBe("denied"); expect(gpsError(2)).toBe("unavailable"); expect(gpsError(3)).toBe("timeout");
    expect(shareError(new DOMException("Cancelled", "AbortError"))).toBe("cancelled");
    expect(shareError(new Error("failed"))).toBe("shareFailed");
  });
  test("poor accuracy warning threshold uses metres and does not adjust coordinates", () => {
    expect(POOR_ACCURACY_METRES).toBe(100);
    const p = capturePin({ coords: { ...pin, accuracy: 800 } as GeolocationCoordinates, timestamp: pin.capturedAt });
    expect(p?.accuracy).toBe(800); expect(p?.latitude).toBe(17.385);
  });
});