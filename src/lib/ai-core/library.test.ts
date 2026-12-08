import { describe, expect, test } from "bun:test";
import { activeModules, composeInstruction, factsFor, validateManifest, type LibraryModule, type VerifiedFact } from "./library";

const now = new Date("2026-12-07T10:00:00Z");
const reviewed = (id: string, text: string): LibraryModule => ({
  id, version: "2026.12.07.1", status: "reviewed", reviewed_by: "owner", reviewed_at: "2026-12-07", files: ["instructions.md"], text,
});
const draft = (id: string, text: string): LibraryModule => ({
  id, version: "2026.12.07.1", status: "draft", reviewed_by: null, reviewed_at: null, files: ["instructions.md"], text,
});
const fact = (over: Partial<VerifiedFact>): VerifiedFact => ({
  tenant_id: "hosp-a", topic: "fees", text: "OP consultation ₹300", approved: true, valid_until: null, ...over,
});

describe("manifest validation", () => {
  test("a good draft manifest passes", () => {
    expect(validateManifest(draft("hospital", "x"))).toEqual([]);
  });
  test("reviewed modules need a reviewer and a date", () => {
    const p = validateManifest({ ...reviewed("hospital", "x"), reviewed_by: null, reviewed_at: null });
    expect(p.join(" ")).toContain("reviewed_by");
    expect(p.join(" ")).toContain("reviewed_at");
  });
  test("file names cannot leave the folder", () => {
    expect(validateManifest({ ...draft("hospital", "x"), files: ["../secrets.md"] }).length).toBeGreaterThan(0);
    expect(validateManifest({ ...draft("hospital", "x"), files: ["/etc/passwd"] }).length).toBeGreaterThan(0);
  });
  test("bad ids and versions are refused", () => {
    expect(validateManifest({ ...draft("Hospital!", "x") }).join(" ")).toContain("id");
    expect(validateManifest({ ...draft("hospital", "x"), version: "v1" }).join(" ")).toContain("version");
  });
});

describe("only reviewed modules are used", () => {
  test("drafts and retired modules are never active", () => {
    const active = activeModules([draft("hospital", "h"), { ...reviewed("common", "c"), status: "retired" }]);
    expect(active).toEqual([]);
  });
  test("reviewed modules are active", () => {
    expect(activeModules([reviewed("common", "c")]).map((m) => m.id)).toEqual(["common"]);
  });
});

describe("verified facts", () => {
  test("another tenant's facts are never returned", () => {
    const out = factsFor("hosp-b", [fact({ tenant_id: "hosp-a" })], now);
    expect(out).toEqual([]);
  });
  test("unapproved and expired facts are dropped", () => {
    const out = factsFor("hosp-a", [
      fact({ approved: false, topic: "unapproved" }),
      fact({ valid_until: "2026-12-01T00:00:00Z", topic: "expired" }),
      fact({ valid_until: "2026-12-31T00:00:00Z", topic: "current" }),
    ], now);
    expect(out.map((f) => f.topic)).toEqual(["current"]);
  });
  test("at most 30 facts, each capped in length", () => {
    const many = Array.from({ length: 50 }, (_, i) => fact({ topic: `t${i}`, text: "x".repeat(900) }));
    const out = factsFor("hosp-a", many, now);
    expect(out.length).toBe(30);
    expect(out[0]!.text.length).toBe(400);
  });
});

describe("composing one instruction", () => {
  test("draft modules do not reach the instruction; only the safe no-facts line does", () => {
    const out = composeInstruction({
      dept: "hospital", lang: "en", tenant: "hosp-a", now,
      modules: [draft("common", "SECRET COMMON TEXT"), draft("hospital", "SECRET HOSPITAL TEXT")],
      facts: [], allowedTools: ["open_screen", "check_availability", "create_lead"],
    });
    expect(out.text).not.toContain("SECRET");
    expect(out.version).not.toContain("hospital@");
    expect(out.text).toContain("none loaded");
  });

  test("reviewed modules and the tenant's facts are included; tools are limited by the user's rights", () => {
    const out = composeInstruction({
      dept: "hospital", lang: "te", tenant: "hosp-a", now,
      modules: [reviewed("common", "COMMON RULES"), reviewed("hospital", "HOSPITAL RULES")],
      facts: [fact({ text: "Ultrasound ₹800" }), fact({ tenant_id: "hosp-b", text: "Other hospital secret ₹5" })],
      allowedTools: ["open_screen", "check_availability"],
    });
    expect(out.text).toContain("COMMON RULES");
    expect(out.text).toContain("HOSPITAL RULES");
    expect(out.text).toContain("Ultrasound ₹800");
    expect(out.text).not.toContain("Other hospital secret");
    expect(out.tools).toEqual(["open_screen", "check_availability"]);
    expect(out.text).not.toContain("create_booking_request");
    expect(out.version).toContain("hospital@2026.12.07.1");
  });

  test("a user with no rights gets no tools at all", () => {
    const out = composeInstruction({
      dept: "business", lang: "hi", tenant: "shop-1", now, modules: [], facts: [], allowedTools: [],
    });
    expect(out.tools).toEqual([]);
    expect(out.text).toContain("Allowed tools for this turn: none");
  });
});
