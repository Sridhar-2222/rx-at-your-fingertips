import { describe, expect, it } from "vitest";
import { blankPage, fromRow, moveWord, pageProblem, toRow } from "./patient-page";

describe("patient page", () => {
  it("blank page is valid and has all three buttons", () => {
    const p = blankPage();
    expect(pageProblem(p)).toBeNull();
    expect(p.words.map((w) => w.key)).toEqual(["MY", "REPORTS", "HELP"]);
  });
  it("refuses medicine, order, bill and payment wording", () => {
    const p = blankPage();
    p.welcome_en = "Order your medicines here";
    expect(pageProblem(p)).not.toBeNull();
    p.welcome_en = "";
    p.words[0]!.label_te = "మందులు";
    expect(pageProblem(p)).not.toBeNull();
  });
  it("checks the emergency number", () => {
    const p = blankPage();
    p.emergency_phone = "abc";
    expect(pageProblem(p)).not.toBeNull();
    p.emergency_phone = "0878 224 4444";
    expect(pageProblem(p)).toBeNull();
  });
  it("keeps saved order and adds missing buttons", () => {
    const p = fromRow({ title: "Sai Hospital", words: [{ key: "HELP", on: true, label_en: "Help", label_te: "సహాయం" }] });
    expect(p.words.map((w) => w.key)).toEqual(["HELP", "MY", "REPORTS"]);
    expect(p.title).toBe("Sai Hospital");
  });
  it("moves a button up and down, staying in range", () => {
    const w = blankPage().words;
    expect(moveWord(w, 1, -1).map((x) => x.key)).toEqual(["REPORTS", "MY", "HELP"]);
    expect(moveWord(w, 0, -1)).toBe(w);
  });

  it("accepts departments, numbers and https videos; rejects bad ones", () => {
    const p = blankPage();
    p.departments = ["Cardiology", "Paediatrics"];
    p.contacts = [{ label: "Pharmacy", phone: "0878 224 4444" }, { label: "Lab", phone: "98765 43210" }];
    p.videos = [{ title: "Our hospital", url: "https://youtu.be/abc" }];
    expect(pageProblem(p)).toBeNull();
    p.videos = [{ title: "x", url: "http://bad" }];
    expect(pageProblem(p)).not.toBeNull();
    p.videos = [];
    p.contacts = [{ label: "Lab", phone: "abc" }];
    expect(pageProblem(p)).not.toBeNull();
    p.contacts = [{ label: "Order medicines", phone: "98765 43210" }];
    expect(pageProblem(p)).not.toBeNull();
  });
  it("saves only filled rows", () => {
    const p = blankPage();
    p.departments = [" ICU ", ""];
    p.contacts = [{ label: "Lab", phone: "" }, { label: "OP", phone: "98765 43210" }];
    const r = toRow("b1", p);
    expect(r.departments).toEqual(["ICU"]);
    expect(r.contacts).toEqual([{ label: "OP", phone: "98765 43210" }]);
  });
});
