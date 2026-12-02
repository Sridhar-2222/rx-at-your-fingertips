import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  ACTIVITIES, addChallenge, addHeart, addReply, allMissions, dropMeta, explainProblem, FAMILY, finishChallenge, gateOk, gateSum, HEARTS, missionById, missionOf,
  PALETTE, popUndo, pushUndo, rainbowAt, readChallenges, readGallery, UNDO_LIMIT, withMeta, type Meta,
} from "./kids-create";

const meta = (): Meta => ({ act: "paint", hearts: [], replies: [], at: 1 });
const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("Kids creative playground", () => {
  test("eight activities, each with real-world missions in Telugu and English, unique ids", () => {
    expect(ACTIVITIES.map((a) => a.id)).toEqual(["paint", "reporter", "gardener", "detective", "scientist", "architect", "organiser", "stage"]);
    const ids = allMissions().map((x) => x.m.id); expect(new Set(ids).size).toBe(ids.length);
    for (const { m } of allMissions()) { expect(/[ఀ-౿]/.test(m.text.te)).toBe(true); expect(m.text.en.length).toBeGreaterThan(10); expect(m.capture.length).toBeGreaterThan(0); expect(m.id).toMatch(/^[a-z]{3}-\d$/); }
  });
  test("outdoor, camera, experiment and stage missions need a grown-up; experiments use only water and kitchen things", () => {
    const sup = (id: string) => missionById(id)!.m.sup;
    expect(sup("rep-2")).toBe("outdoor"); expect(sup("det-1")).toBe("outdoor"); expect(sup("sci-1")).toBe("experiment"); expect(sup("stg-1")).toBe("live"); expect(sup("rep-1")).toBe("camera");
    for (const m of ACTIVITIES.find((a) => a.id === "scientist")!.missions) { expect(m.sup).toBe("experiment"); expect(`${m.text.en} ${m.text.te}`).not.toMatch(/fire|flame|heat|boil|acid|bleach|knife|electric|battery|ఆమ్లం|నిప్పు|మంట/i); }
  });
  test("one mission a day, repeating after the list", () => {
    const n = allMissions().length; expect(missionOf(5).m.id).toBe(missionOf(5 + n).m.id); expect(missionOf(5).m.id).not.toBe(missionOf(6).m.id); expect(missionOf(-1).m.id).toBeTruthy();
  });
  test("grown-up check: a sum a child cannot guess, changes with the seed", () => {
    for (let s = 1; s < 60; s++) { const g = gateSum(s); expect(g.answer).toBe(g.a + g.b * g.c); expect(gateOk(String(g.answer), s)).toBe(true); expect(gateOk(String(g.answer + 1), s)).toBe(false); }
    expect(gateOk("", 3)).toBe(false); expect(gateSum(3).answer).not.toBe(gateSum(10).answer);
  });
  test("family appreciation: one heart per person, only known people and emojis; replies and delete work", () => {
    let g = withMeta({}, "p1", meta());
    g = addHeart(g, "p1", 2, "❤️"); g = addHeart(g, "p1", 2, "🎉"); g = addHeart(g, "p1", 0, "👏");
    expect(g["p1"]!.hearts).toEqual([{ who: 2, e: "🎉" }, { who: 0, e: "👏" }]);
    expect(addHeart(g, "p1", 9, "❤️")).toBe(g); expect(addHeart(g, "p1", 1, "💀")).toBe(g); expect(addHeart(g, "nope", 1, "❤️")).toBe(g);
    expect(addReply(g, "p1", "a1")["p1"]!.replies).toEqual(["a1"]); expect(dropMeta(g, "p1")["p1"]).toBeUndefined();
    expect(FAMILY.length).toBe(5); expect(HEARTS.length).toBe(6);
  });
  test("explanations are short with no phone numbers or links", () => {
    expect(explainProblem("I watered the plant")).toBeNull(); expect(explainProblem("x".repeat(301))).toBe("long");
    expect(explainProblem("call 98480 12345")).toBe("private"); expect(explainProblem("see https://x.y")).toBe("private");
  });
  test("challenges from grown-ups: short, private-safe, at most 5 waiting, can be finished", () => {
    let r = addChallenge([], 2, "  Paint a tree  ", 1000); expect(r.list[0]).toMatchObject({ text: "Paint a tree", who: 2, done: false });
    expect(addChallenge([], 2, "   ").error).toBe("empty"); expect(addChallenge([], 2, "x".repeat(161)).error).toBe("long"); expect(addChallenge([], 2, "call 9848012345 now").error).toBe("private");
    let list = r.list; for (let i = 0; i < 4; i++) list = addChallenge(list, 0, `c${i}`, 2000 + i).list;
    expect(addChallenge(list, 0, "sixth").error).toBe("many");
    const id = list[0]!.id; expect(finishChallenge(list, id).find((c) => c.id === id)!.done).toBe(true);
    expect(readChallenges("not json")).toEqual([]); expect(readGallery("[1]")).toEqual({});
  });
  test("painting: palette has no yellow; rainbow never yellow; undo keeps the blank page and a limit", () => {
    const hue = (hex: string) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return -1; const d = mx - mn; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
    for (const c of PALETTE) { const h = hue(c); expect(h >= 40 && h <= 70).toBe(false); }
    for (let i = 0; i < 100; i++) { const h = Number(/hsl\((\d+)/.exec(rainbowAt(i))![1]); expect(h >= 35 && h <= 80).toBe(false); }
    let st: number[] = [0]; for (let i = 1; i < 40; i++) st = pushUndo(st, i); expect(st.length).toBe(UNDO_LIMIT);
    expect(popUndo([0])).toEqual({ stack: [0], state: null }); expect(popUndo([0, 1, 2])).toEqual({ stack: [0, 1], state: 1 });
  });
  test("nothing leaves the phone, no external sites, no scores, no ads; the kids screens use no yellow", () => {
    for (const f of ["../components/kids/kids-create.tsx", "../components/kids/paint-studio.tsx", "./kids-create.ts"]) {
      const s = src(f);
      expect(s).not.toMatch(/supabase|fetch\(|XMLHttpRequest|https?:\/\/|analytics|adsbygoogle|score|streak/i);
    }
    for (const f of ["../components/kids/kids-create.tsx", "../components/kids/paint-studio.tsx", "../components/kids/kids-corner.tsx", "../components/kids/kids-games.tsx", "../components/kids/friends-stage.tsx", "../components/kids/kids-media.tsx"]) {
      expect(src(f)).not.toMatch(/amber|yellow|#ffd23f|#fbbf24|#facc15|☀|🌼|🌻|⭐|🌟/i);
    }
  });
  test("wired in: Make & do on the Kids home, routes accept mission ids, wipe removes creations", () => {
    const k = src("../components/kids/kids-corner.tsx");
    expect(k).toContain("CreateHome"); expect(k).toContain("KIDS_CREATIONS"); expect(k).toContain("GALLERY_KEY"); expect(k).toContain("CHALLENGES_KEY");
    const COUNTS = /const COUNTS: Screen\[\] = \[([^\]]*)\]/.exec(k)![1]!; for (const s of ["create", "paint", "mission", "gallery"]) expect(COUNTS).not.toContain(s);
    expect(src("../routes/kids.tsx")).toContain('s["m"]');
  });
});
