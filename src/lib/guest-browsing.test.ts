import { describe, expect, test } from "bun:test";
import { browsingAccess, mayMountPrivateScreen, guestAction, guestTitle, guestLinks, guestHasPhoto } from "./guest-browsing";

describe("guest browsing privacy boundary", () => {
  test("missing sign-in opens guest browsing instead of auth", () => {
    expect(browsingAccess("signin")).toBe("guest");
    expect(mayMountPrivateScreen(browsingAccess("signin"))).toBe(false);
  });
  test("signed-in users retain their existing private screens", () => {
    expect(mayMountPrivateScreen(browsingAccess("allow"))).toBe(true);
  });
  test("offline sign-in check is not treated as signed out", () => {
    expect(browsingAccess("offline")).toBe("offline");
    expect(mayMountPrivateScreen(browsingAccess("offline"))).toBe(false);
  });
  for (const action of ["save", "order", "message", "mutation", "read"] as const) {
    test(`guest ${action} requires sign-in`, () => expect(guestAction(action)).toBe("sign-in"));
  }
  test("purchase and photo pages have local photo testing", () => {
    expect(guestHasPhoto("/purchase-invoice")).toBe(true);
    expect(guestHasPhoto("/photo-pilot")).toBe(true);
  });
  test("menus keep feature URLs and task selection", () => {
    expect(guestLinks("/simple").map((l) => l.to)).toEqual(["/shortages", "/photo-pilot", "/orders"]);
    expect(guestLinks("/biz")).toHaveLength(12);
    expect(guestTitle("/purchase-invoice").en).not.toBe("Explore this feature");
  });
});