import { describe, expect, it } from "bun:test";
import { sevaTabFrom, sevaTabUrl } from "./seva-tab";
describe("seva tab address", () => {
  it("reads known tabs, anything else is the first", () => {
    expect(sevaTabFrom("danam")).toBe("danam");
    expect(sevaTabFrom("help")).toBe("help");
    for (const v of [null, undefined, "", "x", "__proto__", "SEVA"]) expect(sevaTabFrom(v)).toBe("seva");
  });
  it("builds addresses", () => {
    expect(sevaTabUrl("/temple/space", "seva")).toBe("/temple/space?v=seva");
    expect(sevaTabUrl("/temple/space", "help")).toBe("/temple/space?v=seva&t=help");
  });
});
