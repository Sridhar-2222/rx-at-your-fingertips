import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import {
  circleProblem, circleUi, CIRCLE_MAX_PER_SIDE, isCircleKind, licenceProblem, nameProblem, openCircles, partnerAction,
  type Circle, type MyCircle,
} from "./trade-circles";

describe("trade circle rules", () => {
  test("only chemists and distributors take part", () => {
    expect(isCircleKind("chemist")).toBe(true);
    expect(isCircleKind("distributor")).toBe(true);
    for (const k of ["hospital", "clinic", "patient", "", null, undefined]) expect(isCircleKind(k)).toBe(false);
  });

  test("name and licence limits match the database", () => {
    expect(nameProblem("ab")).toBe(circleUi.badName);
    expect(nameProblem("  Karimnagar Trade ")).toBeNull();
    expect(nameProblem("x".repeat(81))).toBe(circleUi.badName);
    expect(licenceProblem("  ")).toBe(circleUi.badLicence);
    expect(licenceProblem("DL-20B-001")).toBeNull();
    expect(licenceProblem("x".repeat(61))).toBe(circleUi.badLicence);
  });

  test("what each side can do with a partner", () => {
    expect(partnerAction("chemist", "none")).toBe("connect");
    expect(partnerAction("chemist", "pending")).toBe("connect");
    expect(partnerAction("chemist", "active")).toBe("order");
    expect(partnerAction("distributor", "active")).toBe("linked");
    expect(partnerAction("distributor", "none")).toBe("connect");
    expect(partnerAction("chemist", "revoked")).toBe("blocked");
    expect(partnerAction("distributor", "revoked")).toBe("blocked");
  });

  test("circles to join leave out mine and paused ones", () => {
    const c = (id: string, status = "active"): Circle => ({ circle_id: id, name: id, area: null, status, chemists: 0, distributors: 0 });
    const mine: MyCircle[] = [{ circle_id: "a", name: "a", area: null, circle_status: "active", status: "pending" }];
    expect(openCircles([c("a"), c("b"), c("c", "paused")], mine).map((x) => x.circle_id)).toEqual(["b"]);
  });

  test("database errors become plain messages", () => {
    expect(circleProblem("tc_decide P0001 circle_full")).toBe(circleUi.full);
    expect(circleProblem("tc_connect P0001 blocked")).toBe(circleUi.isBlocked);
    expect(circleProblem("tc_request_join P0001 not_allowed")).toBe(circleUi.adminOnly);
    expect(circleProblem("tc_create P0001 name_taken")).toBe(circleUi.nameTaken);
    expect(circleProblem("tc_my PGRST202 Could not find the function public.tc_my(p_business) in the schema cache")).toBe(circleUi.notReady);
    expect(circleProblem(undefined)).toBe(circleUi.failed);
  });

  test("every text has both languages and none says 'app' or names WhatsApp", () => {
    for (const v of Object.values(circleUi)) {
      expect(v.en.length).toBeGreaterThan(0);
      expect(v.te.length).toBeGreaterThan(0);
      expect(v.en).not.toMatch(/\bapp\b|whatsapp/i);
    }
  });
});

describe("the database step keeps the same rules", () => {
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  const file = readdirSync(dir).filter((f) => f.endsWith("_trade_circles.sql")).sort().pop()!;
  // comment lines (they carry the rollback steps) are not part of what runs
  const sql = readFileSync(new URL(file, dir), "utf8").split("\n").filter((l) => !l.trimStart().startsWith("--")).join("\n");
  test("100 per side, licence needed, no table access from the phone", () => {
    expect(CIRCLE_MAX_PER_SIDE).toBe(100);
    expect(sql).toContain(">= 100");
    expect(sql).toContain("char_length(btrim(licence_no)) between 3 and 60");
    expect(sql).toContain("revoke all on public.trade_circles, public.trade_circle_members from public, anon, authenticated");
  });
  test("it adds only; the order functions are not replaced", () => {
    expect(sql).not.toMatch(/create or replace function public\.(submit_order|respond_order|request_trade_link|respond_trade_link)/i);
    expect(sql).not.toMatch(/\b(drop|alter) (table|function|policy) (?!public\.trade_circle)/i);
  });
  test("the screen never orders by itself: it only connects, then hands over to the order page", () => {
    const page = readFileSync(new URL("../routes/_authenticated/trade-circle.tsx", import.meta.url), "utf8");
    expect(page).not.toContain("submit_order");
    expect(page).toContain('to="/orders"');
    expect(page).not.toMatch(/wa\.me|whatsapp/i);
  });
});
