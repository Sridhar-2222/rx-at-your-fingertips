import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { DOORS, VIEWS } from "./sanatana";
import { KIND_TEXT, ago, groupFormProblem, groupsOf, normalizeCode, tripLocationOpen, validCode, yatraInvite, type Group } from "./temple-groups";

const sql = readFileSync("supabase/migrations/20261208060648_temple_groups.sql", "utf8");
const g = (o: Partial<Group>): Group => ({ id: "x", kind: "devotee", name: "n", about: null, place: null, starts_on: null, ends_on: null, role: null, code: null, members: 0, last_at: null, ...o });

describe("Temple Circles groups", () => {
  test("four kinds, each says who may take part, and the database knows the same four", () => {
    expect(Object.keys(KIND_TEXT).sort()).toEqual(["devotee", "pujari", "temple", "yatra"]);
    expect(sql).toContain("kind in ('temple', 'devotee', 'yatra', 'pujari')");
    for (const k of Object.values(KIND_TEXT)) expect(k.who.length).toBeGreaterThan(20);
  });
  test("every group screen is reachable from a door or Pujari Space", () => {
    for (const v of ["tgroup", "dgroups", "ygroups", "pgroup"] as const) expect(VIEWS).toContain(v);
    const doorViews = DOORS.flatMap((d) => d.items.map((i) => i.view));
    expect(doorViews).toEqual(expect.arrayContaining(["tgroup", "dgroups", "ygroups"]));
    expect(readFileSync("src/components/temple/space/space-screen.tsx", "utf8")).toContain('go("pgroup")');
  });
  test("the form says no to what the database refuses", () => {
    const today = "2026-12-08";
    expect(groupFormProblem("devotee", { name: "భజన" }, today)).toBeNull();
    expect(groupFormProblem("devotee", { name: "x" }, today)).not.toBeNull();
    expect(groupFormProblem("devotee", { name: "Call 98765 43210" }, today)).toContain("ఫోన్");
    const trip = { name: "శ్రీశైలం యాత్ర", place: "శ్రీశైలం", starts_on: "2026-12-20", ends_on: "2026-12-22" };
    expect(groupFormProblem("yatra", trip, today)).toBeNull();
    expect(groupFormProblem("yatra", { ...trip, place: "" }, today)).not.toBeNull();
    expect(groupFormProblem("yatra", { ...trip, ends_on: "2026-12-19" }, today)).not.toBeNull();
    expect(groupFormProblem("yatra", { ...trip, ends_on: "2027-03-01" }, today)).not.toBeNull(); // over 60 days
    expect(groupFormProblem("yatra", { ...trip, starts_on: "2026-12-01", ends_on: "2026-12-02" }, today)).not.toBeNull();
  });
  test("location is open only from the day before the trip to the day after", () => {
    const t = g({ kind: "yatra", starts_on: "2026-12-20", ends_on: "2026-12-22" });
    expect(tripLocationOpen(t, "2026-12-18")).toBe(false);
    expect(tripLocationOpen(t, "2026-12-19")).toBe(true);
    expect(tripLocationOpen(t, "2026-12-23")).toBe(true);
    expect(tripLocationOpen(t, "2026-12-24")).toBe(false);
    expect(tripLocationOpen(g({ kind: "devotee" }), "2026-12-20")).toBe(false);
    expect(sql).toContain("today < g.starts_on - 1 or today > g.ends_on + 1");
  });
  test("trip codes: typing is forgiving, the invite never carries a phone number", () => {
    expect(normalizeCode("3fa9-c21b")).toBe("3FA9C21B");
    expect(validCode("3fa9 c21b")).toBe(true);
    expect(validCode("3FA9")).toBe(false);
    const text = yatraInvite({ name: "శ్రీశైలం", place: "శ్రీశైలం", code: "3FA9C21B" }, "https://x.y");
    expect(text).toContain("3FA9C21B");
    expect(text).not.toMatch(/\d{10}/);
  });
  test("names only: the database never returns phone numbers to the screen", () => {
    const body = sql.slice(sql.indexOf("create or replace function public.temple_group_do"));
    expect(body).not.toMatch(/'phone'\s*,/);
    expect(body).toContain("digest(m.phone_e164 || g.id::text, 'sha256')");
    expect(sql).toContain("revoke all on public.temple_groups, public.temple_group_members, public.temple_group_posts, public.temple_group_reports from anon, authenticated");
  });
  test("my groups first; ages read naturally", () => {
    const list = [g({ id: "a" }), g({ id: "b", role: "member" }), g({ id: "c", kind: "yatra", role: "admin" })];
    expect(groupsOf(list, "devotee").map((x) => x.id)).toEqual(["b", "a"]);
    const now = new Date("2026-12-08T10:00:00Z");
    expect(ago("2026-12-08T09:55:00Z", now)).toBe("5 నిమిషాల క్రితం");
    expect(ago("2026-12-08T07:00:00Z", now)).toBe("3 గంటల క్రితం");
  });
});
