import { describe, expect, test } from "bun:test";
import { DISCOVERY_GROUPS, DISCOVERY_TEMPLES } from "./temple-discovery-data";
import { discoveryCounts, groupById, groupsInOrder, groupsOfTemple, hasDirections, hasLicensedPhoto, isListVariant, CANONICAL_748, MA_GUDI_NAME, mapUrl, membersOf, photoSearchUrl, STATE_TE, routeUrl, samePlaceAs, searchTemples, templeById, validateDiscovery, visitFor } from "./temple-discovery";

describe("temple discovery slice 1", () => {
  test("data is consistent: members exist, no duplicates, canonical ids unique", () => {
    expect(validateDiscovery()).toEqual([]);
  });
  test("counts are honest: 35 temples, 19 groups, nothing verified or public", () => {
    expect(discoveryCounts()).toEqual({ temples: 35, groups: 19, verified: 0, staged: 35, destinations: 31 });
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
    expect(searchTemples("మహారాష్ట్ర").length).toBe(5);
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

  test("Ashtadasa Shakti Peethas: 18 records, one per #748 canonical id, kept apart from Shiva lists", () => {
    const shakti = membersOf(groupById("shakti18")!);
    expect(shakti.map((t) => t.canonical).sort()).toEqual(Array.from({ length: 18 }, (_, i) => `shakti18-${i + 1}`).sort());
    expect(searchTemples("shakti peetha").length).toBe(18);
    expect(searchTemples("శక్తి పీఠాలు").length).toBe(18);
    expect(searchTemples("jyotirlinga").some((t) => t.canonical.startsWith("shakti18"))).toBe(false);
    expect(searchTemples("తెలంగాణ").map((t) => t.id)).toEqual(["jogulamba-alampur"]);
  });
  test("list variants are flagged, never presented as settled", () => {
    const v = DISCOVERY_TEMPLES.filter(isListVariant).map((t) => t.canonical).sort();
    expect(v).toEqual(["shakti18-1", "shakti18-11", "shakti18-18", "shakti18-3", "shakti18-4"]);
  });
  test("one place, many views: Srisailam, Ujjain, Varanasi, Draksharama link both ways", () => {
    expect(samePlaceAs(templeById("srisailam")!).map((t) => t.id)).toEqual(["bhramaramba-srisailam"]);
    expect(samePlaceAs(templeById("vishalakshi-varanasi")!).map((t) => t.id)).toEqual(["kashi-vishwanath"]);
    expect(membersOf(groupById("shiva-shakti-same-place")!).length).toBe(8);
    expect(mapUrl(templeById("shankari-trincomalee")!)).not.toContain("India");
  });

  test("every canonical id is exactly one of the 35 #748 ids, all used once", () => {
    expect(CANONICAL_748.size).toBe(35);
    expect(new Set(DISCOVERY_TEMPLES.map((t) => t.canonical))).toEqual(CANONICAL_748);
    expect(new Set(DISCOVERY_GROUPS.map((g) => g.id)).size).toBe(DISCOVERY_GROUPS.length);
  });
  test("no map or route for any record until it is verified", () => {
    expect(DISCOVERY_TEMPLES.filter(hasDirections).length).toBe(0);
    expect(hasDirections({ ...templeById("srisailam")!, review: "verified" })).toBe(true);
  });
  test("preview gate is off in the committed build config", async () => {
    const cfg = await Bun.file(new URL("../../vite.config.ts", import.meta.url)).text();
    expect(cfg).toContain('process.env["VITE_TEMPLE_DISCOVERY_PREVIEW"] === "on" ? "on" : "off"');
    const route = await Bun.file(new URL("../routes/temple_.discover.tsx", import.meta.url)).text();
    expect(route).not.toMatch(/^import .*components\/temple\/discover"/m);
  });
});

test("all existing records have nested packages and original knowledge",()=>{
  expect(DISCOVERY_TEMPLES.every(t=>t.knowledge?.summary_te&&t.visit)).toBe(true);
  expect(DISCOVERY_TEMPLES.filter(t=>t.visit?.review==="source_links_checked")).toHaveLength(30);
  expect(DISCOVERY_TEMPLES.filter(t=>t.visit?.review==="shared_site")).toHaveLength(2);
  expect(DISCOVERY_TEMPLES.filter(t=>t.visit?.review==="location_unresolved")).toHaveLength(3);
  expect(visitFor(templeById("bhramaramba-srisailam")!)).toBe(templeById("srisailam")!.visit);
  expect(visitFor(templeById("manikyamba-draksharama")!)).toBe(templeById("draksharama")!.visit);
  expect(visitFor(templeById("vishalakshi-varanasi")!)).not.toBe(templeById("kashi-vishwanath")!.visit);
  expect(DISCOVERY_TEMPLES.flatMap(t=>t.visit?.links??[]).every(l=>l.url.startsWith("https://"))).toBe(true);
  expect(DISCOVERY_TEMPLES.flatMap(t=>t.visit?.contacts??[])).toHaveLength(5);
  expect(DISCOVERY_TEMPLES.every(t=>t.public===false)).toBe(true);
});
