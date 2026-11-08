import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ACCOUNT_COLUMNS } from "./shop-accounts";
import { BIZ_ITEMS, LEGACY_BIZ, bizItem } from "./biz";
import { PRIVATE_PATHS, roleForPath } from "./auth-content";
import { reachAreasFor } from "./reach-home";

const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
const detail = readFileSync(new URL("../routes/_authenticated/biz_.$id.tsx", import.meta.url), "utf8");
const accounts = readFileSync(new URL("../components/biz/accounts.tsx", import.meta.url), "utf8");

test("Business grid lists the 12 sub-features in the owner's order", () => {
  expect(BIZ_ITEMS.map((i) => i.id)).toEqual(["sales", "purchases", "salaries", "advances", "fixed", "maintenance", "variable", "misc", "attendance", "summary", "reminder", "monthly"]);
});

test("every /biz sub-feature id has a detail page", () => {
  expect(tree).toContain("'/_authenticated/biz_/$id'");
  expect(tree).toContain("'/_authenticated/biz'");
  for (const i of BIZ_ITEMS) {
    expect(bizItem(i.id)).not.toBeNull();
    expect(detail).toContain(`case "${i.screen.kind}"`);
    expect(PRIVATE_PATHS as readonly string[]).toContain(`/biz/${i.id}`);
    expect(roleForPath(`/biz/${i.id}`)).toBe("chemist");
  }
});

test("every account column has a detail page with an upload-bill control", () => {
  const cols = BIZ_ITEMS.flatMap((i) => (i.screen.kind === "column" ? [i.screen.column] : []));
  expect(cols).toEqual([...ACCOUNT_COLUMNS]);
  for (const c of ACCOUNT_COLUMNS) expect(BIZ_ITEMS.find((i) => i.id === c)?.example?.en.startsWith("e.g.")).toBe(true);
  expect(detail).toContain("only={item.screen.column}");
  expect(accounts).toContain("data-upload-bill");
  // Camera, Gallery and Any file come from the shared UploadChoices (owner, 8 Nov 2026).
  expect(accounts).toContain("<UploadChoices");
  expect(accounts).toContain("Upload bill (photo / PDF)");
});

test("old URLs redirect to their matching /biz page", () => {
  for (const [path, id] of Object.entries(LEGACY_BIZ)) {
    expect(bizItem(id)).not.toBeNull();
    const src = readFileSync(new URL(`../routes/_authenticated${path}.tsx`, import.meta.url), "utf8");
    expect(src).toContain(`id: "${id}"`);
  }
});

test("chemist Accounting opens Business instead of four separate tiles", () => {
  const items = reachAreasFor("chemist").flatMap((a) => a.items.map((i) => i.to));
  expect(items).toContain("/biz");
  for (const old of Object.keys(LEGACY_BIZ)) expect(items).not.toContain(old);
});
