import { describe, expect, it } from "bun:test";
import { templesTabFrom, templesTabUrl } from "./temples-tab";
describe("temples tab address", () => {
  it("t wins when present, else the door's tab", () => {
    expect(templesTabFrom("national", "local")).toBe("national");
    expect(templesTabFrom("local", "national")).toBe("local");
    expect(templesTabFrom(null, "national")).toBe("national");
    for (const v of ["", "x", "__proto__", "NATIONAL"]) expect(templesTabFrom(v, "local")).toBe("local");
  });
  it("builds addresses", () => {
    expect(templesTabUrl("/temple/space", "temples", "national")).toBe("/temple/space?v=temples&t=national");
    expect(templesTabUrl("/temple/space", "kshetras", "local")).toBe("/temple/space?v=kshetras&t=local");
  });
});
