import { expect, test } from "bun:test";
import { audioUi, matchAudio, pageGuide } from "./page-audio";

test("audio help covers role homes, existing task pages and unknown pages in both languages", () => {
  for (const path of ["/", "/chemist", "/distributor", "/patient", "/doctor", "/hospital", "/orders", "/my-records", "/photo-pilot", "/purchase-invoice", "/hospital-desk", "/patient-register", "/vault/saved", "/other"]) {
    const guide = pageGuide(path);
    expect(guide.en.length).toBeGreaterThan(40);
    expect(guide.te).toMatch(/[ఀ-౿]/);
  }
  for (const text of Object.values(audioUi)) expect(text.te).toMatch(/[ఀ-౿]/);
});
test("spoken actions match exactly, with optional open/click words", () => {
  const actions = [{ label: "Save my bill" }, { label: "నా సరుకు చూడండి" }];
  expect(matchAudio("Click save my bill.", actions, [])).toEqual({ type: "action", index: 0 });
  expect(matchAudio("నా సరుకు చూడండి", actions, [])).toEqual({ type: "action", index: 1 });
  expect(matchAudio("save", actions, [])).toBeNull();
  expect(matchAudio("", actions, [])).toBeNull();
});
test("duplicate save buttons and repeated quantity fields never choose a row by guessing", () => {
  expect(matchAudio("Save", [{ label: "Save" }, { label: "Save" }], [])).toBeNull();
  expect(matchAudio("Quantity 10", [], [{ label: "Quantity" }, { label: "Quantity" }])).toBeNull();
});
test("dictation preserves names, decimals and punctuation as a proposed field value", () => {
  expect(matchAudio("Name: Ramesh Kumar", [], [{ label: "Name" }])).toEqual({ type: "field", index: 0, value: "Ramesh Kumar" });
  expect(matchAudio("Enter MRP with 12.50", [], [{ label: "MRP" }])).toEqual({ type: "field", index: 0, value: "12.50" });
  expect(matchAudio("పేరు రమేష్", [], [{ label: "పేరు" }])).toEqual({ type: "field", index: 0, value: "రమేష్" });
  expect(matchAudio("Note: first line, then check", [], [{ label: "Note" }])).toEqual({ type: "field", index: 0, value: "first line, then check" });
});
test("a field name must end at a word boundary and include a value", () => {
  expect(matchAudio("Nameplate", [], [{ label: "Name" }])).toBeNull();
  expect(matchAudio("Name", [], [{ label: "Name" }])).toBeNull();
  expect(matchAudio("Medicine name Dolo 650", [], [{ label: "Medicine" }, { label: "Medicine name" }])).toEqual({ type: "field", index: 1, value: "Dolo 650" });
});
test("passwords, passcodes and sign-in codes stay manual", () => {
  for (const label of ["Password", "OTP", "Sign in code", "పాస్‌వర్డ్", "లాగిన్ కోడ్"]) {
    expect(matchAudio(`${label} 123456`, [], [{ label }])).toBeNull();
  }
});

test("profile audio explains the selected details job instead of unrelated file uploads", () => {
  for (const edit of ["hospital", "doctor"]) {
    const guide = pageGuide("/doctors", "?edit=" + edit);
    expect(guide.en).toContain("Save and see my card");
    expect(guide.en).toContain("Show publicly");
    expect(guide.en).not.toContain("photo or file");
    expect(guide.te).toContain("కార్డు");
  }
  expect(pageGuide("/doctors", "?edit=unknown")).toEqual(pageGuide("/doctors"));
  expect(pageGuide("/hospital", "?edit=hospital")).toEqual(pageGuide("/hospital"));
});

test("feature IDs open only a unique checklist destination", () => {
 expect(matchAudio("C05", [{label:"C05 Open feature"}], [])).toEqual({type:"action",index:0});
 expect(matchAudio("C18", [{label:"C18 Stock book"},{label:"C18 Stock report"}], [])).toBeNull();
 expect(matchAudio("C01", [{label:"C010 Open feature"}], [])).toBeNull();
});
