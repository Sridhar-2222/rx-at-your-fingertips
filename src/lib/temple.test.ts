import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  codeOf,
  embedOf,
  errOf,
  inviteText,
  istLocalToIso,
  mapsUrl,
  textProblem,
  tu,
  whenText,
  youtubeOf,
} from "./temple";

describe("temple screen helpers", () => {
  test("only real YouTube links, normalised like the bot and the database", () => {
    expect(youtubeOf("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    expect(youtubeOf("https://www.youtube.com/live/dQw4w9WgXcQ?si=x")).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    expect(youtubeOf("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    expect(youtubeOf("https://youtube.com.evil.io/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeOf("https://evil.example/youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeOf("javascript:alert(1)")).toBeNull();
    expect(embedOf("dQw4w9WgXcQ")).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(embedOf("bad id")).toBeNull();
  });
  test("plain words only", () => {
    expect(textProblem("Om Namah Shivaya 🙏")).toBeNull();
    expect(textProblem("call 98765 43210")).toBe("phone");
    expect(textProblem("see bit.ly/abc")).toBe("link");
  });
  test("codes", () => {
    expect(codeOf("td-7kq2mx")).toBe("TD-7KQ2MX");
    expect(codeOf("TEMPLE TD-7KQ2MX")).toBe("TD-7KQ2MX");
    expect(codeOf("TD7KQ2MX")).toBe("TD-7KQ2MX");
    expect(codeOf("TD-7KQ2M0")).toBeNull();
  });
  test("India time both ways", () => {
    const iso = istLocalToIso("2026-12-01T07:00")!;
    expect(iso).toBe("2026-12-01T01:30:00.000Z");
    expect(whenText(iso)).toBe("1 Dec, 7:00 AM");
    expect(istLocalToIso("tomorrow")).toBeNull();
  });
  test("invitation links to the event page, never to the bot number, and carries no phone number", () => {
    const s = inviteText(
      {
        code: "TD-7KQ2MX",
        title: "Morning aarti",
        type: "darshan",
        starts_at: null,
        owner_name: "Ravi",
        temple: {
          id: "x",
          name: "Sri Rama Temple",
          town: "Karimnagar",
          deity: null,
          lat: null,
          lng: null,
        },
      },
      "en",
    );
    expect(s).toContain("https://rx-fingertip.lovable.app/temple?e=TD-7KQ2MX");
    expect(s).not.toContain("wa.me");
    expect(s).not.toContain("917842449808");
    expect(s).toContain("Ravi invites you");
    expect(s).toContain("📍 Sri Rama Temple, Karimnagar");
    expect(mapsUrl(18.4, 79.1)).toBe("https://www.google.com/maps/search/?api=1&query=18.4,79.1");
  });
  test("database errors become calm words", () => {
    expect(errOf(new Error("not_signed_in"))).toBe(tu.errSignIn);
    expect(errOf(new Error("bad_link"))).toBe(tu.errLink);
    expect(errOf(new Error("whatever"))).toBe(tu.errGeneral);
  });
  test("every Telugu and English line is filled; no 'app' and no medicine words on this screen", () => {
    for (const [k, v] of Object.entries(tu)) {
      expect(v.en.length, k).toBeGreaterThan(0);
      expect(v.te.length, k).toBeGreaterThan(0);
    }
    const files = [
      "temple.ts",
      "../components/temple/temple-screen.tsx",
      "../components/temple/temple-store.tsx",
      "../components/temple/temple-share.tsx",
      "../components/temple/temple-event.tsx",
      "../components/temple/temple-place.tsx",
      "../components/temple/temple-ui.tsx",
    ];
    for (const f of files) {
      const src = readFileSync(new URL(f, import.meta.url), "utf8");
      const strings = src.match(/"[^"\n]*"|`[^`]*`/g) ?? [];
      for (const s of strings) {
        if (s.includes("http") || s.startsWith('"@/') || s.startsWith('"./')) continue;
        expect(/\bapps?\b|యాప్/i.test(s.replaceAll("మ్యాప్", "")), `${f}: ${s}`).toBe(false); // మ్యాప్ = map, not app
        expect(/\b(medicine|tablet|prescription|pharmacy)\b|మందు/i.test(s), `${f}: ${s}`).toBe(
          false,
        );
      }
    }
  });
});
