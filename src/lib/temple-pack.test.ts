import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { callNumbers, linksIn, liveRouteUrl, phraseColumns, segmentRouteUrl } from "./temple-pack";

describe("SEC-16 Kshetra Packages helpers (17 Dec 2026)", () => {
  test("live route uses stored coordinates, else the name", () => {
    expect(liveRouteUrl({ lat: 30.7352, lon: 79.0669, name_en: "Kedarnath" })).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=30.7352%2C79.0669",
    );
    expect(liveRouteUrl({ lat: null, lon: null, name_en: "Somnath" })).toContain(
      "destination=Somnath",
    );
    expect(segmentRouteUrl({ from_point: "Haridwar", to_point: "Barkot" })).toContain(
      "origin=Haridwar&destination=Barkot",
    );
  });
  test("only short official numbers become call buttons", () => {
    expect(callNumbers("112, 108")).toEqual(["112", "108"]);
    expect(callNumbers("1364 (Uttarakhand Tourism Helpline)")).toEqual([]);
    expect(callNumbers(null)).toEqual([]);
  });
  test("booking links are found in text", () => {
    expect(linksIn("https://a.gov.in/, https://b.org/x; and https://a.gov.in/")).toEqual([
      "https://a.gov.in/",
      "https://b.org/x",
    ]);
  });
  test("phrases: Telugu and English always, then local languages", () => {
    expect(phraseColumns("Garhwali, Hindi").map((c) => c.key)).toEqual([
      "telugu",
      "english",
      "hindi",
      "garhwali_pahadi",
    ]);
    expect(phraseColumns("Tamil").map((c) => c.key)).toEqual(["telugu", "english", "tamil"]);
    expect(phraseColumns(null).map((c) => c.key)).toEqual(["telugu", "english", "hindi"]);
  });
  test("source file and seed agree: 112 rows, version 1.1-phase2", () => {
    const src = JSON.parse(readFileSync("docs/sanatana/db/sources/sec16-1.1-phase2.json", "utf8"));
    expect(src.schema_version).toBe("1.1-phase2");
    const total = Object.values(src.datasets as Record<string, unknown[]>).reduce(
      (n, a) => n + a.length,
      0,
    );
    expect(total).toBe(112);
    const seed = readFileSync(
      "supabase/migrations/20261217170100_temple_kb_sec16_seed.sql",
      "utf8",
    );
    expect(seed).toContain("on conflict (place_id) do update");
    expect(seed).toContain("SEC-16 import counts wrong; nothing saved");
    const report = JSON.parse(readFileSync("docs/sanatana/db/sec16-import-report.json", "utf8"));
    expect(report.new_places).toBe(0);
    expect(report.existing_rows_changed).toBe(0);
  });
});
