import { TOPICS, topicOf } from "./sanatana-topics";
import { PROGRAMME_TYPES, darshanSplit, programmeStored, SUBS } from "./temple-space";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  BRAND,
  DEMO_COPY,
  DOORS,
  HOME_BOXES,
  TITLES,
  OTHERS_BLOCK,
  OTHER_SERVICES,
  PALETTES,
  VIEWS,
  errorNote,
  paletteOf,
  ticketId,
  viewFrom,
} from "./sanatana";

describe("Temple Circles (issue #537; renamed 8 Dec 2026)", () => {
  test("demo page shows no fee or free-period details", () => {
    const all = JSON.stringify(DEMO_COPY);
    expect(all).not.toMatch(/₹|100 రోజు|సభ్యత్వ|ఉచిత/);
  });
  test("Home has the owner's four doors and every earlier screen sits inside one", () => {
    expect(BRAND).toEqual({ en: "Temple Circles", te: "Temple Circles" });
    expect(DOORS.map((d) => d.te)).toEqual(["పూజారి స్పేస్", "సనాతన ధర్మం", "పుణ్యక్షేత్రాలు", "మన గుడి", "మన దేవాలయం", "సర్కిల్స్"]);
    for (const d of DOORS) expect(VIEWS).toContain(d.id);
    const inside = new Set(DOORS.flatMap((d) => d.items.map((i) => i.view ?? i.href)));
    for (const v of inside) if (!String(v).startsWith("/")) expect(VIEWS).toContain(v as never);
    for (const id of ["jeevana", "kshetras", "temples", "live", "daily", "special", "sadhana", "seva", "devotees"])
      expect(inside.has(id)).toBe(true);
    for (const href of ["/temple/consult", "/temple/jyotisha", "/temple/yatra"]) expect(inside.has(href)).toBe(true);
    expect(DOORS.find((d) => d.id === "pujari")!.items).toEqual([]); // the Pujari door opens Pujari Space at once
    expect(VIEWS).toContain(OTHERS_BLOCK.id);
  });
  test("no screen text says AI in the name any more", () => {
    const files = ["space-screen.tsx", "space-views.tsx", "space-home-box.tsx"].map((f) =>
      readFileSync(new URL(`../components/temple/space/${f}`, import.meta.url), "utf8"),
    );
    for (const src of files) expect(src.replace(/\/\/.*$/gm, "")).not.toMatch(/సనాతని AI|సనాతన AI|Sanatani AI/);
    expect(JSON.stringify(DEMO_COPY)).not.toMatch(/AI/);
  });
  test("one shared palette on every page, none yellow", () => {
    const bgs = Object.values(PALETTES).map((p) => p.band);
    expect(new Set(bgs).size).toBe(1);
    expect(paletteOf("mahadev")).toBe(PALETTES.mahadev);
    expect(paletteOf("pujari")).toBe(PALETTES.pujari);
    expect(paletteOf("live")).toBe(PALETTES.darshan);
    expect(paletteOf("special")).toBe(PALETTES.programs);
    for (const p of Object.values(PALETTES)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(p.accent.slice(i, i + 2), 16)) as [
        number,
        number,
        number,
      ];
      expect(r > 200 && g > 180 && b < 90).toBe(false); // no yellow accents
    }
  });
  test("unknown view falls back to home", () => {
    expect(viewFrom("pujari")).toBe("pujari");
    expect(viewFrom("x")).toBe("home");
    expect(viewFrom(null)).toBe("home");
  });
  test("ticket ids are short and stable", () => {
    expect(ticketId("0f8a2c4e-1111-2222-3333-444455556666")).toBe("SA-0F8A2C4E");
  });
  test("error note carries no message text or personal data", () => {
    const e = new TypeError("phone 9876543210 key abc");
    const n = errorNote("live", e, new Date("2026-12-03T04:00:00Z"));
    expect(n).toContain("TypeError");
    expect(n).toContain("live");
    expect(n).not.toMatch(/9876|abc|phone/);
  });
  test("other services come from the central role registry and skip the temple itself", () => {
    expect(OTHER_SERVICES.length).toBeGreaterThan(5);
    expect(OTHER_SERVICES.some((s) => s.href === "/temple")).toBe(false);
  });
  test("every linked screen exists in the route tree", () => {
    const tree = readFileSync(new URL("../routeTree.gen.ts", import.meta.url), "utf8");
    const links = [
      "/family",
      "/kids",
      "/circle",
      "/learn-teach",
      "/life",
      "/screens",
      "/temple",
      ...OTHER_SERVICES.map((s) => s.href),
    ];
    for (const l of links) expect(tree).toContain(`'${l.split("?")[0]}'`);
  });
  test("no medicine words on the Sanatana screens", () => {
    for (const f of ["space-screen.tsx", "space-views.tsx", "space-pujari.tsx"]) {
      const src = readFileSync(new URL(`../components/temple/space/${f}`, import.meta.url), "utf8");
      expect(src).not.toMatch(/medicine|prescription|మందు/i);
    }
  });
});

