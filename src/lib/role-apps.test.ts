import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROLES } from "./role-shell";
import { ROLE_APPS, roleAppStart, roleManifestHref } from "./role-apps";
import { pageStays } from "./bot-only";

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

describe("Temple Circles (issue #593; renamed 8 Dec 2026)", () => {
  it("devotee app is branded Temple Circles and opens the temple space", () => {
    expect(ROLE_APPS.devotee.name).toBe("Temple Circles");
    expect(roleAppStart("devotee")).toBe("/temple/space?source=app");
  });
  it("Android test app has its own id and opens the temple space", () => {
    const c = JSON.parse(readFileSync("android-sanatani/capacitor.config.json", "utf8"));
    expect(c.appId).toBe("com.rxfingertip.sanatani");
    expect(c.appId).not.toBe(JSON.parse(readFileSync("android-shell/capacitor.config.json", "utf8")).appId);
    expect(c.server.url).toMatch(/^https:\/\/rx-fingertip\.lovable\.app\/temple\/space\?/);
  });
  it("Jobs Android app has its own id and opens the Bharosa work home, which stays open in bot-only mode", () => {
    const c = JSON.parse(readFileSync("android-jobs/capacitor.config.json", "utf8"));
    expect(c.appId).toBe("com.rxfingertip.jobs");
    for (const other of ["android-shell", "android-sanatani", "android-rx-desk"]) {
      expect(c.appId).not.toBe(JSON.parse(readFileSync(`${other}/capacitor.config.json`, "utf8")).appId);
    }
    const url = new URL(c.server.url);
    expect(url.origin).toBe("https://rx-fingertip.lovable.app");
    expect(url.pathname).toBe("/work");
    expect(existsSync("src/routes/work.tsx")).toBe(true);
    expect(pageStays(url.pathname)).toBe(true);
  });
});
