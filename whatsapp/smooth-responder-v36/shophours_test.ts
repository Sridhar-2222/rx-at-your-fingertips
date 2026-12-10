// Shop open/closed status in the My chemist reply (owner 10 Dec 2026).
import { assert, assertEquals } from "jsr:@std/assert@1";
import { chemistOut, shopStatusLines, type ShopHoursRow } from "./entry.ts";

const ist = (d: number, h: number, m = 0) => new Date(Date.UTC(2026, 11, d, h, m) - 330 * 60_000); // 8 Dec 2026 = Tuesday
const mega: ShopHoursRow = { shop_name: "Mega  Pharmacy", open_24x7: false, opens: "09:00:00", closes: "22:30:00", closed_days: [0], now_state: null, now_until: null };

// The byte-for-byte copy check lives in src/lib/shop-hours.test.ts (bun), next to the page's rules.

Deno.test("status lines: shop name + open/closed in the person's language", () => {
  assertEquals(shopStatusLines("en", [mega], ist(8, 11)), ["Mega Pharmacy: 🟢 Open now · closes 10:30 pm"]);
  assertEquals(shopStatusLines("te", [mega], ist(8, 23)), ["Mega Pharmacy: 🔴 ఇప్పుడు మూసి ఉంది · రేపు ఉదయం 9:00 కి తెరుస్తారు"]);
  assertEquals(shopStatusLines("en", [{ ...mega, opens: null, closes: null }], ist(8, 11)), []); // hours not set: nothing
  assertEquals(shopStatusLines("en", Array(9).fill(mega), ist(8, 11)).length, 5);
});

Deno.test("My chemist reply: status above the usual text, unchanged without status, never a medicine word", () => {
  const plain = chemistOut("en", "https://x/go/abc");
  const withStatus = chemistOut("en", "https://x/go/abc", ["Mega Pharmacy: 🟢 Open now · closes 10:30 pm"]);
  assertEquals(withStatus.text, "Mega Pharmacy: 🟢 Open now · closes 10:30 pm\n\n" + plain.text);
  assertEquals(withStatus.cta, plain.cta);
  assert(!/tablet|syrup|capsule|medicine|మందు/i.test(withStatus.text));
});
