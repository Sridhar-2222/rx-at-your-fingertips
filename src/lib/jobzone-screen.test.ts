import { expect, test } from "bun:test";
import { applyLink, cleanJobs, POST_LINK, RESUME_LINK } from "./jobzone-screen";
test("links", () => { expect(applyLink("JB-12")).toContain("APPLY%20JB-12"); expect(applyLink("x; drop")).toBeNull(); expect(RESUME_LINK).toContain("HEALTH%20JOBS"); expect(POST_LINK).toContain("POST%20JOB"); });
test("clean", () => {
  const rows = [{ code: "JB-1", title: "Staff nurse", place: "Hyderabad", pay: "15000", note: null }, { code: "JB-2", title: "Driver 9876543210", place: "x", pay: "", note: "" }, { code: "bad", title: "t" }, { code: "JB-3", title: "" }];
  expect(cleanJobs(rows).map((j) => j.code)).toEqual(["JB-1"]); expect(cleanJobs(null)).toEqual([]);
});
