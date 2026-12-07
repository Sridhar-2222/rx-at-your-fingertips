import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { BHAROSA_NAV, BHAROSA_TILES } from "./bharosa-screen";

// Every link must point at a route file that exists (typed routing also checks this at build time).
const routeFiles = (to: string) => {
  const base = to.replace(/^\//, "");
  return [`src/routes/${base}.tsx`, `src/routes/_authenticated/${base}.tsx`, `src/routes/${base}/index.tsx`];
};

describe("Bharosa patient screen links", () => {
  it("every tile with a link opens an existing screen", () => {
    for (const t of BHAROSA_TILES) {
      if (!t.to) continue;
      const exists = routeFiles(t.to).some((f) => {
        try { readFileSync(f); return true; } catch { return false; }
      });
      expect([t.id, exists]).toEqual([t.id, true]);
    }
  });

  it("tiles with no screen are marked Not built yet (no link)", () => {
    const unbuilt = BHAROSA_TILES.filter((t) => t.to === null).map((t) => t.id);
    expect(unbuilt).toEqual(["surgical", "home-care"]);
  });

  it("bottom bar links all exist", () => {
    for (const n of BHAROSA_NAV) {
      const exists = routeFiles(n.to).some((f) => {
        try { readFileSync(f); return true; } catch { return false; }
      });
      expect([n.to, exists]).toEqual([n.to, true]);
    }
  });
});
