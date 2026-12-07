import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { CORE, INDUSTRIES, questionsFor } from "./industries";
import { GO_LIVE_PRIVATE, GO_LIVE_PUBLIC, type OwnerBiz, autoWord, liveStatus, wordFrom } from "./train";

const biz = (over: Partial<OwnerBiz> = {}): OwnerBiz => ({ word: "x1y", name: "X", kind: "shop", live: false, cap: 10, facts: [], private: [], ...over });

describe("self-service (20261207150000)", () => {
  test("go-live keys are the same as the database check", () => {
    const sql = readFileSync(new URL("../../../supabase/migrations/20261207150000_bz_self_service.sql", import.meta.url), "utf8");
    const list = sql.match(/title in \(([^)]+)\)/)?.[1] ?? "";
    expect(list.split(",").map((s) => s.trim().replace(/'/g, ""))).toEqual([...GO_LIVE_PUBLIC]);
    expect(sql).toContain(`key = '${GO_LIVE_PRIVATE}'`);
  });
  test("every go-live key is a required question of every industry, so 'ready' on screen always passes", () => {
    for (const k of [...GO_LIVE_PUBLIC, GO_LIVE_PRIVATE]) expect(CORE.find((q) => q.id === k)?.required).toBe(true);
    for (const ind of INDUSTRIES) for (const k of GO_LIVE_PUBLIC) expect(questionsFor(ind).some((q) => q.id === k && q.required)).toBe(true);
  });
  test("live status on the owner's card", () => {
    expect(liveStatus(biz(), false)).toBe("train_first");
    expect(liveStatus(biz(), true)).toBe("can_go_live");
    expect(liveStatus(biz({ live: true }), true)).toBe("on");
    expect(liveStatus(biz({ held: true }), true)).toBe("held");
    expect(liveStatus(biz({ held: true, live: true }), true)).toBe("held");
  });
  test("link word follows the name until typed by hand (phone keyboards)", () => {
    expect(autoWord("S", "", false)).toBe("s");
    expect(autoWord("Surya Pharmacy", "s", false)).toBe("suryapharmacy");
    expect(autoWord("Surya Pharmacy", "surya", true)).toBe("surya");
    expect(autoWord("సూర్య", "", false)).toBe("");
    expect(wordFrom("Hotel Lakshmi & Co.")).toBe("hotellakshmico");
  });
});
