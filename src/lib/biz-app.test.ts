import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addTag, cleanCode, inviteText, joinLink, MAX_TAGS, removeTag, TAG_CHOICES, waNumber } from "./biz-app";
import { kindOf, sizeText, shelfBytes, shelfFor } from "./phone-papers";
import { PRIVATE_PATHS } from "./auth-content";

describe("Fingertip Business & Customer apps", () => {
  test("tags: trimmed, no repeats ignoring case, at most 8", () => {
    let t: string[] = [];
    t = addTag(t, "  Kirana  ");
    t = addTag(t, "kirana");
    t = addTag(t, "");
    expect(t).toEqual(["Kirana"]);
    for (const c of TAG_CHOICES) t = addTag(t, c);
    expect(t).toHaveLength(MAX_TAGS);
    expect(removeTag(t, "Kirana")).not.toContain("Kirana");
    expect(addTag([], "x".repeat(50))[0]).toHaveLength(30);
  });
  test("join codes are cleaned as typed", () => {
    expect(cleanCode(" ab-12 c9 ")).toBe("AB12C9");
    expect(joinLink("ab12c9", "https://x.app")).toBe("https://x.app/customer-app/join/AB12C9");
  });
  test("WhatsApp numbers: 10-digit Indian mobiles get 91", () => {
    expect(waNumber("98765 43210")).toBe("919876543210");
    expect(waNumber("+91 98765 43210")).toBe("919876543210");
    expect(waNumber("")).toBe("");
  });
  test("the invitation names the business, code and link, in English or Telugu", () => {
    const en = inviteText({ name: "Sai Kirana" }, "ab12c9", "en", "https://x.app");
    expect(en).toContain("Sai Kirana");
    expect(en).toContain("AB12C9");
    expect(en).toContain("https://x.app/customer-app/join/AB12C9");
    expect(/[ఀ-౿]/.test(inviteText({ name: "Sai Kirana" }, "ab12c9", "te"))).toBe(true);
  });
  test("papers stay on the phone: kinds and sizes", () => {
    expect(kindOf({ type: "image/jpeg", name: "a.jpg" })).toBe("photo");
    expect(kindOf({ type: "", name: "DOC-2026-WA0001.pdf" })).toBe("pdf");
    expect(kindOf({ type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: "s.xlsx" })).toBe("sheet");
    expect(kindOf({ type: "application/msword", name: "w.doc" })).toBe("doc");
    expect(kindOf({ type: "application/zip", name: "z.zip" })).toBe("file");
    expect(sizeText(512)).toBe("512 B");
    expect(sizeText(2048)).toBe("2 KB");
    expect(sizeText(3 * 1024 * 1024)).toBe("3.0 MB");
    expect(shelfBytes([{ size: 10 }, { size: 5 }] as never)).toBe(15);
    expect(shelfFor("u1", "customer")).not.toBe(shelfFor("u2", "customer"));
  });
  test("both apps install as their own home-screen apps and need sign-in", () => {
    for (const k of ["business", "customer"]) {
      const m = JSON.parse(readFileSync(new URL(`../../public/apps/${k}.webmanifest`, import.meta.url), "utf8"));
      expect(m.id).toBe(`/${k}-app`);
      expect(m.start_url).toBe(`/${k}-app?source=app`);
      expect(m.display).toBe("standalone");
    }
    expect(PRIVATE_PATHS as readonly string[]).toContain("/business-app");
    expect(PRIVATE_PATHS as readonly string[]).toContain("/customer-app");
  });
});

describe("papers: malware safety", () => {
  test("programs, installers and web pages are never kept", async () => {
    const { isBlockedFile } = await import("./phone-papers");
    for (const name of ["WhatsApp Update.apk", "setup.exe", "run.bat", "invoice.html", "logo.svg", "macro.js", "x.vbs", "game.xapk", "a.HTM"])
      expect(isBlockedFile({ name, type: "" })).toBe(true);
    expect(isBlockedFile({ name: "bill", type: "text/html" })).toBe(true);
    expect(isBlockedFile({ name: "app", type: "application/vnd.android.package-archive" })).toBe(true);
    for (const name of ["bill.jpg", "report.pdf", "stock.xlsx", "letter.docx", "DOC-2026-WA0001.pdf", "notes.txt"])
      expect(isBlockedFile({ name, type: "" })).toBe(false);
  });
  test("only photos, PDF and plain text open inside the app; others go to the phone's own apps", async () => {
    const { safeOpenType } = await import("./phone-papers");
    expect(safeOpenType({ name: "a.jpg", type: "image/jpeg" })).toBe("image/jpeg");
    expect(safeOpenType({ name: "a.pdf", type: "" })).toBe("application/pdf");
    expect(safeOpenType({ name: "n.txt", type: "text/plain" })).toBe("text/plain");
    expect(safeOpenType({ name: "s.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })).toBeNull();
    expect(safeOpenType({ name: "w.docx", type: "" })).toBeNull();
    expect(safeOpenType({ name: "evil.svg", type: "image/svg+xml" })).toBeNull();
    expect(safeOpenType({ name: "page.html", type: "text/html" })).toBeNull();
    // A disguised page: harmless name, dangerous type.
    expect(safeOpenType({ name: "bill.pdf", type: "text/html" })).toBeNull();
  });
});
