import { describe, expect, test } from "bun:test";
import {
  claimLink, cleanCode, cleanPhone, extFor, failText, fileProblem, pendingFrom, pendingText, showCode, smsHref, textIsClean,
  titleFromName, validClaimCode, vaultInviteText, vaultJoinLink, vaultReadyText, waHref,
} from "./biz-vault-core";

describe("customer Bharose Store rules", () => {
  test("phone numbers: 10 digits starting 6-9, +91 / 0 removed", () => {
    expect(cleanPhone("98490 11111")).toBe("9849011111");
    expect(cleanPhone("+91 98490-11111")).toBe("9849011111");
    expect(cleanPhone("09849011111")).toBe("9849011111");
    expect(cleanPhone("5849011111")).toBeNull();
    expect(cleanPhone("984901111")).toBeNull();
    expect(cleanPhone("")).toBeNull();
  });
  test("claim codes: 8 letters without 0/O/1/I, typed any way", () => {
    expect(validClaimCode("ABCD EFGH")).toBe(true);
    expect(validClaimCode("abcd-efgh")).toBe(true);
    expect(validClaimCode("ABCDEFG0")).toBe(false);
    expect(validClaimCode("ABCDEFGI")).toBe(false);
    expect(validClaimCode("ABCDEFG")).toBe(false);
    expect(showCode("abcdefgh")).toBe("ABCD EFGH");
    expect(cleanCode(" ab cd ")).toBe("ABCD");
  });
  test("links carry only the code", () => {
    expect(claimLink("abcd efgh", "https://x.app")).toBe("https://x.app/vault/claim/ABCDEFGH");
    expect(vaultJoinLink("k7m2p9qa", "https://x.app")).toBe("https://x.app/vault/join/K7M2P9QA");
  });
  test("messages name only the shop, 'Bharose Store is ready' and the link (rule 00)", () => {
    const link = claimLink("ABCDEFGH", "https://x.app");
    for (const lang of ["en", "te"] as const) {
      for (const text of [vaultReadyText("Sai Kirana", link, lang), vaultInviteText("Sai Kirana", vaultJoinLink("K7M2P9QA", "https://x.app"), lang)]) {
        expect(textIsClean(text)).toBe(true);
        expect(text).toContain("Sai Kirana");
        expect(text).toContain("https://x.app/vault/");
      }
    }
    expect(vaultReadyText("Sai Kirana", link, "en")).toBe("Sai Kirana: your Bharose Store is ready. Open it here: https://x.app/vault/claim/ABCDEFGH");
    expect(textIsClean("Your bill of ₹250 for Dolo 650 mg")).toBe(false);
    expect(textIsClean("మీ మందు ఆర్డర్ సిద్ధం")).toBe(false);
  });
  test("sms and WhatsApp links use the customer's number when known", () => {
    expect(smsHref("9849011111", "a b")).toBe("sms:+919849011111?body=a%20b");
    expect(smsHref(null, "a")).toBe("sms:?body=a");
    expect(waHref("9849011111", "a")).toBe("https://wa.me/919849011111?text=a");
  });
  test("a claim started before sign-in is kept for a week only", () => {
    const now = 1_800_000_000_000;
    expect(pendingFrom(pendingText("claim", "abcd efgh", now), now + 1000)).toEqual({ kind: "claim", code: "ABCDEFGH", at: now });
    expect(pendingFrom(pendingText("claim", "abcd efgh", now), now + 8 * 24 * 3600 * 1000)).toBeNull();
    expect(pendingFrom(pendingText("claim", "bad", now), now)).toBeNull();
    expect(pendingFrom('{"kind":"other","code":"ABCDEFGH","at":1}', now)).toBeNull();
    expect(pendingFrom("not json", now)).toBeNull();
    expect(pendingFrom(pendingText("join", "K7M2P9QA", now), now)?.kind).toBe("join");
  });
  test("files: photos and PDF up to 20 MB", () => {
    expect(fileProblem({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(fileProblem({ type: "application/pdf", size: 20 * 1024 * 1024 })).toBeNull();
    expect(fileProblem({ type: "application/pdf", size: 20 * 1024 * 1024 + 1 })).toBe("big");
    expect(fileProblem({ type: "text/html", size: 10 })).toBe("type");
    expect(fileProblem({ type: "image/svg+xml", size: 10 })).toBe("type");
    expect(fileProblem({ type: "image/png", size: 0 })).toBe("empty");
    expect(extFor("image/jpeg")).toBe("jpg");
    expect(titleFromName("IMG_2031.jpg", "Photo")).toBe("IMG 2031");
    expect(titleFromName(".jpg", "Photo")).toBe("Photo");
  });
  test("database errors become plain messages", () => {
    expect(failText("customer_stopped").en).toContain("stopped");
    expect(failText("bad_phone").en).toContain("10-digit");
    expect(failText("network down").en).toContain("internet");
  });
});