describe("revised Home (10 Dec 2026)", () => {
  test("exactly four boxes with the agreed labels and small buttons", () => {
    expect(HOME_BOXES.map((b) => b.te)).toEqual(["మన దేవాలయం", "పుణ్యక్షేత్రాలు", "సనాతన ధర్మం", "సర్కిల్స్"]);
    expect(HOME_BOXES.map((b) => b.small.length)).toEqual([2, 0, 4, 3]);
    expect(HOME_BOXES[0]!.small.map((x) => x.te)).toEqual(["ప్రత్యేక కార్యక్రమాలు", "దర్శనం"]);
    expect(DOORS.find((d) => d.id === "circles")!.items.map((i) => i.te)).toEqual(["గుడి సర్కిల్స్", "యాత్ర సర్కిల్స్", "నా సర్కిల్స్"]);
  });
  test("every target is a real view or page", () => {
    for (const b of HOME_BOXES) for (const t of [b.main, ...b.small.map((x) => x.to)]) {
      if (t.view) expect(VIEWS).toContain(t.view);
      else expect(t.href).toMatch(/^\/temple\//);
    }
  });
});

describe("special programmes (10 Dec 2026)", () => {
  test("exactly the six types, in order; unstored ones are marked, not faked", () => {
    expect(PROGRAMME_TYPES.map((t) => t.te)).toEqual(["నిత్య కార్యక్రమాలు", "నెలవారీ కార్యక్రమాలు", "మాలలు · దీక్షలు", "భజనలు", "యజ్ఞాలు · హోమాలు", "ప్రత్యేక పూజలు"]);
    expect(PROGRAMME_TYPES.filter((t) => !programmeStored(t)).map((t) => t.id)).toEqual(["monthly", "yajna"]);
    for (const t of PROGRAMME_TYPES) if (t.sub) expect(SUBS.map((s) => s.id)).toContain(t.sub);
  });
});

describe("darshan split (10 Dec 2026)", () => {
  const m = (id: string, kind: "photo" | "video") => ({ id, kind, caption: null, youtube_id: null, temple: "t", temple_name: "T" });
  test("newest photo is the latest, the rest is archive; empty stays empty", () => {
    const r = darshanSplit([m("p1", "photo"), m("p2", "photo"), m("v1", "video")]);
    expect(r.latest.map((x) => x.id)).toEqual(["p1"]);
    expect(r.videos.map((x) => x.id)).toEqual(["v1"]);
    expect(r.archive.map((x) => x.id)).toEqual(["p2"]);
    expect(darshanSplit([])).toEqual({ latest: [], videos: [], archive: [] });
  });
});

describe("Sanatana Dharma, nine independent destinations (10 Dec 2026)", () => {
  test("exactly the nine approved destinations, each its own view", () => {
    expect(TOPICS.map((t) => t.te)).toEqual(["ధర్మం", "జీవన విధానం", "గ్రంథాలు", "యోగం & ధ్యానం", "జ్యోతిష్య శాస్త్రం", "హస్త సాముద్రికం", "వాస్తు శాస్త్రం", "ఖగోళ శాస్త్రం", "పంచాంగం"]);
    const door = DOORS.find((d) => d.id === "sanatani")!.items;
    expect(door.map((i) => i.view)).toEqual(TOPICS.map((t) => t.id));
    for (const t of TOPICS) { expect(VIEWS).toContain(t.id); expect(TITLES[t.id]).toBe(t.te); }
    expect(door.every((i) => !i.href)).toBe(true); // nothing is redirected to the consult or jyotisha pages
  });
  test("home small buttons open their own subject", () => {
    const d = HOME_BOXES.find((b) => b.id === "dharma")!;
    expect(d.small.map((x) => x.to.view)).toEqual(["yoga", "astrology", "palmistry", "vastu"]);
  });
  test("Gita sits inside Granthalu only; Jeevana has all seven subjects; no empty section list", () => {
    expect(TOPICS.find((t) => t.id === "granthalu")!.sections).toContain("భగవద్గీత");
    expect(TOPICS.filter((t) => t.id !== "granthalu").some((t) => t.sections.includes("భగవద్గీత"))).toBe(false);
    expect(TOPICS.find((t) => t.id === "jeevana")!.sections).toHaveLength(7);
    for (const t of TOPICS) expect(t.sections.length).toBeGreaterThan(0);
  });
  test("belief-based subjects carry the tradition-not-science note", () => {
    for (const id of ["astrology", "palmistry", "vastu"]) expect(topicOf(id)!.note).toMatch(/శాస్త్రీయంగా/);
  });
});

describe("vedika space", () => {
  test("volunteers, donations and help share one tile; Family Space stays on the big button", () => {
    const gudi = DOORS.find((d) => d.id === "gudi")!.items.map((i) => i.view);
    for (const v of ["daily", "live", "seva", "special"]) expect(gudi).toContain(v as never);
    expect(paletteOf("seva")).toBe(PALETTES.family);
  });
  test("audio and location migration is additive and keeps the size limits", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync(
      "supabase/migrations/20261203170000_vedika_audio_location.sql",
      "utf8",
    );
    expect(sql).not.toMatch(/drop\s+(table|function|column)/i);
    expect(sql).toContain("<= 400000");
    expect(sql).toContain("temple_space_programme_audio");
  });
  test("audio over the size limit is refused before upload", async () => {
    const { audioToDataUrl, MAX_AUDIO_BYTES } = await import("./temple-space");
    const big = { size: MAX_AUDIO_BYTES + 1 } as unknown as File;
    await expect(audioToDataUrl(big)).rejects.toThrow("bad_audio");
  });
});

