import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  AUDIT_URL,
  pendingForPath,
  pendingPages,
  pendingRoles,
  pendingSource,
} from "./page-pending";
import { pageRemedies, remedyUi } from "./page-remediation";
import { pendingItems, pendingUi } from "./page-pending-content";

test("each task has its own pending list; completed downloads are not labelled unbuilt", () => {
  expect(pendingForPath("/orders")).toContain("orderFile");
  expect(pendingForPath("/orders")).toContain("desktop");
  expect(pendingItems.desktop.status).toBe("test");
  expect(pendingForPath("/sales-bill")).toContain("salesReader");
  expect(pendingForPath("/rx-reading")).toContain("prescription");
  expect(pendingForPath("/my-health")).not.toContain("departments");
  expect(pendingForPath("/shortages")).not.toContain("hospitalReports");
});
test("role, demo and dashboard pages resolve to the correct category", () => {
  for (const role of Object.keys(pendingRoles)) {
    expect(pendingForPath(`/roles/${role}`)).toEqual(pendingRoles[role]);
    expect(pendingForPath(`/demo/${role}`)).toEqual(pendingRoles[role]);
  }
  expect(pendingForPath("/dashboards/hospital-admin")).toContain("hospitalReports");
  expect(pendingForPath("/dashboards/retail-chemist")).toContain("orderFile");
  expect(pendingForPath("/dashboards/doctor")).not.toContain("hospitalReports");
  expect(pendingForPath("/roles/unknown")).toEqual([]);
  expect(pendingForPath("/roles/toString")).toEqual([]);
});
test("private route parameters and query strings never enter status or source links", () => {
  expect(pendingForPath("/orders/?patient=secret#file")).toEqual(pendingForPath("/orders"));
  expect(pendingForPath("/join/SECRET-CODE")).toEqual(["otp", "contact"]);
  expect(pendingForPath("/not-a-page")).toEqual([]);
  for (const id of Object.keys(pendingItems) as (keyof typeof pendingItems)[]) {
    expect(pendingSource(id)).toMatch(
      /^https:\/\/github.com\/Sridhar-2222\/rx-at-your-fingertips\/(pull\/\d+|blob\/)/,
    );
  }
  expect(pendingSource("orderFile")).toBe(AUDIT_URL);
  expect(pendingSource("recovery")).toBe(AUDIT_URL);
});
test("all labels are bilingual and each pending list has valid unique items", () => {
  for (const label of [
    ...Object.values(pendingUi),
    ...Object.values(remedyUi),
    ...Object.values(pageRemedies).flatMap(({problem,diagnosis,solution,next})=>[problem,diagnosis,solution,next]),
    ...Object.values(pendingItems).map((i) => i.text),
  ]) {
    expect(label.en.trim().length).toBeGreaterThan(0);
    expect(label.te).toMatch(/[\u0C00-\u0C7F]/);
  }
  for (const ids of [...Object.values(pendingPages), ...Object.values(pendingRoles)]) {
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(pendingItems[id]).toBeDefined();
  }
  const shell = readFileSync(new URL("../components/site-shell.tsx", import.meta.url), "utf8");
  expect(shell.split("<PagePending />").length - 1).toBe(1);
  expect(shell.indexOf("<PagePending />")).toBeGreaterThan(shell.indexOf("</main>"));
});

test("every pending item has a bilingual alternative and a plain issue sentence", async () => {
  const { pageIssues, issueUi, projectIssues } = await import("./page-issues");
  expect(Object.keys(pageIssues).sort()).toEqual(Object.keys(pendingItems).sort());
  for (const label of [
    ...Object.values(issueUi),
    ...Object.values(pageIssues).flatMap(({ alternative, issue }) => [alternative, issue]),
    ...projectIssues,
  ]) {
    expect(label.en.trim().length).toBeGreaterThan(0);
    expect(label.te).toMatch(/[ఀ-౿]/);
  }
  for (const { alternative, issue } of Object.values(pageIssues)) {
    expect(alternative.en).toMatch(/[.]$/);
    expect(issue.en).toMatch(/[.]$/);
  }
});
