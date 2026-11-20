import { expect, test } from "bun:test";
import {
  clUi,
  emptyForm,
  filterListings,
  HELPLINES,
  kindLabel,
  LISTING_KINDS,
  listingErrors,
  listingErrorText,
  shortDate,
  validateListing,
  verificationState,
  type Listing,
} from "./care-listings";

const NOW = Date.parse("2026-10-29T10:00:00Z");
const base: Listing = {
  id: "1",
  kind: "lab",
  name: "B Lab",
  district: "Hyderabad",
  town: "Ameerpet",
  address: null,
  phone: "040 123456",
  open_24x7: false,
  home_collection: true,
  services: "CBC thyroid",
  timings: null,
  verification_status: "unverified",
  verified_at: null,
  active: true,
};

test("all text has English and Telugu with matching placeholders", () => {
  for (const group of [clUi, kindLabel, listingErrors]) {
    for (const [k, v] of Object.entries(group)) {
      expect(v.en.trim().length, k).toBeGreaterThan(0);
      expect(v.te.trim().length, k).toBeGreaterThan(0);
      expect((v.te.match(/\{\w+\}/g) ?? []).sort(), k).toEqual(
        (v.en.match(/\{\w+\}/g) ?? []).sort(),
      );
    }
  }
  for (const k of LISTING_KINDS) expect(kindLabel[k]).toBeDefined();
  expect(HELPLINES.map((h) => h.number)).toEqual(["108", "112", "100", "101"]);
});

test("verification badge: verified within a year, recheck after, otherwise not verified", () => {
  expect(
    verificationState(
      { verification_status: "verified", verified_at: "2026-06-01T00:00:00Z" },
      NOW,
    ),
  ).toBe("verified");
  expect(
    verificationState(
      { verification_status: "verified", verified_at: "2025-06-01T00:00:00Z" },
      NOW,
    ),
  ).toBe("recheck");
  expect(verificationState({ verification_status: "verified", verified_at: null }, NOW)).toBe(
    "unverified",
  );
  expect(
    verificationState(
      { verification_status: "unverified", verified_at: "2026-06-01T00:00:00Z" },
      NOW,
    ),
  ).toBe("unverified");
});

test("filtering by group, district, 24h and words; verified first", () => {
  const rows: Listing[] = [
    base,
    {
      ...base,
      id: "2",
      name: "A Lab",
      verification_status: "verified",
      verified_at: "2026-10-01T00:00:00Z",
    },
    { ...base, id: "3", name: "C Lab", active: false },
    {
      ...base,
      id: "4",
      kind: "blood_bank",
      name: "Blood Bank",
      district: "Warangal",
      open_24x7: true,
    },
    {
      ...base,
      id: "5",
      kind: "emergency",
      name: "Casualty",
      district: "Hyderabad",
      open_24x7: false,
    },
  ];
  expect(filterListings(rows, "labs", "", "", false, NOW).map((r) => r.id)).toEqual(["2", "1"]);
  expect(filterListings(rows, "labs", "thyroid ameerpet", "", false, NOW).length).toBe(2);
  expect(filterListings(rows, "labs", "xray", "", false, NOW).length).toBe(0);
  expect(filterListings(rows, "emergency", "", "", false, NOW).map((r) => r.id)).toEqual([
    "4",
    "5",
  ]);
  expect(filterListings(rows, "emergency", "", "", true, NOW).map((r) => r.id)).toEqual(["4"]);
  expect(filterListings(rows, "emergency", "", "Hyderabad", false, NOW).map((r) => r.id)).toEqual([
    "5",
  ]);
});

test("form validation mirrors the database", () => {
  const f = { ...emptyForm(), name: "Lab One", district: "Hyd", town: "Hyd" };
  expect(validateListing(f)).toBeNull();
  expect(validateListing({ ...f, name: "X" })).toBe("bad_name");
  expect(validateListing({ ...f, town: " " })).toBe("bad_name");
  expect(validateListing({ ...f, phone: "+91 98480-12345" })).toBeNull();
  expect(validateListing({ ...f, phone: "call me" })).toBe("bad_phone");
  expect(validateListing({ ...f, services: "x".repeat(501) })).toBe("text_too_long");
});

test("dates and errors", () => {
  expect(shortDate("2026-10-29T10:00:00Z")).toBe("29 Oct 2026");
  expect(shortDate("nope")).toBe("");
  expect(listingErrorText("ERROR: note_required").en).toContain("how you confirmed");
  expect(listingErrorText("weird").en).toBe(listingErrors.generic!.en);
});

import { sideList, AMBULANCE_LINES } from "./care-listings";
test("side button: 108 first, transport kind exists, verified and 24h first, phone required", () => {
  expect(AMBULANCE_LINES[0]?.number).toBe("108");
  expect(LISTING_KINDS).toContain("transport");
  const base = { district: "Karimnagar", town: "Karimnagar", address: null, home_collection: false, services: null, timings: null, verified_at: null, active: true };
  const rows = [
    { ...base, id: "1", kind: "transport", name: "B auto", phone: "9000000001", open_24x7: false, verification_status: "unverified" },
    { ...base, id: "2", kind: "transport", name: "A auto", phone: "9000000002", open_24x7: true, verification_status: "unverified" },
    { ...base, id: "3", kind: "transport", name: "C auto", phone: "9000000003", open_24x7: false, verification_status: "verified", verified_at: "2026-11-01" },
    { ...base, id: "4", kind: "transport", name: "No phone", phone: null, open_24x7: true, verification_status: "verified" },
    { ...base, id: "5", kind: "ambulance", name: "Amb", phone: "9000000005", open_24x7: true, verification_status: "unverified" },
  ];
  expect(sideList(rows, "transport").map((r) => r.id)).toEqual(["3", "2", "1"]);
  expect(sideList(rows, "ambulance").map((r) => r.id)).toEqual(["5"]);
});

import { emergencyHospitals } from "./care-listings";
test("emergency hospitals: phone required, government first, words filter", () => {
  const h = (id: string, name: string, type: string, phone: string | null, town = "Karimnagar") => ({ id, hospital_name: name, city_or_mandal: town, district: "Karimnagar", contact_number: phone, facility_type: type, verification_status: "unverified" });
  const rows = [h("1", "Apollo Reach", "Multi-Specialty Hospital", "0878111"), h("2", "Govt Hospital", "Government Hospital", "0878222"), h("3", "No Phone", "Hospital", null), h("4", "Sai Nursing", "Nursing Home", "0878333", "Huzurabad")];
  expect(emergencyHospitals(rows, "").map((r) => r.id)).toEqual(["2", "1", "4"]);
  expect(emergencyHospitals(rows, "huzurabad").map((r) => r.id)).toEqual(["4"]);
});
