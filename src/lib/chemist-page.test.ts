import { describe, expect, it } from "vitest";
import { blankChemistPage, chemistFromRow, chemistProblem, chemistToRow } from "./chemist-page";

describe("chemist page", () => {
  it("blank page is valid", () => expect(chemistProblem(blankChemistPage())).toBeNull());
  it("accepts a normal shop page", () => {
    const p = blankChemistPage();
    p.title = "Mega Pharmacy";
    p.phone = "0878 224 4444";
    p.hours = "8 am to 10 pm";
    p.services = ["Open 24 hours", "BP check"];
    p.contacts = [{ label: "Pharmacist", phone: "98765 43210" }];
    p.videos = [{ title: "Our shop", url: "https://youtu.be/abc" }];
    expect(chemistProblem(p)).toBeNull();
  });
  it("refuses medicine, order, bill and payment wording", () => {
    const p = blankChemistPage();
    p.welcome_en = "Order medicines on WhatsApp";
    expect(chemistProblem(p)).not.toBeNull();
    p.welcome_en = "";
    p.services = ["బిల్లు చెల్లింపు"];
    expect(chemistProblem(p)).not.toBeNull();
  });
  it("checks numbers and video links", () => {
    const p = blankChemistPage();
    p.phone = "abc";
    expect(chemistProblem(p)).not.toBeNull();
    p.phone = "";
    p.videos = [{ title: "x", url: "http://bad" }];
    expect(chemistProblem(p)).not.toBeNull();
  });
  it("saves only filled rows and reads rows back", () => {
    const p = blankChemistPage();
    p.services = [" BP check ", ""];
    p.contacts = [{ label: "Shop", phone: "" }, { label: "Owner", phone: "98765 43210" }];
    const r = chemistToRow("b1", p);
    expect(r.services).toEqual(["BP check"]);
    expect(r.contacts).toEqual([{ label: "Owner", phone: "98765 43210" }]);
    expect(chemistFromRow({ title: "Mega", services: ["x"] }).services).toEqual(["x"]);
  });
});
