import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PUBLIC_ROUTES, ROLE_IDS } from "./content";
import { demoFor, demoTasks } from "./demo-content";
import { safeNext } from "./auth-content";

test("every one of the five roles has a demo with tiles", () => {
  for (const r of ROLE_IDS) {
    expect(demoFor(r).rows.length).toBeGreaterThan(0);
    expect(demoTasks(r).length).toBeGreaterThan(0);
  }
});

test("demo tiles return to allowlisted private pages after optional sign-in", () => {
  for (const r of ROLE_IDS) for (const t of demoTasks(r)) expect(safeNext(t.to) === t.to || PUBLIC_ROUTES.includes(t.to as never)).toBe(true);
});

test("demo module never touches the database", () => {
  const src = readFileSync(new URL("./demo-content.ts", import.meta.url), "utf8");
  expect(src.includes("supabase")).toBe(false);
});
