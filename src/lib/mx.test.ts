import { describe, expect, test } from "bun:test";
import { addItems, cleanWord, validEmail, wordFromName, feePaid, indiaToday, mxError, pageShareText, pageUrl, parsePostSpeech, parseProfileSpeech, sideLabel, splitItems, validPhone, validUpi, validWord } from "./mx";

// The admin's own list (the app ships none).
const cats = ["Staff nurse", "Lab technician", "Pharmacist", "Ward boy / aaya"];

describe("page words", () => {
  test("3-12 letters/numbers, not only digits", () => {
    expect(validWord("HJOBS")).toBe(true);
    expect(validWord("AB")).toBe(false);
    expect(validWord("1234")).toBe(false);
    expect(validWord("hjobs")).toBe(false);
    expect(cleanWord(" h-jobs 2 ")).toBe("HJOBS2");
  });
  test("phone and UPI shapes match the database", () => {
    expect(validPhone("98765 43210")).toBe(true);
    expect(validPhone("call me")).toBe(false);
    expect(validUpi("healthjobs@upi")).toBe(true);
    expect(validUpi("not a upi")).toBe(false);
  });
});

describe("profile from one sentence", () => {
  test("name, category, area, phone, about", () => {
    const r = parseProfileSpeech("Lakshmi staff nurse 3 years ICU Karimnagar 9876543210", cats, ["Karimnagar", "Jagtial"]);
    expect(r).toEqual({ name: "Lakshmi", phone: "9876543210", category: "Staff nurse", area: "Karimnagar", about: "3 years ICU" });
  });
  test("two-word names and an unknown capitalised area", () => {
    const r = parseProfileSpeech("my name is Ravi Kumar lab technician DMLT Peddapalli", cats);
    expect(r.name).toBe("Ravi Kumar");
    expect(r.category).toBe("Lab technician");
    expect(r.area).toBe("Peddapalli");
    expect(r.about).toBe("DMLT");
  });
  test("phone with +91 and spaces; a non-mobile number stays in about", () => {
    expect(parseProfileSpeech("Sita +91 98765 43210", cats).phone).toBe("9876543210");
    expect(parseProfileSpeech("Sita 1234567890", cats).phone).toBe("");
  });
  test("categories with a slash match on their first part", () => {
    expect(parseProfileSpeech("Ramu ward boy night shift", cats).category).toBe("Ward boy / aaya");
  });
});

describe("post from one sentence", () => {
  test("pay a month, category, title", () => {
    expect(parsePostSpeech("Night duty staff nurse 18,000 a month", cats)).toEqual({ title: "Night duty staff nurse", pay: "₹18000 a month", category: "Staff nurse" });
  });
  test("pay a day in Telugu words", () => {
    expect(parsePostSpeech("Loading helper 600 రోజుకు", ["Loading", "Helper"]).pay).toBe("₹600 a day");
  });
  test("no pay given", () => {
    expect(parsePostSpeech("Pharmacist needed", cats)).toEqual({ title: "Pharmacist needed", pay: "", category: "Pharmacist" });
  });
});

describe("labels, fees, texts", () => {
  const page = { a_label: "Hospitals", a_label_te: "ఆసుపత్రులు", b_label: "Workers", b_label_te: null };
  test("side labels fall back to English", () => {
    expect(sideLabel(page, "a", true)).toBe("ఆసుపత్రులు");
    expect(sideLabel(page, "b", true)).toBe("Workers");
  });
  test("fee paid until today counts", () => {
    expect(feePaid("2026-11-27", "2026-11-27")).toBe(true);
    expect(feePaid("2026-11-26", "2026-11-27")).toBe(false);
    expect(feePaid(null, "2026-11-27")).toBe(false);
    expect(indiaToday(new Date("2026-11-27T20:00:00Z"))).toBe("2026-11-28");
  });
  test("error codes become plain words", () => {
    expect(mxError("ERROR: fee_due", false)).toContain("fee");
    expect(mxError("waiting_approval", true)).toContain("అనుమతించలేదు");
    expect(mxError("weird", false)).toBe("That didn't work. Please try again.");
  });
  test("share text has the link and no phone numbers", () => {
    const t = pageShareText({ name: "Health Jobs", name_te: null, word: "HJOBS", area: "Karimnagar" }, pageUrl("https://x.app/", "HJOBS"), false);
    expect(t).toContain("https://x.app/p/HJOBS");
    expect(/\d{10}/.test(t)).toBe(false);
  });
});

describe("admin's role list", () => {
  test("one sentence becomes several roles", () => {
    expect(splitItems("pharmacist, theatre assistant and male nurse; system operator")).toEqual(["pharmacist", "theatre assistant", "male nurse", "system operator"]);
    expect(splitItems("ఫార్మసిస్ట్ మరియు నర్స్")).toEqual(["ఫార్మసిస్ట్", "నర్స్"]);
  });
  test("no repeats, max 30", () => {
    expect(addItems(["Pharmacist"], ["pharmacist", "Administration"])).toEqual(["Pharmacist", "Administration"]);
    expect(addItems([], Array.from({ length: 40 }, (_, i) => `Role ${i}`)).length).toBe(30);
  });
});

describe("make page form", () => {
  test("link word from the page name", () => {
    expect(wordFromName("Telangana Health Jobs")).toBe("THJOBS");
    expect(wordFromName("Jobs")).toBe("JOBS");
    expect(wordFromName("Karimnagar hospital staff jobs")).toBe("KHSJOBS");
    expect(wordFromName("ఆరోగ్య ఉద్యోగాలు")).toBe("");
    expect(wordFromName("A B")).toBe("AB".length < 3 ? "" : "AB");
  });
  test("admin email must look like an email", () => {
    expect(validEmail("sri123")).toBe(false);
    expect(validEmail("sri123@gmail.com")).toBe(true);
  });
});
