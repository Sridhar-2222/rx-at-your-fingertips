import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ccProblem, ccUi, codeLink, headerChemist, headerLines, MAX_CHEMISTS, normCode, normWord, PLATFORM_TAG, shareWords, wordFrom } from "./chemist-code";
import { PRIVATE_PATHS, safeNext } from "./auth-content";
import { pageStays } from "./bot-only";

const sql = readFileSync("supabase/migrations/20261208140000_chemist_codes.sql", "utf8");
const code = sql.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");

describe("chemist activation code", () => {
  test("typed codes are tidied the same way as the database", () => {
    for (const raw of [" mega 4821 ", "Mega-4821", "MEGA4821", "m e g a 4 8 2 1"]) expect(normCode(raw)).toBe("MEGA-4821");
    for (const raw of ["", "ab12", "MEGA-48211", "MEGA", "4821", "ABCDEFGHIJK-1234"]) expect(normCode(raw)).toBe("");
    expect(sql).toContain("'^[A-Z]{3,10}[0-9]{4}$'");
  });
  test("the owner's word: 3 to 10 letters, suggested from the shop name", () => {
    expect(normWord("mega")).toBe("MEGA");
    expect(normWord("m1")).toBe("");
    expect(normWord("abcdefghijk")).toBe("");
    expect(wordFrom("Mega Pharmacy")).toBe("MEGA");
    expect(wordFrom("Sri Sai Medicals")).toBe("SRI");
    expect(wordFrom("A1 శ్రీ")).toBe("");
  });
  test("the header carries the chemist used last whose code is still active", () => {
    const row = (n: string, showing: boolean) => ({ business_id: n, business_name: n, showing, last_used_at: "" });
    expect(headerChemist([row("Old", false), row("Mega", true), row("Other", true)])?.business_name).toBe("Mega");
    expect(headerChemist([row("Old", false)])).toBeNull();
    expect(headerChemist(undefined)).toBeNull();
    expect(headerLines("  Mega   Pharmacy ")).toEqual(["Mega Pharmacy", PLATFORM_TAG]);
  });
  test("the message a chemist sends names the shop, the code and the link — and nothing about medicines", () => {
    for (const lang of ["en", "te"] as const) {
      const m = shareWords("Mega Pharmacy", "MEGA-4821", lang);
      expect(m).toContain("MEGA-4821");
      expect(m).toContain(codeLink("MEGA-4821"));
      expect(m.replace(codeLink("MEGA-4821"), "")).not.toMatch(/medicine|tablet|order|prescription|bill|మందు|ఆర్డర్|బిల్లు|\bapp\b/i);
    }
  });
  test("every text has English and Telugu, and avoids the word app", () => {
    for (const [k, v] of Object.entries(ccUi)) {
      expect([k, v.en.length > 0 && v.te.length > 0]).toEqual([k, true]);
      expect([k, /\bapp\b/i.test(v.en)]).toEqual([k, false]);
    }
  });
  test("problems are told in plain words", () => {
    expect(ccProblem("cc_activate P0001 bad_code")).toBe(ccUi.badCode);
    expect(ccProblem("cc_activate P0001 too_many")).toBe(ccUi.tooMany);
    expect(ccProblem("cc_mine PGRST202 Could not find the function public.cc_mine in the schema cache")).toBe(ccUi.notReady);
    expect(ccProblem(undefined)).toBe(ccUi.failed);
  });
  test("database: the chemist gets no customer list and no link to the patient", () => {
    expect(code).not.toMatch(/insert into public\.patient_shop_links/);
    // only the platform owner's list counts customers; nothing returns user ids to a shop
    expect(code.match(/customer_chemists m where m\.business_id = b\.id/g)?.length).toBe(1);
    expect(code).not.toMatch(/returns table\([^)]*user_id/);
    expect(code).toContain("revoke all on public.chemist_codes, public.customer_chemists from public, anon, authenticated");
    expect(code).toContain(`>= ${MAX_CHEMISTS}`);
    expect(code).not.toMatch(/wa_pins/);
  });
  test("the pages open after sign-in and stay open in bot-only mode", () => {
    expect(PRIVATE_PATHS as readonly string[]).toContain("/my-chemist");
    expect(safeNext("/my-chemist")).toBe("/my-chemist");
    for (const path of ["/my-chemist", "/c/MEGA-4821"]) expect([path, pageStays(path)]).toEqual([path, true]);
  });
});
