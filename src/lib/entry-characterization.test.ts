// Block 1 (supervisor 7575651863): CHARACTERIZATION tests. They pin what the code does TODAY (no behaviour change), including known defects,
// so a later change shows up as a deliberate test edit. Source-level only; no live evidence.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { GO_PATHS, goPathOk, goVaultRole, validGoCode } from "./wa-go";
import { BOT_ONLY, pageStays, testerMayOpen } from "./bot-only";

const goSrc = readFileSync("src/routes/go.$code.tsx", "utf8");

test("go code: malformed, short, long, padded, path-like and unicode codes are refused", () => {
  const good = "A".repeat(24);
  expect(validGoCode(good)).toBe(true);
  for (const bad of ["", "short", good + "A", "A".repeat(23) + "=", "../" + "A".repeat(21), "A".repeat(23) + "/", "A".repeat(23) + "ఱ", null, undefined, 5, {}])
    expect(validGoCode(bad as never)).toBe(false);
});
test("go path allowlist: open-redirect and tampered destinations are refused", () => {
  for (const bad of ["//evil.com", "https://evil.com", "http://x", "javascript:alert(1)", "/\\evil.com", "/pharmacy/../admin", "/PHARMACY", "/pharmacy?next=//evil", "/pharmacy#x", " /pharmacy", "/pharmacy ", "/vault/r/../x", "/vault/r/chemist/extra", "/vault/r/", "/unknown", "", null, undefined, 3])
    expect(goPathOk(bad as never)).toBe(false);
  for (const ok of GO_PATHS) expect(goPathOk(ok)).toBe(true);
});
test("vault role path: only known roles, no traversal", () => {
  expect(goVaultRole("/vault/r/chemist")).toBe("chemist");
  expect(goVaultRole("/vault/r/nope")).toBeNull();
  expect(goVaultRole("/vault/r/chemist/../x")).toBeNull();
  expect(goVaultRole("/vault/r/CHEMIST")).toBeNull();
});
test("KNOWN DEFECT (pinned): a used/expired code and a malformed code both open /work, whatever the person wanted", () => {
  expect(goSrc).toContain('a.error === "used_or_expired") { void navigate({ to: "/work", replace: true }); return; }');
  expect(goSrc).toContain('if (!validGoCode(code)) { void navigate({ to: "/work", replace: true }); return; }');
});
test("go page claims through POST /api/go (a GET preview of the link cannot use the code) and only once per mount", () => {
  expect(goSrc).toContain('fetch("/api/go", { method: "POST"');
  expect(goSrc).toContain("started.current = true");
  expect(goSrc).toContain("never send it twice");
});
test("destination comes from the server answer (a.path), not from the URL: the link carries only the code", () => {
  expect(goSrc).toContain("a.path");
  expect(goSrc).not.toContain("useSearch");
  expect(goSrc).not.toMatch(/\?next=|searchParams/);
});
test("bot-only today: legal/auth/go/vault/work/temple/screens stay open; unknown and old role screens do not", () => {
  expect(BOT_ONLY).toBe(true);
  for (const p of ["/privacy", "/auth", "/go/abc", "/vault", "/vault/r/chemist", "/work", "/work/me", "/temple", "/temple/space", "/screens", "/chemist-home", "/hospital-home", "/business-app", "/rx-desk", "/learn-teach", "/kids", "/my-shops"])
    expect(pageStays(p)).toBe(true);
  for (const p of ["/pharmacy", "/my-health", "/chemist", "/distributor", "/patient", "/doctor", "/hospital", "/companion"])
    expect(pageStays(p)).toBe(false);
});
test("bot-only today: department links /chemist, /distributor, /patient, /pharmacy open only for approved testers", () => {
  for (const p of ["/pharmacy", "/chemist", "/distributor", "/patient", "/my-health"]) { expect(pageStays(p, true)).toBe(true); expect(testerMayOpen(p)).toBe(true); }
  expect(testerMayOpen("/doctor")).toBe(false);
});
test("every GO_PATHS destination that is hidden for ordinary accounts is listed (so the loop risk is visible)", () => {
  const hidden = GO_PATHS.filter((p) => !pageStays(p));
  // Pinned list: a change here means a department link started or stopped bouncing people to the WhatsApp screen.
  expect(hidden.sort()).toMatchSnapshot();
});
