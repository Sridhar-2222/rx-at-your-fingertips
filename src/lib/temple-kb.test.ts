import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { DOORS, TITLES, VIEWS } from "./sanatana";
import {
  MA_GUDI_NAME,
  mapSearchUrl,
  webSearchUrl,
  expShareText,
  placeFromUrl,
  placeLink,
  placeShareText,
  placeSpeech,
  waLink,
  SOON_TE,
  kbErr,
  notReady,
  STOPS_PER_LEG,
  expArgs,
  expProblem,
  mapUrl,
  photoSearchUrl,
  routeLegs,
  type ExperienceForm,
  type KbPlace,
} from "./temple-kb";

const place = (id: string, extra: Partial<KbPlace> = {}): KbPlace => ({
  id,
  name_te: id,
  name_en: `Temple ${id}`,
  deity_te: null,
  deity_en: null,
  state_te: null,
  state_en: "Telangana",
  district_en: "Jagtial",
  place_en: null,
  entity_type: "temple",
  parent_id: null,
  summary_te: null,
  summary_en: null,
  lat: null,
  lng: null,
  official_url: null,
  source_note: null,
  doubt: null,
  verification: "unverified",
  visibility: "hidden",
  ...extra,
});

describe("temple knowledge links", () => {
  test("map searches by name, never by unchecked coordinates", () => {
    expect(mapUrl(place("a"))).toBe(
      "https://www.google.com/maps/search/?api=1&query=Temple%20a%2C%20Jagtial%2C%20Telangana",
    );
    expect(mapUrl(place("b", { lat: 18.1, lng: 79.2 }))).toContain("Temple%20b"); // unverified coordinates are ignored
    expect(mapUrl(place("c", { lat: 18.1, lng: 79.2, verification: "verified" }))).toContain(
      "query=18.1,79.2",
    );
    expect(photoSearchUrl(place("a"))).toContain("commons.wikimedia.org");
  });
  test("routes split into legs of four, each next leg starts at the last place", () => {
    const legs = routeLegs(["1", "2", "3", "4", "5", "6"].map((i) => place(i)));
    expect(legs).toHaveLength(2);
    expect(legs[0]!.stops).toHaveLength(STOPS_PER_LEG);
    expect(legs[0]!.url).not.toContain("origin=");
    expect(legs[0]!.url).toContain("waypoints=Temple%201");
    expect(legs[1]!.url).toContain("origin=Temple%204");
    expect(legs[1]!.url).toContain("destination=Temple%206");
    expect(routeLegs([place("x", { entity_type: "other", state_en: null })])).toEqual([]);
  });
});

describe("మా గుడి form", () => {
  const ok: ExperienceForm = {
    temple_name: "Kondagattu",
    deity: "ఆంజనేయ స్వామి",
    kind: "visit",
    body: "కుటుంబంతో దర్శనం బాగా జరిగింది",
    visited_on: "2026-12-01",
    temple_id: null,
  };
  test("valid form passes and is trimmed", () => {
    expect(expProblem(ok, new Date("2026-12-12"))).toBeNull();
    expect(expArgs({ ...ok, deity: "  " }).deity).toBeNull();
  });
  test("refuses phone numbers, short text and future dates", () => {
    expect(expProblem({ ...ok, body: "call 98480 22338 for details" })).toMatch(/ఫోన్/);
    expect(expProblem({ ...ok, body: "good" })).toMatch(/10/);
    expect(expProblem({ ...ok, visited_on: "2099-01-01" }, new Date("2026-12-12"))).toMatch(/తేదీ/);
    expect(expProblem({ ...ok, temple_name: "x" })).toMatch(/గుడి/);
  });
  test("section name is the owner's exact words and is reachable from My Temple", () => {
    expect(MA_GUDI_NAME).toBe("మా గుడి – మా దైవం – మా అనుభవాలు");
    expect(TITLES.magudi).toBe(MA_GUDI_NAME);
    expect(DOORS.find((d) => d.id === "mytemple")!.items.some((i) => i.view === "magudi")).toBe(
      true,
    );
    expect(DOORS.find((d) => d.id === "yatra")!.items.some((i) => i.view === "kbgroups")).toBe(
      true,
    );
    expect(VIEWS).toContain("kbgroups");
  });
});

