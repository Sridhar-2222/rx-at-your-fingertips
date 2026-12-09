import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { pageStays } from "./bot-only";
import { FAMILY_LINKS, OTHER_SERVICES } from "./sanatana";

// Every in-site link written on the temple pages must stay open in bot-only mode, otherwise the person lands on
// the "this page does not open now" screen (found on /temple/yatra, 9 Dec 2026).
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });
}
describe("temple page links stay open", () => {
  const hrefs = new Set<string>();
  for (const f of files("src/components/temple")) {
    for (const m of readFileSync(f, "utf8").matchAll(/href="(\/[a-z][^"?#]*)/g)) hrefs.add(m[1]!);
  }
  for (const l of [...FAMILY_LINKS, ...OTHER_SERVICES]) hrefs.add(l.href.split(/[?#]/)[0]!);
  // /sanatana-drive is an admin-only link in the Pujari zone: judged with the Pujari controls, last.
  hrefs.delete("/sanatana-drive");
  it("finds links", () => expect(hrefs.size).toBeGreaterThan(3));
  for (const h of hrefs) it(`${h} stays open`, () => expect(pageStays(h)).toBe(true));
});
