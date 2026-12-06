import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { hasLinkOrPhone, jobProblem, problemOf, profileProblem, yearsFrom, APPLY_RESULT, PROBLEMS, applyText } from "./hj-web";

const sql = readFileSync(new URL("../../supabase/migrations/20261206200000_hj_web_jobs.sql", import.meta.url), "utf8");

describe("app-page jobs rules (mirror hj_clean_profile / hj_clean_text)", () => {
  it("refuses links and 10-digit phone numbers, with any spacing", () => {
    expect(hasLinkOrPhone("call 98480 12345")).toBe(true);
    expect(hasLinkOrPhone("98480-12345")).toBe(true);
    expect(hasLinkOrPhone("see www.x.in/job")).toBe(true);
    expect(hasLinkOrPhone("mail me@x")).toBe(true);
    expect(hasLinkOrPhone("Karimnagar, 15000 a month")).toBe(false);
  });
  it("a new resume needs name and job; later edits may leave them", () => {
    expect(profileProblem({ name: "Srinivas" }, true)).toBe("name_and_job_needed");
    expect(profileProblem({ name: "Srinivas", title: "Driver", experience_years: 3 }, true)).toBeNull();
    expect(profileProblem({ town: "Karimnagar" }, false)).toBeNull();
    expect(profileProblem({ name: "A", title: "B", experience_years: 61 }, true)).toBe("bad_years");
    expect(profileProblem({ name: "A", title: "call 9848012345" }, true)).toBe("no_links_or_numbers");
  });
  it("job post needs job and place, short text, no contact details", () => {
    expect(jobProblem({ title: "D", place: "Karimnagar", pay: "", note: "" })).toBe("too_short");
    expect(jobProblem({ title: "Driver", place: "Karimnagar", pay: "15000", note: "" })).toBeNull();
    expect(jobProblem({ title: "Driver", place: "KNR", pay: "", note: "x".repeat(301) })).toBe("too_long");
    expect(jobProblem({ title: "Driver", place: "KNR", pay: "", note: "ph 9848012345" })).toBe("no_links_or_numbers");
  });
  it("experience: digits only, empty = not given", () => {
    expect(yearsFrom("")).toBeNull();
    expect(yearsFrom("3 years")).toBe(3);
    expect(yearsFrom("three")).toBe("bad");
  });
  it("database error words map to the page's messages; every apply answer has text", () => {
    expect(problemOf({ message: "too_many" })).toBe("too_many");
    expect(problemOf(new Error("boom"))).toBe("failed");
    for (const r of ["ok", "again", "closed", "own", "no_profile", "too_many", "not_linked"]) {
      expect(sql.includes(`'${r}'`)).toBe(true);
      expect(applyText(r)).toBe((APPLY_RESULT as Record<string, unknown>)[r] as never);
    }
    expect(applyText("strange")).toBe(PROBLEMS.failed);
  });
  it("the database limits match the page limits", () => {
    expect(sql).toContain('"name":60,"title":80,"qualification":120');
    expect(sql).toContain("public.hj_clean_text(p_title, 2, 60), public.hj_clean_text(p_place, 2, 40)");
    expect(sql).toContain("public.hj_clean_text(p_pay, 0, 30), public.hj_clean_text(p_note, 0, 300)");
  });
  it("the page functions are for signed-in people only, never visitors", () => {
    expect(sql).toMatch(/from public, anon, authenticated;/);
    const grant = sql.slice(sql.indexOf("grant execute on function public.hj_web_me()"));
    expect(grant.split(";")[0]).toContain("to authenticated");
    expect(grant.split(";")[0]).not.toContain("anon");
    expect(grant.split(";")[0]).not.toContain("hj_my_number");
  });
});
