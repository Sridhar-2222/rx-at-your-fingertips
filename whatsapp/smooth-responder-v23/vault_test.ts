import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound } from "./bot.ts";
import { handleVault, looksHealth, titleOf, type Held, type Paper, type VaultOps, type VaultState } from "./vault.ts";

function fake(opts: { other?: boolean; linked?: boolean } = {}) {
  const st: { v: VaultState | null; other: boolean } = { v: null, other: !!opts.other };
  const saved: { f: Held; title: string }[] = [];
  let accounts = 0;
  const ops: VaultOps = {
    async state() { return { vault: st.v, other: st.other }; },
    async hold(_n, f) {
      if (st.v?.step !== "hold") st.v = { step: "hold", files: [] };
      if (st.v.files.length >= 10) return 0;
      if (!st.v.files.some((x) => x.id === f.id)) st.v.files.push(f);
      return st.v.files.length;
    },
    async setPick(_n, ids) { st.v = { step: "pick", ids }; },
    async clear() { st.v = null; },
    async account() { accounts++; return { created: !opts.linked && accounts === 1 }; },
    async save(_n, f, title) { saved.push({ f, title }); return f.mime === "application/pdf" && f.name === "big.pdf" ? "too_big" : "saved"; },
    async papers(): Promise<Paper[]> { return saved.map((s, i) => ({ id: `d${i}`, title: s.title, mime: s.f.mime, created_at: "2026-11-27T10:00:00Z" })); },
    async link(_n, id) { return id === "d0" ? "https://x.supabase.co/signed/d0" : null; },
  };
  return { ops, st, saved, get accounts() { return accounts; } };
}
const msg = (p: Partial<Inbound>): Inbound => ({ id: "w1", from: "919000007001", text: "", kind: "text", phoneNumberId: "p", ...p });
const photo = (id: string, caption?: string) => msg({ kind: "image", media: { id, mime: "image/jpeg", filename: null, ...(caption ? { caption } : {}) } });

Deno.test("photo → ask once, more photos join quietly, 1 makes the account and saves all", async () => {
  const f = fake();
  const a = await handleVault(photo("m1", "Gas bill"), "en", f.ops);
  assert(String(a).includes("Save this to your free *Fingertip Vault*") && String(a).includes("not a health paper"));
  assertEquals(await handleVault(photo("m2"), "en", f.ops), null);
  const r = String(await handleVault(msg({ text: "1", name: "Ravi" }), "en", f.ops));
  assert(r.includes("Your free Fingertip Vault is ready"));
  assert(r.includes("Saved 2 papers"));
  assertEquals(f.saved.map((s) => s.title)[0], "Gas bill");
  assertEquals(f.accounts, 1);
  assertEquals(f.st.v, null);
});

Deno.test("health words in a caption or file name are refused before anything is held", async () => {
  const f = fake();
  const r = String(await handleVault(photo("m1", "Doctor prescription"), "en", f.ops));
  assert(r.includes("Health papers"));
  assertEquals(f.st.v, null);
  const pdf = msg({ kind: "document", media: { id: "m2", mime: "application/pdf", filename: "lab_report.pdf" } });
  assert(String(await handleVault(pdf, "te", f.ops)).includes("ఆరోగ్య పత్రాలు"));
  assert(looksHealth("రక్త పరీక్ష"));
  assert(!looksHealth("Electricity bill Nov"));
  assert(!looksHealth("Aadhaar card"));
});

Deno.test("2 saves nothing; other file types are refused; another step keeps the file", async () => {
  const f = fake();
  await handleVault(photo("m1"), "en", f.ops);
  assertEquals(await handleVault(msg({ text: "2" }), "en", f.ops), "OK, nothing saved.");
  assertEquals(f.saved.length, 0);
  const vid = msg({ kind: "document", media: { id: "v1", mime: "video/mp4", filename: "a.mp4" } });
  assert(String(await handleVault(vid, "en", f.ops)).includes("Only photos"));
  const g = fake({ other: true });
  assertEquals(await handleVault(photo("m1"), "en", g.ops), undefined);
});

Deno.test("linked app account: no new account message; too big file reported", async () => {
  const f = fake({ linked: true });
  await handleVault(msg({ kind: "document", media: { id: "m1", mime: "application/pdf", filename: "big.pdf" } }), "en", f.ops);
  const r = String(await handleVault(msg({ text: "yes" }), "en", f.ops));
  assert(!r.includes("is ready"));
  assert(r.includes("over 10 MB"));
});

Deno.test("MY PAPERS lists, a number sends a 10-minute link, other words leave", async () => {
  const f = fake();
  await handleVault(photo("m1", "Warranty TV"), "en", f.ops);
  await handleVault(msg({ text: "1" }), "en", f.ops);
  const list = String(await handleVault(msg({ text: "MY PAPERS" }), "en", f.ops));
  assert(list.includes("1. 🖼️ Warranty TV"));
  assert(String(await handleVault(msg({ text: "1" }), "en", f.ops)).includes("https://x.supabase.co/signed/d0"));
  await handleVault(msg({ text: "నా పత్రాలు" }), "te", f.ops);
  assertEquals(await handleVault(msg({ text: "0" }), "te", f.ops), undefined);
  assertEquals(f.st.v, null);
  assertEquals(await handleVault(msg({ text: "hello there" }), "en", f.ops), undefined);
});

Deno.test("titles: caption, else file name, else Photo/PDF with India date; no medicine words in replies", async () => {
  const now = Date.UTC(2026, 10, 27, 20, 0); // 1:30 am on 28 Nov in India
  assertEquals(titleOf({ id: "a", mime: "image/jpeg", name: null, caption: null }, now), "Photo · 28 Nov 2026");
  assertEquals(titleOf({ id: "a", mime: "application/pdf", name: "rent.pdf", caption: null }, now), "rent.pdf");
  const f = fake();
  const texts = [await handleVault(photo("m1"), "en", f.ops), await handleVault(msg({ text: "1" }), "en", f.ops)].join(" ");
  assert(!/medicine|tablet|order/i.test(texts));
});

Deno.test("v22: business licences and certificates pass; personal health papers still refused", () => {
  assert(!looksHealth("Drug licence Form 20"));
  assert(!looksHealth("Pharmacy registration certificate"));
  assert(!looksHealth("GST certificate Sri Vasudeva Medical Agencies"));
  assert(!looksHealth("డ్రగ్ లైసెన్స్"));
  assert(looksHealth("Medical bill"));
  assert(looksHealth("Lab report certificate"));
  assert(looksHealth("Doctor prescription"));
  assert(looksHealth("Medical certificate for blood test"));
});
