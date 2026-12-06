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
Deno.test("v36: a single page goes straight to it, with chat words instead of page links", () => {
  const t = listText([page], "en", A);
  assert(t.includes("send JOBS") && t.includes("send POST JOB") && !t.includes("http"), t);
});
Deno.test("v36: a page word answers in chat (JOBS / POST JOB) with the Store note, no link", async () => {
  const r = (await handleJobs(msg("thjobs"), "en", A, ops))!;
  assert(r.includes("send JOBS") && r.includes("Bharose Store") && !r.includes(A), r);
});
Deno.test("Telugu reply uses the Telugu page name", () => {
  assert(pageText(page, "te", A).includes("తెలంగాణ ఆరోగ్య ఉద్యోగాలు"));
});
Deno.test("v36: VAULT explains the Store in chat (no link)", async () => {
  assertEquals(await handleJobs(msg("Vault"), "en", A, ops), vaultText("en", A));
  assertEquals(await handleJobs(msg("MY STORE"), "en", A, ops), vaultText("en", A));
  assertEquals(await handleJobs(msg("భరోసే AI స్టోర్"), "te", A, ops), vaultText("te", A));
  // Issue #640: the new name is a word too, and the reply carries the approved tagline in both languages.
  for (const w of ["FILE BANK", "filebank", "భరోసే స్టోర్", "నా భరోసే స్టోర్"]) assertEquals(await handleJobs(msg(w), "te", A, ops), vaultText("te", A));
  assert(vaultText("te", A).includes("మీ పత్రాలు భద్రపరచుకోండి. అవసరమైనప్పుడు పొందండి."));
  assert(vaultText("en", A).includes("keep your papers safe, get them when you need them"));
  assert(!vaultText("en", A).includes("http") && vaultText("en", A).includes("MY PAPERS"));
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
