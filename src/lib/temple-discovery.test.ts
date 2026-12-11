import { describe, expect, test } from "bun:test";
import { DISCOVERY_GROUPS, DISCOVERY_TEMPLES } from "./temple-discovery-data";
import { discoveryCounts, groupById, groupsInOrder, groupsOfTemple, hasLicensedPhoto, MA_GUDI_NAME, mapUrl, membersOf, photoSearchUrl, STATE_TE, routeUrl, searchTemples, validateDiscovery } from "./temple-discovery";

describe("temple discovery slice 1", () => {
  test("data is consistent: members exist, no duplicates, canonical ids unique", () => {
    expect(validateDiscovery()).toEqual([]);
  });
  test("counts are honest: 17 temples, 13 groups, nothing verified or public", () => {
    expect(discoveryCounts()).toEqual({ temples: 17, groups: 13, verified: 0, staged: 17 });
    expect(DISCOVERY_TEMPLES.every((t) => t.public === false)).toBe(true);
    expect(DISCOVERY_GROUPS.every((g) => g.public === false && g.routeVerified === false)).toBe(true);
  });
  test("the two traditional lists have 12 and 5 members and come first", () => {
    expect(membersOf(groupById("jyotirlinga-12")!).length).toBe(12);
    expect(membersOf(groupById("pancharama-5")!).length).toBe(5);
    const kinds = groupsInOrder().map((g) => g.kind);
    expect(kinds.slice(0, 2)).toEqual(["traditional", "traditional"]);
    expect(kinds.indexOf("curated")).toBeGreaterThan(kinds.lastIndexOf("regional") - 1);
  });
  test("every temple is in a traditional list; Srisailam is in several groups", () => {
    for (const t of DISCOVERY_TEMPLES) expect(groupsOfTemple(t.id).some((g) => g.kind === "traditional")).toBe(true);
    expect(groupsOfTemple("srisailam").length).toBeGreaterThanOrEqual(4);
  });
  test("search finds by English, Telugu, state, district and list words", () => {
    expect(searchTemples("jyotirlinga").length).toBe(12);
    expect(searchTemples("pancharama").length).toBe(5);
    expect(searchTemples("పంచారామాలు").length).toBe(5);
    expect(searchTemples("జ్యోతిర్లింగాలు").length).toBe(12);
    expect(searchTemples("gujarat").map((t) => t.id).sort()).toEqual(["nageshwar-dwarka", "somnath"]);
    expect(searchTemples("west godavari").map((t) => t.id).sort()).toEqual(["ksheerarama", "somarama"]);
    expect(searchTemples("maharashtra jyotirlinga").length).toBe(3);
    expect(searchTemples("గుజరాత్").length).toBe(2);
    expect(searchTemples("మహారాష్ట్ర").length).toBe(3);
    expect(searchTemples("xyzzy")).toEqual([]);
    expect(searchTemples("", "pancharama-5").length).toBe(5);
    expect(searchTemples("kashi", "pancharama-5")).toEqual([]);
  });
  test("map and route open by name only; no photo is claimed", () => {
    const t = DISCOVERY_TEMPLES[0]!;
    expect(mapUrl(t)).toContain("google.com/maps/search");
    expect(routeUrl(t)).toContain("destination=");
    expect(photoSearchUrl(t)).toContain("commons.wikimedia.org");
    expect(DISCOVERY_TEMPLES.some(hasLicensedPhoto)).toBe(false);
  });
  test("every state in the staged data has a Telugu spelling", () => {
    for (const st of new Set(DISCOVERY_TEMPLES.map((t) => t.state))) {
      expect(STATE_TE[st]).toBeTruthy();
      expect(searchTemples(STATE_TE[st]!.split(" ")[0]!).length).toBeGreaterThan(0);
    }
  });
  test("the devotee section name is exact", () => {
    expect(MA_GUDI_NAME).toBe("మా గుడి – మా దైవం – మా అనుభవాలు");
  });
});