describe("knowledge build", () => {
  const report = JSON.parse(readFileSync("docs/sanatana/db/build-report.json", "utf8"));
  test("build has no problems and claims nothing verified or public", () => {
    expect(report.problems).toEqual([]);
    expect(report.verified).toBe(0);
    expect(report.places.total).toBeGreaterThan(250);
  });
  test("seed migration matches the build and never deletes or updates", () => {
    const seed = readFileSync(
      "supabase/migrations/20261212233100_temple_knowledge_seed.sql",
      "utf8",
    );
    expect(seed).not.toMatch(/^\s*(delete|update|drop|truncate)\b/im);
    expect((seed.match(/on conflict do nothing/g) ?? []).length).toBeGreaterThan(5);
    expect(seed).toContain("'tk-kaleshwaram'");
  });
  test("live migrations are off the pending list; the long-texts part is still staged", () => {
    const pending = readFileSync("supabase/tests/pending-migrations.txt", "utf8");
    expect(pending).not.toContain("20261212233000_temple_knowledge.sql");
    expect(
      readFileSync("supabase/migrations/20261212233000_temple_knowledge.sql", "utf8"),
    ).toContain("LIVE 12 Dec 2026");
    const texts = readFileSync(
      "supabase/pending/20261212233200_temple_knowledge_seed_texts.sql",
      "utf8",
    );
    expect(texts).toContain("NOT APPLIED");
    expect(texts).not.toMatch(/^\s*(delete|drop|truncate)\b/im);
  });
});

describe("before the database part is applied", () => {
  test("a missing function reads as 'coming soon', other errors stay as they are", () => {
    const missing = new Error(
      "Could not find the function public.temple_exp_feed(p_args) in the schema cache",
    );
    expect(notReady(missing)).toBe(true);
    expect(kbErr(missing)).toBe(SOON_TE);
    expect(notReady(new Error("not_signed_in"))).toBe(false);
    expect(kbErr(new Error("too_many_today"))).toMatch(/5/);
  });
});

describe("share and listen text (16 Dec 2026)", () => {
  const it = test;
  const p = {
    id: "temple-vemulawada",
    name_te: "వేములవాడ రాజరాజేశ్వర",
    deity_te: "రాజరాజేశ్వరుడు",
    state_te: "తెలంగాణ",
    state_en: "Telangana",
    place_en: "Vemulawada",
    summary_te: null,
  };
  it("builds a place link that opens the temple", () => {
    expect(placeLink("temple-vemulawada")).toBe(
      "https://rx-fingertip.lovable.app/temple/space?v=kbgroups&p=temple-vemulawada",
    );
    expect(placeFromUrl("?v=kbgroups&p=temple-vemulawada")).toBe("temple-vemulawada");
    expect(placeFromUrl("?p=../x")).toBeNull();
    expect(placeFromUrl("?v=kbgroups")).toBeNull();
  });
  it("share text has name, deity, groups and link, and no phone numbers", () => {
    const t = placeShareText(p as never, [{ name_te: "తెలంగాణ శైవ క్షేత్రాలు" }]);
    expect(t).toContain("వేములవాడ");
    expect(t).toContain("దైవం: రాజరాజేశ్వరుడు");
    expect(t).toContain("తెలంగాణ శైవ క్షేత్రాలు");
    expect(t).toContain("p=temple-vemulawada");
    expect(waLink(t).startsWith("https://wa.me/?text=")).toBe(true);
    expect(placeSpeech(p as never)).toContain("వేములవాడ");
  });
  it("experience share text is short and points to Ma Gudi", () => {
    const t = expShareText({
      temple_name: "కొండగట్టు",
      deity: "ఆంజనేయ స్వామి",
      body: "అ".repeat(500),
      by: "రమ",
    } as never);
    expect(t).toContain("కొండగట్టు");
    expect(t).toContain("…");
    expect(t).toContain("v=magudi");
  });
});

describe("temple descriptions (16 Dec 2026)", () => {
  const about = JSON.parse(readFileSync("src/data/temple-about.te.json", "utf8")) as Record<
    string,
    string
  >;
  const kb = JSON.parse(readFileSync("docs/sanatana/db/temple-knowledge.json", "utf8")) as {
    places: { id: string }[];
  };
  test("every temple has a description of at least 5 sentences", () => {
    for (const p of kb.places) {
      expect(about[p.id]).toBeTruthy();
      expect((about[p.id].match(/[.!?]/g) ?? []).length).toBeGreaterThanOrEqual(5);
    }
  });
  test("no phone numbers or medicine words in descriptions", () => {
    for (const t of Object.values(about))
      expect(/\d{10}|tablet|medicine|మందు/i.test(t)).toBe(false);
  });
  test("listen reads name plus description; web search links for temples not in our list", () => {
    expect(
      placeSpeech({ name_te: "బాసర", deity_te: null, state_te: null, summary_te: null }, "వివరం."),
    ).toBe("బాసర. వివరం.");
    expect(webSearchUrl("చిల్కూరు")).toContain("google.com/search?q=");
    expect(mapSearchUrl("చిల్కూరు")).toContain("google.com/maps/search");
  });
});
