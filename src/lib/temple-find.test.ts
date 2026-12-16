import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  FIND_SECTIONS,
  cleanFindText,
  directionsUrl,
  findPrompt,
  findQueryOk,
  parseFind,
} from "./temple-find";

const sample = `NAME: కొండగట్టు ఆంజనేయ స్వామి ఆలయం | Kondagattu Anjaneya Swamy Temple, Mallial, Jagtial, Telangana
### చిరునామా
కొండగట్టు, మల్యాల మండలం, జగిత్యాల జిల్లా, తెలంగాణ.
### ఆలయ వివరాలు
ఆంజనేయ స్వామి ఆలయం. ఫోన్: 98480 12345, 0878-2234567.
### చరిత్ర
సుమారు 300 ఏళ్ల క్రితం నుంచి పూజలు, 1150 - 1200 మధ్య కట్టడాలు.
### వసతి
సమాచారం దొరకలేదు.
### స్థానిక ప్రయాణం
దగ్గరి రైల్వే స్టేషన్ కరీంనగర్.`;

describe("AI temple search helpers (16 Dec 2026)", () => {
  test("query check: names yes; phone numbers, links and medicine words no", () => {
    expect(findQueryOk("కొండగట్టు")).toBe(true);
    expect(findQueryOk("Tirumala")).toBe(true);
    expect(findQueryOk("a")).toBe(false);
    expect(findQueryOk("9848012345")).toBe(false);
    expect(findQueryOk("http://x")).toBe(false);
    expect(findQueryOk("paracetamol tablet")).toBe(false);
  });
  test("prompt asks for the 5 parts, Google Search, simple Telugu and no phone numbers", () => {
    const p = findPrompt("Kondagattu");
    for (const s of FIND_SECTIONS) expect(p).toContain(`### ${s.te}`);
    expect(p).toContain("Google Search");
    expect(p).toContain("No phone numbers");
  });
  test("parse gives name, map words and 5 parts; phone numbers removed, years kept", () => {
    const r = parseFind(sample, "kondagattu")!;
    expect(r.name).toBe("కొండగట్టు ఆంజనేయ స్వామి ఆలయం");
    expect(r.mapQuery).toContain("Kondagattu");
    expect(r.sections.map((s) => s.key)).toEqual([
      "address",
      "details",
      "history",
      "stay",
      "travel",
    ]);
    expect(r.sections[1].text).not.toMatch(/98480|2234567/);
    expect(r.sections[2].text).toContain("1150 - 1200");
    expect(r.sections[3].text).toBe("సమాచారం దొరకలేదు.");
  });
  test("not found and empty answers give null", () => {
    expect(parseFind("NOT_FOUND", "x")).toBeNull();
    expect(parseFind("nothing useful", "x")).toBeNull();
  });
  test("directions always use Google Maps from where the phone is", () => {
    expect(directionsUrl("Kondagattu, Telangana")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=Kondagattu%2C%20Telangana",
    );
    expect(cleanFindText("**x** +91 98480 12345")).not.toContain("98480");
  });
  test("the route is limited and sends only the temple name", () => {
    const r = readFileSync("src/routes/api/temple-find.ts", "utf8");
    expect(r).toContain("makeDailyLimit(10)");
    expect(r).toContain("makeDailyLimit(300)");
    expect(r).toContain("findQueryOk");
    expect(readFileSync("src/lib/temple-find.server.ts", "utf8")).toContain("google_search");
  });
});
