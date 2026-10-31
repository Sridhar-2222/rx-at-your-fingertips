import { expect, test } from "bun:test";
import { dashboards } from "./dashboard-content";
import { QR_JOIN_ENABLED } from "./launch-flags";
import { joinTextSets, psErrors, psUi } from "./patient-shops";
import { homeKind, tasksFor } from "./role-home";

const hasQr = (t: { en: string; te: string }) => /QR/i.test(t.en) || /QR/i.test(t.te);

test("both joining wordings have the same keys and full Telugu and English", () => {
  expect(Object.keys(joinTextSets.code).sort()).toEqual(Object.keys(joinTextSets.qr).sort());
  for (const set of [joinTextSets.qr, joinTextSets.code]) {
    for (const [k, v] of Object.entries(set)) {
      expect(v.en.trim().length, k).toBeGreaterThan(0);
      expect(v.te.trim().length, k).toBeGreaterThan(0);
      expect(v.te, k).not.toBe(v.en);
    }
  }
});

test("the until-launch wording never mentions a QR code", () => {
  for (const [k, v] of Object.entries(joinTextSets.code)) expect(hasQr(v), k).toBe(false);
});

test("with QR joining off, no patient or chemist joining text mentions QR", () => {
  if (QR_JOIN_ENABLED) return;
  // qrAlt labels the QR image, which is not rendered while the switch is off.
  for (const [k, v] of Object.entries(psUi)) if (k !== "qrAlt") expect(hasQr(v), k).toBe(false);
  for (const [k, v] of Object.entries(psErrors)) expect(hasQr(v), k).toBe(false);
  for (const kind of ["chemist", "patient"]) {
    expect(homeKind(kind), kind).not.toBeNull();
    for (const task of tasksFor(kind)) {
      expect(hasQr(task.title), task.to).toBe(false);
      expect(hasQr(task.hint), task.to).toBe(false);
    }
  }
  for (const f of dashboards.patient.features) {
    expect(hasQr(f.title), f.title.en).toBe(false);
    expect(hasQr(f.benefit), f.title.en).toBe(false);
  }
});
