import { describe, expect, it } from "bun:test";
import { SCREENS } from "./work-screens";
import { WORK_TABS, WORK_COLOURS, workPair, workAction, matchWorkAction, cataloguePhotoPath } from "./work-screen-presentation";

describe("locked three-zone Work frame", () => {
  it("preserves every approved Telugu label and has an English equivalent", () => {
    for (const screen of SCREENS) {
      for (const value of [screen.title, ...screen.buttons.map(b => b.label)].filter(Boolean)) {
        expect(workPair(value).te).toBe(value);
        expect(workPair(value).en.length).toBeGreaterThan(0);
        expect(/[\u0c00-\u0c7f]/.test(workPair(value).en)).toBe(false);
      }
    }
  });
  it("uses the approved forest tokens and five existing compact doors", () => {
    expect(WORK_COLOURS.forest).toBe("#123C32");
    expect(WORK_COLOURS.glass).toBe("#1B5947");
    expect(WORK_TABS).toHaveLength(5);
    for (const tab of WORK_TABS) expect(SCREENS.some(s => s.id === tab.id)).toBe(true);
  });
  it("keeps all direct app paths inside the authoritative app", () => {
    for (const s of SCREENS) for (const b of s.buttons) {
      const a = workAction(s.id, b);
      if (a.kind === "app") expect(/^\/(?!\/)/.test(a.path)).toBe(true);
      if (a.kind === "screen") expect(SCREENS.some(x => x.id === a.id)).toBe(true);
    }
  });
  it("routes only recognized labels and never forwards arbitrary text", () => {
    expect(matchWorkAction("05", "Download")).toEqual({kind:"app",path:"/work/hire?role=seeker&view=download"});
    expect(matchWorkAction("02", "ఉద్యోగం కావాలి")).toEqual({kind:"screen",id:"03"});
    expect(matchWorkAction("02", "business")).toEqual({kind:"screen",id:"21"});
    expect(matchWorkAction("02", "https://old-app.example")).toBeNull();
    expect(matchWorkAction("02", "my secret phone 0000000000")).toBeNull();
    expect(matchWorkAction("02", "")).toBeNull();
  });
  it("does not claim unsupported resume/document uploads are connected", () => {
    expect(cataloguePhotoPath("05")).toBeUndefined();
    expect(cataloguePhotoPath("21")).toBe("/business-app?section=catalog");
  });
});