describe("sadhana programmes", () => {
  test("kinds match the database check and the migration is additive", async () => {
    const { readFileSync } = await import("node:fs");
    const { PROGRAMME_KINDS } = await import("./temple-space");
    const sql = readFileSync("supabase/migrations/20261203140000_sadhana_programmes.sql", "utf8");
    for (const k of PROGRAMME_KINDS) expect(sql).toContain(`'${k.id}'`);
    expect(sql).not.toMatch(/drop\s+(table|function)/i);
  });
});

import { draftFromSpeech } from "./sanatana";
describe("voice-drafted announcements (#560)", () => {
  test("first sentence is the title, the rest the details", () => {
    expect(draftFromSpeech("రేపు ఉదయం అభిషేకం. ఆరు గంటలకు అందరూ రండి")).toEqual({ title: "రేపు ఉదయం అభిషేకం", body: "ఆరు గంటలకు అందరూ రండి" });
  });
  test("long speech without a full stop: 10 words in the title", () => {
    const d = draftFromSpeech("a b c d e f g h i j k l");
    expect(d.title.split(" ").length).toBe(10);
    expect(d.body).toBe("k l");
  });
  test("empty speech gives nothing", () => expect(draftFromSpeech("  ")).toEqual({ title: "", body: "" }));
});

describe("My Temple landing (owner, #7596243496)", () => {
  test("the మన దేవాలయం card opens the landing, with the five owner-approved rows in order", () => {
    const box = HOME_BOXES.find((b) => b.id === "temple")!;
    expect(box.main).toEqual({ view: "mytemple" });
    const door = DOORS.find((d) => d.id === "mytemple")!;
    // 12 Dec 2026: owner asked to complete మా గుడి – మా దైవం – మా అనుభవాలు; it is added last, the approved five stay first.
    expect(door.items.map((i) => i.te)).toEqual(["పూజారి వేదిక", "దేవాలయం వివరాలు", "ప్రత్యేక కార్యక్రమాలు", "దర్శనం", "భక్తులు–పూజారి సర్కిల్స్", "మా గుడి – మా దైవం – మా అనుభవాలు"]);
    for (const i of door.items) expect(VIEWS).toContain(i.view!);
  });
});
