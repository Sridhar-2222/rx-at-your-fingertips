import { expect, test } from "bun:test";
import { cleanPhone, familyMessage, freshness, mapsLink, waLink } from "./family-safety";
test("phones", () => { expect(cleanPhone("98765 43210")).toBe("919876543210"); expect(cleanPhone("+91 98765 43210")).toBe("919876543210"); expect(cleanPhone("12345")).toBeNull(); });
test("maps", () => { expect(mapsLink(18.4386, 79.1288)).toContain("18.43860,79.12880"); expect(mapsLink(99, 0)).toBeNull(); expect(mapsLink(NaN, 0)).toBeNull(); });
test("freshness", () => { expect(freshness(0, 30000, "en")).toBe("just now"); expect(freshness(0, 5 * 60000, "en")).toBe("5 min ago"); expect(freshness(0, 3 * 3600000, "te")).toBe("3 గంటల క్రితం"); });
test("messages carry freshness and never invent a location", () => {
  const m = familyMessage("sos", { at: 0, now: 120000, map: null }); expect(m).toContain("కాల్ చేయండి"); expect(m).not.toContain("http");
  const s = familyMessage("start", { name: "రాజు", place: "హైదరాబాద్", map: "https://maps.google.com/?q=1,2", at: 0, now: 600000 }); expect(s).toContain("10 నిమిషాల క్రితం");
});
test("wa link", () => { expect(waLink("9876543210", "hi there")).toBe("https://wa.me/919876543210?text=hi%20there"); expect(waLink("1", "x")).toBeNull(); });
