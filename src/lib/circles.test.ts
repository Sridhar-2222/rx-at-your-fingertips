import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  badge,
  cleanCode,
  friendLink,
  friendName,
  goodCode,
  inviteLink,
  JOB_TOPICS,
  realmOf,
  searchGroups,
  textProblem,
  topicLabel,
  withoutBlocked,
  YOUTH_TOPICS,
} from "./groups";
import { avatarColor, AVATAR_COLORS, initialOf } from "../components/circles/avatar";
import { pageStays } from "./bot-only";

const sql =
  readFileSync(
    new URL("../../supabase/migrations/20261202120000_circles_v2.sql", import.meta.url),
    "utf8",
  ) +
  readFileSync(
    new URL("../../supabase/migrations/20261205160000_circle_kinds.sql", import.meta.url),
    "utf8",
  );
const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");

describe("Circles v2", () => {
  test("every circle topic has a label and belongs to one space; the SQL allows exactly these topics", () => {
    for (const t of [...JOB_TOPICS, ...YOUTH_TOPICS]) expect(topicLabel[t]).toBeTruthy();
    expect(realmOf("pharmacy")).toBe("job");
    expect(realmOf("music")).toBe("youth");
    expect(realmOf("unknown")).toBe("youth");
    for (const t of [...JOB_TOPICS, ...YOUTH_TOPICS]) expect(sql).toContain(`'${t}'`);
  });
  test("invite codes: 8 safe letters, case ignored, links carry them", () => {
    expect(goodCode("abcd2345")).toBe(true);
    expect(goodCode("ABCD234")).toBe(false);
    expect(goodCode("ABCD0O1I")).toBe(false);
    expect(cleanCode(" ab23cdef ")).toBe("AB23CDEF");
    expect(inviteLink("https://x.app", "ABCD2345")).toBe("https://x.app/circles/join/ABCD2345");
    expect(friendLink("https://x.app", "ABCD2345")).toBe("https://x.app/circles/friend/ABCD2345");
  });
  test("unread badge", () => {
    expect(badge(0)).toBe("");
    expect(badge(3)).toBe("3");
    expect(badge(25)).toBe("9+");
  });
  test("blocked people's posts are hidden for me; friend chat shows the other person's name; search ignores order and case", () => {
    expect(withoutBlocked([{ author_id: "a" }, { author_id: "b" }], ["b"])).toEqual([
      { author_id: "a" },
    ]);
    expect(
      friendName(
        [
          { group_id: "g", user_id: "me", role: "member", display_name: "Me" },
          { group_id: "g", user_id: "u2", role: "member", display_name: "Kiran" },
        ],
        "me",
      ),
    ).toBe("Kiran");
    expect(
      searchGroups([{ name: "Pharmacy Jobs" }, { name: "Music & Entertainment" }], "jobs pharm")
        .length,
    ).toBe(1);
    expect(searchGroups([{ name: "A" }], "").length).toBe(1);
  });
  test("avatars use only the Circles colours (no yellow) and are stable", () => {
    expect(AVATAR_COLORS).toEqual(["#7c3aed", "#2563ff", "#10b981", "#ff6b57", "#d946ef"]);
    expect(avatarColor("Ravi")).toBe(avatarColor("Ravi"));
    expect(AVATAR_COLORS).toContain(avatarColor("Lata") as never);
    expect(initialOf(" రవి")).toBe("ర");
    expect(initialOf("")).toBe("?");
  });
  test("no phone numbers in names or messages (same rule as the database)", () => {
    expect(textProblem("call 98480 12345")).toBe("no_phone");
    expect(textProblem("registration fee 500")).toBe("no_fee");
    expect(textProblem("see you at 5")).toBeNull();
  });
  test("safety rules are in the database: private by invitation, one-time friend links, block freezes chat, minors are not claimed", () => {
    expect(sql).toContain("frozen");
    expect(sql).toContain("gr_make_friend_link");
    expect(sql).toContain("used_by IS NOT NULL");
    expect(sql).toContain("REVOKE SELECT ON public.gr_members FROM authenticated");
    expect(sql).not.toMatch(/gambl|bet |payment|subscription/i);
  });
  test("pages exist and stay open in bot-only mode; groups home sends people to Circles", () => {
    for (const p of ["/circles", "/circles/join/$code", "/circles/friend/$code"])
      expect(tree.includes(`'${p.replace("$code", "$code")}'`)).toBe(true);
    expect(pageStays("/circles")).toBe(true);
    expect(pageStays("/circles/join/ABCD2345")).toBe(true);
    expect(pageStays("/vault/groups/x")).toBe(true);
    expect(
      readFileSync(new URL("../routes/_authenticated/vault_.groups.tsx", import.meta.url), "utf8"),
    ).toContain('redirect({ to: "/circles" })');
  });
  test("the Circles screens use no yellow or amber", () => {
    for (const f of [
      "../components/circles/circles-hub.tsx",
      "../components/circles/avatar.tsx",
      "../components/circle/circle-screen.tsx",
    ]) {
      expect(readFileSync(new URL(f, import.meta.url), "utf8")).not.toMatch(
        /amber|yellow|#f[ce][0-9a-f]{4}\b|#ffc|#ffd/i,
      );
    }
  });
});
