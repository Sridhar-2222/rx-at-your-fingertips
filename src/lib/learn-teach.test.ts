import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  asKind,
  codeOf,
  daysLeft,
  KINDS,
  kindInfo,
  ltUi,
  mediaInfo,
  phoneOk,
  POST_KINDS,
  shareText,
  splitSubjects,
  waLink,
} from "./learn-teach";

describe("learn & teach rules", () => {
  test("subjects typed or said at once are split, cleaned and capped at 8", () => {
    expect(splitSubjects("keyboard, tabla and singing")).toEqual(["keyboard", "tabla", "singing"]);
    expect(splitSubjects("Keyboard / keyboard ; x", ["Tabla"])).toEqual(["Tabla", "Keyboard"]);
    expect(splitSubjects("కీబోర్డ్ మరియు తబలా")).toEqual(["కీబోర్డ్", "తబలా"]);
    expect(splitSubjects("a1,b2,c3,d4,e5,f6,g7,h8,i9,j10")).toHaveLength(8);
  });
  test("phones: optional, digits/space/+/- only", () => {
    expect(phoneOk("")).toBe(true);
    expect(phoneOk("98480 12345")).toBe(true);
    expect(phoneOk("call me")).toBe(false);
  });
  test("media: photos and clips only, 20 MB", () => {
    expect(mediaInfo({ type: "video/mp4", size: 1000 })).toEqual({
      kind: "clip",
      ext: "mp4",
      type: "video/mp4",
    });
    expect(mediaInfo({ type: "image/jpeg", size: 21 * 1024 * 1024 })).toEqual({ error: "too_big" });
    expect(mediaInfo({ type: "text/html", size: 10 })).toEqual({ error: "type" });
  });
  test("WhatsApp link for an accepted request adds 91 and names only the class", () => {
    const l = waLink("98480 12345", "Keyboard for beginners");
    expect(l.startsWith("https://wa.me/919848012345?text=")).toBe(true);
    expect(decodeURIComponent(l)).toContain("Keyboard for beginners");
  });
  test("kinds are the same list as the database", () => {
    const sql = readFileSync(
      new URL("../../supabase/migrations/20261130094117_learn_teach.sql", import.meta.url),
      "utf8",
    );
    for (const k of KINDS) expect(sql).toContain(`'${k}'`);
    for (const k of POST_KINDS) expect(sql).toContain(`'${k}'`);
    expect(asKind("nope")).toBe("other");
    expect(Object.keys(kindInfo).sort()).toEqual([...KINDS].sort());
  });
  test("error codes and days left", () => {
    expect(codeOf(new Error("ERROR: no_phone"))).toBe("no_phone");
    expect(codeOf("weird")).toBe("other");
    expect(daysLeft(new Date(Date.now() + 2.5 * 86_400_000).toISOString())).toBe(3);
  });
  test("share text carries title, time and teacher, never a phone", () => {
    const s = shareText(
      {
        title: "Tabla",
        when_text: "Sun 10 am",
        teacher: {
          id: "x",
          name: "Ravi",
          kind: "music",
          subjects: [],
          modes: [],
          town: null,
          about: null,
          photo_path: null,
        },
      },
      "https://x/learn-teach",
    );
    expect(s).toContain("Tabla");
    expect(s).toContain("Ravi");
    expect(s).not.toMatch(/\d{10}/);
  });
  test("page words never say 'app' and every text has Telugu", () => {
    const all: { en: string; te: string }[] = [];
    for (const v of Object.values(ltUi)) {
      if ("en" in (v as object)) all.push(v as { en: string; te: string });
      else all.push(...Object.values(v as Record<string, { en: string; te: string }>));
    }
    for (const x of all) {
      expect(x.te.length).toBeGreaterThan(0);
      expect(x.en).not.toMatch(/\bapp\b/i);
    }
  });
});

describe("children's classes", () => {
  test("age text and bands", async () => {
    const { agesText, AGE_BANDS, KIDS_PLEDGE } = await import("./learn-teach");
    expect(agesText({ age_from: 6, age_to: 9 }, "en")).toBe("Ages 6–9");
    expect(agesText({ age_from: 6, age_to: 9 }, "te")).toBe("వయసు 6–9");
    expect(agesText({ age_from: null, age_to: null }, "en")).toBeNull();
    for (const [a, b] of Object.values(AGE_BANDS)) {
      expect(a).toBeGreaterThanOrEqual(3);
      expect(b).toBeLessThanOrEqual(17);
    }
    expect(KIDS_PLEDGE.en).toMatch(/parent/);
    expect(KIDS_PLEDGE.te.length).toBeGreaterThan(20);
  });
});
