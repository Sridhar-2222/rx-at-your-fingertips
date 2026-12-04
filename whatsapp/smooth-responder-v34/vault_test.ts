import { assert, assertEquals } from "jsr:@std/assert@1";
import { outBody, type Inbound, type Out } from "./bot.ts";
import { BATCH_MS, fileOut, handleVault, handleVaultFind, looksHealth, lookupWords, titleOf, type Held, type Paper, type VaultOps, type VaultState } from "./vault.ts";

function fake(opts: { other?: boolean; linked?: boolean; old?: boolean } = {}) {
  const st: { v: VaultState | null; other: boolean } = { v: null, other: !!opts.other };
  const docs: (Paper & { wa: boolean })[] = [];
  let accounts = 0;
  const ops: VaultOps = {
    async state() { return { vault: st.v, other: st.other }; },
    async setPick(_n, items) { st.v = { step: "pick", ids: items.map((p) => p.id), items }; },
    async clear() { st.v = null; },
    async account() { accounts++; return { created: !opts.linked && accounts === 1 }; },
    async save(_n, f, title) {
      if (f.name === "big.pdf") return "too_big";
      const at = opts.old ? Date.now() - 2 * BATCH_MS : Date.now();
      docs.unshift({ id: `d${docs.length}`, title, mime: f.mime, created_at: new Date(at).toISOString(), wa: true });
      return "saved";
    },
    async papers() { return docs.slice(0, 10); },
    async find(_n, words) { return docs.filter((d) => words.every((w) => d.title.toLowerCase().includes(w.toLowerCase()))); },
    async link(_n, id) { return docs.some((d) => d.id === id) ? `https://x.supabase.co/signed/${id}?token=t` : null; },
    async remove(_n, id) {
      const i = docs.findIndex((d) => d.id === id && Date.now() - new Date(d.created_at).getTime() < 3600_000);
      if (i < 0) return false;
      docs.splice(i, 1);
      return true;
    },
  };
  return { ops, st, docs, get accounts() { return accounts; } };
}
const msg = (p: Partial<Inbound>): Inbound => ({ id: "w1", from: "919000007001", text: "", kind: "text", phoneNumberId: "p", ...p });
const photo = (id: string, caption?: string) => msg({ kind: "image", media: { id, mime: "image/jpeg", filename: null, ...(caption ? { caption } : {}) } });
const pdf = (id: string, filename: string) => msg({ kind: "document", media: { id, mime: "application/pdf", filename } });

Deno.test("v23: a photo is saved at once — no question, no 1; first time makes the account", async () => {
  const f = fake();
  const r = String(await handleVault(photo("m1", "PAN card"), "en", f.ops));
  assert(r.includes("Your free Bharose AI Store is ready"));
  assert(r.includes("✅ Saved: PAN card"));
  assert(r.includes("UNDO"));
  assert(!r.includes("1 –"));
  assertEquals(f.docs.length, 1);
  assertEquals(f.accounts, 1);
  assertEquals(f.st.v, null);
});

Deno.test("v23: forwarding many in a row = one reply, then a count every 5th", async () => {
  const f = fake({ linked: true });
  const replies = [];
  for (let i = 1; i <= 10; i++) replies.push(await handleVault(photo(`m${i}`, `Paper ${i}`), "en", f.ops));
  assert(String(replies[0]).includes("✅ Saved: Paper 1"));
  assertEquals(replies.slice(1, 4), [null, null, null]);
  assertEquals(replies[4], "✅ 5 papers saved.");
  assertEquals(replies[9], "✅ 10 papers saved.");
  assertEquals(f.docs.length, 10);
});

Deno.test("v23: a paper sent later (not in a batch) gets its own reply", async () => {
  const f = fake({ linked: true, old: true });
  await handleVault(photo("m1", "Rent agreement"), "en", f.ops);
  assert(String(await handleVault(photo("m2", "Gas connection"), "en", f.ops)).includes("✅ Saved: Gas connection"));
});

Deno.test("v23: no caption = tip to add one; Telugu reply", async () => {
  const f = fake({ linked: true });
  const r = String(await handleVault(photo("m1"), "te", f.ops));
  assert(r.includes("✅ సేవ్ అయింది: Photo ·"));
  assert(r.includes("చిట్కా"));
});

Deno.test("health words in a caption or file name are refused before anything is saved", async () => {
  const f = fake();
  assert(String(await handleVault(photo("m1", "Doctor prescription"), "en", f.ops)).includes("Health papers"));
  assert(String(await handleVault(pdf("m2", "lab_report.pdf"), "te", f.ops)).includes("ఆరోగ్య పత్రాలు"));
  assertEquals(f.docs.length, 0);
  assertEquals(f.accounts, 0);
  assert(looksHealth("రక్త పరీక్ష"));
  assert(!looksHealth("Electricity bill Nov"));
  assert(!looksHealth("Aadhaar card"));
});

Deno.test("v22 rules kept: licences and certificates pass; personal health papers refused", () => {
  assert(!looksHealth("Drug licence Form 20"));
  assert(!looksHealth("GST certificate Sri Vasudeva Medical Agencies"));
  assert(!looksHealth("డ్రగ్ లైసెన్స్"));
  assert(looksHealth("Medical bill"));
  assert(looksHealth("Lab report certificate"));
  assert(looksHealth("Medical certificate for blood test"));
});

