import { describe, expect, it } from "bun:test";
import { parseJobWorkSearch, parseBusinessLaunch, resumeText } from "./jobs-business-actions";
import { directWorkPath, SCREENS } from "./work-screens";

describe("direct Jobs & Business actions", () => {
  it("validates action path without accepting untrusted redirects", () => {
    expect(parseJobWorkSearch({ role:"seeker", view:"resume" })).toEqual({role:"seeker",view:"resume"});
    expect(parseJobWorkSearch({ role:"seeker", view:"https://evil.example" })).toEqual({role:"seeker",view:"jobs"});
    expect(parseJobWorkSearch({ view:"post" })).toEqual({view:"post"});
    expect(parseJobWorkSearch({ view:"download" })).toEqual({});
    expect(parseBusinessLaunch({section:"settings"})).toEqual({section:"settings"});
    expect(parseBusinessLaunch({section:"https://evil.example"})).toEqual({});
  });
  it("directly routes verified actions; does not present unimplemented offers or uploads as working", () => {
    expect(directWorkPath("05","తయారు చేయండి")).toBe("/work/hire?role=seeker&view=resume");
    expect(directWorkPath("07","ఉద్యోగ ప్రకటన")).toBe("/work/hire?view=post");
    expect(directWorkPath("27","ఉత్పత్తులు")).toBe("/business-app?section=catalog");
    expect(directWorkPath("22","ప్రకటించండి")).toBeUndefined();
    expect(directWorkPath("05","అప్లోడ్")).toBeUndefined();
    const direct = SCREENS.flatMap(s=>s.buttons.map(b=>directWorkPath(s.id,b.label))).filter(Boolean);
    expect(direct.length).toBeGreaterThan(15);
    for (const path of direct) expect(path!.startsWith("/")).toBe(true);
  });
  it("formats only resume fields including zero experience, never private phone or proof", () => {
    expect(resumeText({ name:"Test", experience_years:0, skills:"Telugu", title:"Assistant" })).toContain("Experience (years) / అనుభవం: 0");
    const untrusted={name:"Test",phone:"9999999999",has_proof:true};
    expect(resumeText(untrusted)).not.toContain("9999999999");
    expect(resumeText(untrusted)).not.toContain("has_proof");
  });
});
