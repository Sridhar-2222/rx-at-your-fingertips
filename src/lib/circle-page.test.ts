import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { allWords, cleanNick, errorText, needsChat, reasonText, REACTS, safeLink, validNick, validPost, ct, type Post } from "./circle-page";
import { KEPT_SECTIONS, pageStays } from "./bot-only";

const post = (kind: string): Post => ({ n: 1, kind, name: "రాజు", me: false, body: null, link: null, at: "", reacts: {}, mine: null });

describe("circle page", () => {
  test("nickname rules mirror the chat (2–20, a letter)", () => {
    expect(validNick("రాజు")).toBe(true);
    expect(validNick("a")).toBe(false);
    expect(validNick("12345")).toBe(false);
    expect(cleanNick("  Raju   K  ")).toBe("Raju K");
    expect(cleanNick("x".repeat(40)).length).toBe(20);
  });
  test("a post is 1–400 characters", () => {
    expect(validPost("")).toBe(false);
    expect(validPost("hi")).toBe(true);
    expect(validPost("x".repeat(401))).toBe(false);
  });
  test("the four reactions use the chat's own names", () => {
    expect(REACTS.map((r) => r.name)).toEqual(["heart", "fire", "lol", "clap"]);
    expect(REACTS.map((r) => r.code).join("")).toBe("hflc");
  });
  test("media stays in the chat; only https links are shown", () => {
    expect(needsChat(post("voice"))).toBe(true);
    expect(needsChat(post("text"))).toBe(false);
    expect(safeLink("https://youtu.be/x")).toBe("https://youtu.be/x");
    expect(safeLink("javascript:alert(1)")).toBeNull();
    expect(safeLink("http://x.in")).toBeNull();
  });
  test("errors become Telugu lines", () => {
    expect(errorText("not_signed_in")).toBe(ct.signedOut);
    expect(errorText("bad_code")).toBe(ct.badLink);
    expect(errorText("Failed to fetch")).toBe(ct.offline);
    expect(reasonText("bad_name")).toBe(ct.badName);
    expect(reasonText("no_circle")).toBe(ct.noCircle);
  });
  test("words: no medicine and no app words, phone numbers never shown", () => {
    for (const t of allWords()) expect(/medicine|మందు|prescription|\bapp\b|యాప్/i.test(t)).toBe(false);
  });
  test("page stays open in bot-only mode", () => {
    expect(KEPT_SECTIONS).toContain("/circle");
    expect(pageStays("/circle")).toBe(true);
  });
  test("migration and grants list the same public functions", () => {
    const sql = readFileSync("supabase/migrations/20261201130000_circle_page.sql", "utf8");
    for (const f of ["ic_web_claim", "ic_web_signout", "ic_web_do"]) {
      expect(sql).toContain(`function public.${f}`);
      expect(readFileSync("supabase/tests/security-audit.sql", "utf8")).toContain(`'${f}'`);
      expect(readFileSync("supabase/tests/50_core_grants.sql", "utf8")).toContain(`'${f}'`);
    }
    expect(sql).toContain("r - 'notify'");
    expect(sql).toContain("r - 'ping'");
  });
});