Deno.test("other file types refused; another waiting step keeps the file; too big reported", async () => {
  const f = fake();
  assert(String(await handleVault(msg({ kind: "document", media: { id: "v1", mime: "video/mp4", filename: "a.mp4" } }), "en", f.ops)).includes("Only photos"));
  assertEquals(await handleVault(photo("m1"), "en", fake({ other: true }).ops), undefined);
  const g = fake({ linked: true });
  const r = String(await handleVault(pdf("m2", "big.pdf"), "en", g.ops));
  assert(r.includes("over 10 MB") && !r.includes("Saved"));
});

Deno.test("UNDO removes the last paper; nothing to undo says so", async () => {
  const f = fake({ linked: true });
  await handleVault(photo("m1", "Old ID"), "en", f.ops);
  await handleVault(photo("m2", "Wrong photo"), "en", f.ops);
  assertEquals(await handleVault(msg({ text: "UNDO" }), "en", f.ops), "🗑️ Removed: Wrong photo");
  assertEquals(f.docs.map((d) => d.title), ["Old ID"]);
  const g = fake({ linked: true, old: true });
  await handleVault(photo("m1", "Kept"), "en", g.ops);
  g.docs[0].created_at = new Date(Date.now() - 2 * 3600_000).toISOString();
  assert(String(await handleVault(msg({ text: "తీసేయి" }), "te", g.ops)).includes("గత గంటలో"));
  assertEquals(g.docs.length, 1);
});

Deno.test("MY PAPERS lists; a number sends the file itself (photo as photo, PDF as document)", async () => {
  const f = fake({ linked: true });
  await handleVault(photo("m1", "Warranty TV"), "en", f.ops);
  await handleVault(pdf("m2", "rent.pdf"), "en", f.ops);
  const list = String(await handleVault(msg({ text: "MY PAPERS" }), "en", f.ops));
  assert(list.includes("1. 📄 rent.pdf") && list.includes("2. 🖼️ Warranty TV"));
  const one = await handleVault(msg({ text: "2" }), "en", f.ops) as Out[];
  assertEquals(one[0].image?.caption, "Warranty TV");
  assert(one[0].image?.link?.startsWith("https://x.supabase.co/signed/"));
  const two = await handleVault(msg({ text: "1" }), "en", f.ops) as Out[];
  assertEquals(two[0].document?.filename, "rent.pdf");
  assertEquals(outBody(two[0], "919000007001")?.type, "document");
  assertEquals(await handleVault(msg({ text: "0" }), "en", f.ops), undefined);
  assertEquals(f.st.v, null);
});

Deno.test("a word from a paper's name sends it; several = a list; unknown words fall through", async () => {
  const f = fake({ linked: true });
  await handleVault(photo("m1", "PAN card Preetham"), "en", f.ops);
  await handleVault(photo("m2", "Aadhaar card"), "en", f.ops);
  const pan = await handleVaultFind(msg({ text: "pan" }), "en", f.ops) as Out[];
  assertEquals(pan[0].image?.caption, "PAN card Preetham");
  const cards = String(await handleVaultFind(msg({ text: "card" }), "en", f.ops));
  assert(cards.includes('Papers with "card"') && cards.includes("Reply a number"));
  assertEquals(await handleVaultFind(msg({ text: "auto" }), "en", f.ops), undefined);
  assertEquals(await handleVaultFind(msg({ text: "hi" }), "en", f.ops), undefined);
  assertEquals(await handleVaultFind(msg({ text: "pan", forwarded: true }), "en", f.ops), undefined);
  assertEquals(await handleVaultFind(msg({ text: "pan" }), "en", fake({ other: true }).ops), undefined);
});

Deno.test("lookup words, names and files", () => {
  assertEquals(lookupWords(" PAN  card "), ["PAN", "card"]);
  assertEquals(lookupWords("ఆధార్"), ["ఆధార్"]);
  assertEquals(lookupWords("12"), null);
  assertEquals(lookupWords("please send my pan card now"), null);
  assertEquals(lookupWords("https://x.com"), null);
  assertEquals(lookupWords("menu"), null);
  const now = Date.UTC(2026, 10, 27, 20, 0); // 1:30 am on 28 Nov in India
  assertEquals(titleOf({ id: "a", mime: "image/jpeg", name: null, caption: null } as Held, now), "Photo · 28 Nov 2026");
  assertEquals(fileOut({ id: "d", title: "Scan/ID: card", mime: "image/heic", created_at: "" }, "https://a.b/c").document?.filename, "ScanID card.heic");
});

Deno.test("a v22 question still waiting: a new photo saves both; 1 saves them; 2 saves nothing", async () => {
  const f = fake({ linked: true });
  f.st.v = { step: "hold", files: [{ id: "h1", mime: "image/jpeg", name: null, caption: "Old held" }] };
  assert(String(await handleVault(photo("m1", "New"), "en", f.ops)).includes("2 papers saved"));
  assertEquals(f.docs.length, 2);
  const g = fake({ linked: true });
  g.st.v = { step: "hold", files: [{ id: "h1", mime: "image/jpeg", name: null, caption: "Held" }] };
  assert(String(await handleVault(msg({ text: "1" }), "en", g.ops)).includes("Saved: Held"));
  const h = fake({ linked: true });
  h.st.v = { step: "hold", files: [{ id: "h1", mime: "image/jpeg", name: null, caption: "Held" }] };
  assertEquals(await handleVault(msg({ text: "2" }), "en", h.ops), "OK, nothing saved.");
  assertEquals(h.docs.length, 0);
});

Deno.test("no medicine words in any reply", async () => {
  const f = fake();
  const texts = [await handleVault(photo("m1"), "en", f.ops), await handleVault(msg({ text: "MY PAPERS" }), "en", f.ops),
    await handleVault(msg({ text: "UNDO" }), "en", f.ops)].map(String).join(" ");
  assert(!/medicine|tablet|order/i.test(texts));
});
