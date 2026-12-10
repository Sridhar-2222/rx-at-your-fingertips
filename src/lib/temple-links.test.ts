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
  // href="/x", href={"/x"}, href: "/x", to: "/x", location.assign("/x"), navigate({ to: "/x" }), url: "/x" (query and hash dropped)
  const forms = [/href=\{?["`](\/[a-z][^"`?#$]*)/g, /\b(?:href|to|url)\s*:\s*["`](\/[a-z][^"`?#$]*)/g, /location\.(?:assign|href)\s*(?:=|\()\s*["`](\/[a-z][^"`?#$]*)/g];
  const scan = (src: string) => { for (const re of forms) for (const m of src.matchAll(re)) hrefs.add(m[1]!.replace(/\/+$/, "") || "/"); };
  for (const f of files("src/components/temple")) {
    scan(readFileSync(f, "utf8"));
  }
  // data lists and navigation calls in the temple libraries too
  for (const f of ["src/lib/sanatana.ts", "src/lib/mahadev.ts", "src/lib/sanatana-content.ts"]) scan(readFileSync(f, "utf8"));
  for (const l of [...FAMILY_LINKS, ...OTHER_SERVICES]) hrefs.add(l.href.split(/[?#]/)[0]!);
  // /sanatana-drive is an admin-only link in the Pujari zone: judged with the Pujari controls, last.
  hrefs.delete("/sanatana-drive");
  it("finds links", () => expect(hrefs.size).toBeGreaterThan(3));
  for (const h of hrefs) it(`${h} stays open`, () => expect(pageStays(h)).toBe(true));
});
