import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { APPRECIATION, CATEGORIES, DECKS, GAMES, PLAYABLE_IDS, RULES, gamesFor, isPlayable, todaysGame, turnOf } from "./ananda";

describe("Ananda Vedika catalogue", () => {
  test("100 games in 10 categories of 10, ids 1..100, unique", () => {
    expect(GAMES.length).toBe(100);
    expect(CATEGORIES.length).toBe(10);
    expect(GAMES.map((g) => g.id)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    for (const c of CATEGORIES) expect(GAMES.filter((g) => g.category === c.id).length).toBe(10);
    expect(new Set(GAMES.map((g) => g.en)).size).toBe(100);
  });
  test("every game has the required fields", () => {
    for (const g of GAMES) {
      for (const k of ["te", "en", "desc", "psychology", "inspiration", "materials", "safety", "accessibility"] as const) expect(g[k].length).toBeGreaterThan(2);
      expect(g.minPlayers).toBeLessThanOrEqual(g.maxPlayers);
      expect(g.ages.length).toBeGreaterThan(0);
    }
  });
  test("first ten are exactly the owner's list and nothing else is playable", () => {
    expect(GAMES.filter(isPlayable).map((g) => g.en).sort()).toEqual(
      ["Don't Laugh", "Who Knows Me Best?", "Story Relay", "Grandmother's Secret", "One Line Drawing", "Household Treasure Hunt", "Live Talent Show", "Tenali's Challenge", "Secret Kindness", "Three Good Things"].sort(),
    );
    expect(PLAYABLE_IDS.length).toBe(10);
  });
  test("playable games have bilingual rules, steps and an ending", () => {
    for (const id of PLAYABLE_IDS) {
      const r = RULES[id]!;
      expect(r.te.length > 10 && r.en.length > 10 && r.steps.length >= 3 && r.end.te.length > 3).toBe(true);
    }
    for (const [id, deck] of Object.entries(DECKS)) {
      expect(PLAYABLE_IDS as readonly number[]).toContain(Number(id));
      for (const p of deck) expect(p.te.length > 3 && p.en.length > 3).toBe(true);
    }
    expect(APPRECIATION.te.length).toBeGreaterThan(5);
  });
  test("audience filters, today's game and turn order", () => {
    expect(gamesFor("all").length).toBe(100);
    expect(gamesFor("kids").every((g) => g.ages.includes("kids"))).toBe(true);
    expect(gamesFor("elders").length).toBeGreaterThan(50);
    expect(isPlayable(todaysGame(new Date("2026-12-03T10:00:00Z")))).toBe(true);
    expect(todaysGame(new Date("2026-12-03T10:00:00Z")).id).not.toBe(todaysGame(new Date("2026-12-04T10:00:00Z")).id);
    expect([0, 1, 2, 3].map((i) => turnOf(["A", "B", "C"], i))).toEqual(["A", "B", "C", "A"]);
  });
  test("simulated multi-person session: each player gets a turn in every round", () => {
    const players = ["అమ్మమ్మ", "రాజు", "సీత"];
    const seen = new Map<string, number>();
    for (let i = 0; i < players.length * 2; i++) seen.set(turnOf(players, i), (seen.get(turnOf(players, i)) ?? 0) + 1);
    expect([...seen.values()]).toEqual([2, 2, 2]);
  });
  test("safety: no money, betting, streaks or ranking; no yellow category colour; no network or recording code", () => {
    for (const f of ["../lib/ananda.ts", "../components/ananda/engines.tsx", "../components/ananda/ananda-screen.tsx"]) {
      const src = readFileSync(new URL(f, import.meta.url), "utf8");
      expect(src).not.toMatch(/gambl|bet\b|jackpot|leaderboard|streak|fetch\(|getUserMedia|MediaRecorder/i);
    }
    for (const c of CATEGORIES) expect(["#ffc812", "#ffd700", "#ffff00"]).not.toContain(c.color.toLowerCase());
  });
});
