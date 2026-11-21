import { describe, expect, test } from "bun:test";
import { cleanPhone, cleanPlace, distanceKm, distanceText, inIndia, mapUrl, minutesAgo, roundCoord, waiting, type Trip } from "./transport-trips";

const t = (id: string, lat: number, lng: number, created: string, status = "open", exp = "2099-01-01T00:00:00Z"): Trip =>
  ({ id, user_id: "u", to_place: "X", lat, lng, phone: null, status, created_at: created, expires_at: exp });
describe("transport trips", () => {
  test("place names in Telugu and English", () => {
    expect(cleanPlace("  మానకొండూర్ ")).toBe("మానకొండూర్");
    expect(cleanPlace("Manakondur!!")).toBe("Manakondur");
    expect(cleanPlace("a")).toBeNull();
  });
  test("coords", () => {
    expect(roundCoord(18.438612)).toBe(18.4386);
    expect(inIndia(18.43, 79.12)).toBe(true);
    expect(inIndia(51.5, -0.1)).toBe(false);
  });
  test("phone optional and checked", () => {
    expect(cleanPhone("90000 00081")).toBe("90000 00081");
    expect(cleanPhone("abc")).toBeNull();
  });
  test("distance", () => {
    const d = distanceKm({ lat: 18.4386, lng: 79.1288 }, { lat: 18.4486, lng: 79.1288 });
    expect(d).toBeGreaterThan(1.0);
    expect(d).toBeLessThan(1.2);
    expect(distanceText(0.45, false)).toBe("450 m");
    expect(distanceText(2.34, true)).toBe("2.3 కి.మీ.");
  });
  test("waiting: open only, nearest first", () => {
    const list = [t("far", 18.6, 79.1, "2026-11-21T05:00:00Z"), t("near", 18.44, 79.13, "2026-11-21T04:00:00Z"), t("gone", 18.44, 79.13, "2026-11-21T05:00:00Z", "cancelled"), t("old", 18.44, 79.13, "2026-11-21T05:00:00Z", "open", "2000-01-01T00:00:00Z")];
    expect(waiting(list, { lat: 18.4386, lng: 79.1288 }).map((x) => x.id)).toEqual(["near", "far"]);
    expect(waiting(list, null).map((x) => x.id)).toEqual(["far", "near"]);
  });
  test("map link and time", () => {
    expect(mapUrl({ lat: 18.4386, lng: 79.1288 })).toContain("18.4386,79.1288");
    expect(minutesAgo("2026-11-21T05:00:00Z", Date.parse("2026-11-21T05:07:00Z"))).toBe("7 min ago");
  });
});
