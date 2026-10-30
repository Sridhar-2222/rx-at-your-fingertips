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
