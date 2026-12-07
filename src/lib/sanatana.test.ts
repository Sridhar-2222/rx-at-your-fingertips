import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  DEMO_COPY,
  TEMPLE_BLOCKS,
  LEFT_PILLAR,
  RIGHT_PILLAR,
  ROW_BLOCKS,
  OTHERS_BLOCK,
  SADHANA_BLOCK,
  OTHER_SERVICES,
  PALETTES,
  VIEWS,
  errorNote,
  paletteOf,
  ticketId,
  viewFrom,
} from "./sanatana";

describe("Sanatana AI (issue #537)", () => {
  test("demo page shows no fee or free-period details", () => {
    const all = JSON.stringify(DEMO_COPY);
    expect(all).not.toMatch(/₹|100 రోజు|సభ్యత్వ|ఉచిత/);
  });
  test("board labels follow the owner's model and every block opens a real screen", () => {
    expect(TEMPLE_BLOCKS.map((b) => b.te)).toEqual([
      "పుణ్యక్షేత్రాలు",
      "తీర్థయాత్రలు సహాయం",
      "మన గుడి",
    ]);
    expect(LEFT_PILLAR.te).toBe("జీవనం");
    expect(RIGHT_PILLAR.te).toBe("జ్ఞానం");
    expect(ROW_BLOCKS.map((b) => b.te)).toEqual([
      "కార్యక్రమాలు",
      "ప్రార్థన",
      "సేవలు / వాలంటీర్లు",
      "ప్రత్యేక, పవిత్ర ఘట్టాలు",
    ]);
    const ids = new Set(
      [...TEMPLE_BLOCKS, LEFT_PILLAR, RIGHT_PILLAR, ...ROW_BLOCKS, OTHERS_BLOCK, SADHANA_BLOCK].map(
        (b) => b.id,
      ),
    );
    for (const id of ids) expect(VIEWS).toContain(id);
    // every working screen stays reachable from the board
    for (const id of [
      "temples",
      "live",
      "sadhana",
      "daily",
      "jeevana",
      "pilgrimage",
      "seva",
      "knowledge",
      "others",
    ])
      expect(ids.has(id as never)).toBe(true);
  });
  test("distinct palettes, none yellow", () => {
    const bgs = Object.values(PALETTES).map((p) => p.band);
    expect(new Set(bgs).size).toBe(bgs.length);
    expect(paletteOf("mahadev")).toBe(PALETTES.mahadev);
    expect(paletteOf("pujari")).toBe(PALETTES.mahadev);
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

describe("vedika space", () => {
  test("volunteers, donations and help share one tile; Family Space stays on the big button", () => {
    expect(ROW_BLOCKS.map((b) => b.id)).toEqual(["daily", "live", "seva", "special"]);
    expect(LEFT_PILLAR.id).toBe("jeevana");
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
