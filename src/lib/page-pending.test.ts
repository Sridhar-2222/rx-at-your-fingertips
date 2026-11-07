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
import { pendingHow, pendingItems, pendingUi } from "./page-pending-content";

test("every pending item has completion guidance, named helpers and both languages", () => {
  for (const id of Object.keys(pendingItems) as (keyof typeof pendingItems)[]) {
    const entry = pendingHow[id];
    expect(entry).toBeDefined();
    expect(entry.who.length).toBeGreaterThan(0);
    for (const who of entry.who) expect(["claude", "owner", "outside"]).toContain(who);
    expect(entry.how.en.trim().length).toBeGreaterThan(0);
    expect(entry.how.te.trim().length).toBeGreaterThan(0);
  }
});

test("sleep overnight testing is a patient-home test without removing existing checks", () => {
  expect(pendingItems.sleepTest.status).toBe("test");
  expect(pendingHow.sleepTest.who).toEqual(["owner"]);
  expect(pendingForPath("/my-health")).toContain("sleepTest");
  expect(pendingForPath("/my-health")).toContain("vitalScan");
  expect(pendingForPath("/my-health")).toContain("vaultTest");
});

test("pilot-code setup guidance accompanies existing auth and welcome checks", () => {
  expect(pendingItems.pilotCodes.status).toBe("setup");
  expect(pendingHow.pilotCodes.who).toEqual(["claude", "owner", "outside"]);
  expect(pendingForPath("/auth")).toEqual(["otp", "pilotCodes", "pilotRequests"]);
  expect(pendingForPath("/welcome")).toEqual(["otp", "pilotCodes", "pilotRequests"]);
});

test("owner code issuance is setup guidance, not automatic request processing", () => {
  expect(pendingItems.pilotRequests.status).toBe("setup");
  expect(pendingHow.pilotRequests.who).toEqual(["owner", "claude"]);
  expect(pendingForPath("/auth?role=doctor&ref=123")).toEqual(pendingForPath("/auth"));
});

test("special-drug page has manual reminder setup and real record-keeping tests", () => {
  expect(pendingForPath("/special-drugs?record=private")).toEqual(["specialWhatsapp", "specialTest", "phone"]);
  expect(pendingHow.specialWhatsapp.who).toEqual(["owner", "outside"]);
  expect(pendingItems.specialWhatsapp.status).toBe("setup");
});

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
  expect(pendingSource("recovery")).toEndWith("/pull/60");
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


test("fixes finished on 7 Nov 2026 no longer show as pending anywhere", async () => {
  const { pendingPages, pendingRoles } = await import("./page-pending");
  const done = ["recovery", "captureNext", "dateReports", "shareRecipient", "allVaultButtons", "searchAccess", "receiptBatch"];
  for (const list of [...Object.values(pendingPages), ...Object.values(pendingRoles)]) for (const d of done) expect(list as readonly string[]).not.toContain(d);
});
