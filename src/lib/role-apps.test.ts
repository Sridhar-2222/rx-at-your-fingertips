import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROLES } from "./role-shell";
import { ROLE_APPS, roleAppStart, roleManifestHref } from "./role-apps";

describe("one app per role", () => {
  it("every role has its own app name", () => {
    const names = ROLES.map((r) => ROLE_APPS[r.id].name);
    expect(new Set(names).size).toBe(ROLES.length);
  });
  it.each(ROLES.map((r) => r.id))("%s has its own manifest, start page and icons", (id) => {
    const file = `public${roleManifestHref(id)}`;
    expect(existsSync(file)).toBe(true);
    const m = JSON.parse(readFileSync(file, "utf8"));
    expect(m.name).toBe(ROLE_APPS[id].name);
    expect(m.start_url).toBe(roleAppStart(id));
    for (const i of m.icons) expect(existsSync(`public${i.src}`)).toBe(true);
  });
  it("manifest ids are all different", () => {
    const ids = ROLES.map((r) => JSON.parse(readFileSync(`public${roleManifestHref(r.id)}`, "utf8")).id);
    expect(new Set(ids).size).toBe(ROLES.length);
  });
});
