import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { featureIndex } from "./feature-index";
const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
test("every linked route exists in the route tree", () => {
  for (const f of featureIndex) for (const l of f.links) expect(tree).toContain(`'${l.to}': typeof`);
});
test("Not built items have no link", () => {
  const nb = featureIndex.filter((f) => f.status.startsWith("Not built"));
  expect(nb.length).toBeGreaterThan(0);
  for (const f of nb) expect(f.links).toEqual([]);
});
test("statuses match docs/CLIPS.md exactly", () => {
  const doc = readFileSync(new URL("../../docs/CLIPS.md", import.meta.url), "utf8");
  for (const f of featureIndex) expect(doc).toMatch(new RegExp(`\\| ${f.id} \\|.*\\| ${f.status.replace(/[()']/g, ".")} \\|`));
});
