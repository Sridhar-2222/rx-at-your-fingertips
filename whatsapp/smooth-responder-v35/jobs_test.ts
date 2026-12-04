import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleJobs, listText, maybePageWord, pageText, vaultText, type JobPage } from "./jobs.ts";

const A = "https://rx-fingertip.lovable.app";
const page: JobPage = { word: "THJOBS", name: "Telangana Health Jobs", name_te: "తెలంగాణ ఆరోగ్య ఉద్యోగాలు", area: "Karimnagar", open_posts: 4 };
const ops = { page: async (w: string) => (w === "THJOBS" ? page : null), pages: async () => [page, { ...page, word: "KNRLAB", name: "Labour", name_te: null }] };
const msg = (text: string) => ({ kind: "text", from: "919000000001", text }) as never;

Deno.test("JOBS lists the pages", async () => {
  const r = await handleJobs(msg("jobs"), "en", A, ops);
  assert(r?.includes("THJOBS") && r.includes("KNRLAB"));
});
Deno.test("a single page goes straight to it", () => {
  assert(listText([page], "en", A).includes("/p/THJOBS?tab=me&side=b"));
});
Deno.test("a page word opens the page with both links and the Store note", async () => {
  const r = (await handleJobs(msg("thjobs"), "en", A, ops))!;
  assert(r.includes(`${A}/p/THJOBS?tab=me&side=b`) && r.includes(`${A}/p/THJOBS?tab=me&side=a`) && r.includes("Bharose AI Store"));
});
Deno.test("Telugu reply uses the Telugu page name", () => {
  assert(pageText(page, "te", A).includes("తెలంగాణ ఆరోగ్య ఉద్యోగాలు"));
});
Deno.test("VAULT replies with the vault link", async () => {
  assertEquals(await handleJobs(msg("Vault"), "en", A, ops), vaultText("en", A));
  assertEquals(await handleJobs(msg("MY STORE"), "en", A, ops), vaultText("en", A));
  assertEquals(await handleJobs(msg("భరోసే AI స్టోర్"), "te", A, ops), vaultText("te", A));
  assert(vaultText("en", A).includes(`${A}/vault`));
});
Deno.test("other words pass through", async () => {
  assertEquals(await handleJobs(msg("silkhouse"), "en", A, ops), undefined);
  assertEquals(await handleJobs(msg("hello there"), "en", A, ops), undefined);
  assertEquals(maybePageWord("12345"), false);
});
Deno.test("no medicine words in any reply", () => {
  for (const t of [pageText(page, "en", A), pageText(page, "te", A), vaultText("en", A), vaultText("te", A)])
    assert(!/(tablet|medicine|mg\b|మందు|మాత్ర(?!మే))/i.test(t)); // "మాత్రమే" = "only"
});
