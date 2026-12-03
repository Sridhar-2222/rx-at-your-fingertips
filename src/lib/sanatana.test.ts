import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  A_BLOCKS,
  DEMO_DAYS,
  FOOTER_COPY,
  I_BLOCKS,
  ROW_BLOCKS,
  OTHERS_BLOCK,
  SADHANA_BLOCK,
  LIFE_BLOCK,
  OTHER_SERVICES,
  PALETTES,
  PAYMENT_ACTIVE,
  VIEWS,
  errorNote,
  membershipOf,
  membershipLine,
  paletteOf,
  ticketId,
  viewFrom,
} from "./sanatana";

describe("Sanatana AI (issue #537)", () => {
  test("footer copy is exactly the owner's text", () => {
    expect(FOOTER_COPY).toBe(
      "100 రోజులు ఉచితం · Demo Period; ఆ తర్వాత ₹100 ఒక్కసారి మాత్రమే — జీవితకాల సభ్యత్వం; సనాతన AI ప్రాథమిక సేవలకు మాత్రమే వర్తిస్తుంది.",
    );
  });
  test("payment activation stays off until the owner approves", () => {
    expect(PAYMENT_ACTIVE).toBe(false);
  });
  test("board labels follow the owner's model and every block opens a real screen", () => {
    expect(A_BLOCKS.map((b) => b.te)).toEqual([
      "ఆలయాలు",
      "ప్రార్థన",
      "నిత్య కార్యక్రమాలు",
      "పుణ్యక్షేత్ర సమాచారం",
      "తీర్థయాత్రలు సహాయం",
    ]);
    expect(I_BLOCKS.map((b) => b.te)).toEqual(["సేవ · దానం · సహాయం", "జ్ఞానం", "గుడి / దైవ కార్య వేదిక"]);
    expect(LIFE_BLOCK.te).toBe("జీవన విధానం");
    expect(ROW_BLOCKS.map((b) => b.te)).toEqual([
      "కృతువులు",
      "పండుగలు",
      "ఆచారాలు",
    ]);
    const ids = new Set(
      [...A_BLOCKS, ...I_BLOCKS, ...ROW_BLOCKS, OTHERS_BLOCK, LIFE_BLOCK, SADHANA_BLOCK].map((b) => b.id),
    );
    for (const id of ids) expect(VIEWS).toContain(id);
    // every working screen stays reachable from the board
    for (const id of [
      "temples",
      "live",
      "sadhana",
      "daily",
      "kratuvulu",
      "pandugalu",
      "acharalu",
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
  test("100 days counted in India time from registration day", () => {
    const since = "2026-12-01T20:00:00Z"; // 2 Dec 01:30 IST = day 1
    const m1 = membershipOf(since, Date.parse("2026-12-02T10:00:00Z"))!;
    expect(m1).toMatchObject({ day: 1, daysLeft: DEMO_DAYS, ended: false });
    const m100 = membershipOf(since, Date.parse("2027-03-11T10:00:00Z"))!;
    expect(m100.day).toBe(100);
    expect(m100.daysLeft).toBe(1);
    expect(m100.endsOn).toBe("2027-03-11");
    const after = membershipOf(since, Date.parse("2027-03-12T10:00:00Z"))!;
    expect(after.ended).toBe(true);
    expect(after.daysLeft).toBe(0);
    expect(membershipLine(after)).toContain("చెల్లింపు ఇంకా ప్రారంభించలేదు");
  });
  test("bad or missing dates give no count", () => {
    expect(membershipOf(null)).toBeNull();
    expect(membershipOf("nope")).toBeNull();
    expect(membershipOf("2099-01-01T00:00:00Z", Date.parse("2026-12-03T00:00:00Z"))).toBeNull();
    expect(membershipLine(null)).toContain("100 రోజులు");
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
      "/life/stories",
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
    expect(I_BLOCKS[0]!.id).toBe("seva");
    expect(LIFE_BLOCK.id).toBe("jeevana");
    expect(ROW_BLOCKS.map((b) => b.id)).toEqual(["kratuvulu", "pandugalu", "acharalu"]);
    expect(paletteOf("seva")).toBe(PALETTES.family);
  });
  test("audio and location migration is additive and keeps the size limits", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync("supabase/migrations/20261203170000_vedika_audio_location.sql", "utf8");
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
