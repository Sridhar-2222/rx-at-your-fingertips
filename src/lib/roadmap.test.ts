// Roadmap version 1: the one tree every jobs/employers/business page is drawn from (lib/roadmap.ts).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ROADMAP, ROADMAP_VERSION, findNode, isUnder, leaves, pathTo, readyCount, type RoadNode } from "./roadmap";
import { KEPT_SECTIONS } from "./bot-only";

const all: RoadNode[] = [];
const walk = (n: RoadNode) => { all.push(n); (n.kids ?? []).forEach(walk); };
walk(ROADMAP);
const routes = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

describe("roadmap v1", () => {
  test("version 1, three doors A · B · C under WhatsApp", () => {
    expect(ROADMAP_VERSION).toBe(1);
    expect(ROADMAP.kids!.map((k) => k.id)).toEqual(["A", "B", "C"]);
    expect(leaves(ROADMAP).length).toBe(42);
  });
  test("ids are unique and numbered by level: A → A1 → A1.1", () => {
    expect(new Set(all.map((n) => n.id)).size).toBe(all.length);
    const check = (n: RoadNode) => (n.kids ?? []).forEach((k, i) => {
      const want = n.id === "0" ? null : /^[A-C]$/.test(n.id) ? `${n.id}${i + 1}` : `${n.id}.${i + 1}`;
      if (want) expect(k.id).toBe(want);
      check(k);
    });
    check(ROADMAP);
  });
  test("every last-level page has a status and a destination; 'build' is always Coming, never a link", () => {
    for (const l of leaves(ROADMAP)) {
      expect(l.st && l.go && l.does).toBeTruthy();
      expect(l.go!.kind === "soon").toBe(l.st === "build");
    }
  });
  test("every page destination exists and stays open in bot-only mode", () => {
    for (const l of leaves(ROADMAP)) {
      if (l.go?.kind !== "page") continue;
      expect(routes.includes(`path: '${l.go.to}'`)).toBe(true);
      expect(KEPT_SECTIONS.some((s) => l.go!.kind === "page" && (l.go.to === s || l.go.to.startsWith(`${s}/`)))).toBe(true);
    }
    for (const l of leaves(ROADMAP)) if (l.go?.kind === "node") expect(findNode(l.go.id)?.kids).toBeTruthy();
  });
  test("short names fit a phone row; Telugu first; no medicine words", () => {
    for (const n of all.filter((x) => x.id !== "0")) { expect(n.te.length).toBeLessThanOrEqual(24); expect(/[ఀ-౿]/.test(n.te)).toBe(true); }
    expect(/medicine|tablet|prescription|ఔషధ|మందు/i.test(JSON.stringify(ROADMAP))).toBe(false);
  });
  test("path line and counts", () => {
    expect(pathTo("A1.2")!.map((n) => n.id)).toEqual(["0", "A", "A1", "A1.2"]);
    expect(isUnder("A4.2", "A")).toBe(true); expect(isUnder("B1", "A")).toBe(false);
    expect(readyCount(findNode("A1")!)).toEqual({ ok: 1, all: 4 });
  });
});
