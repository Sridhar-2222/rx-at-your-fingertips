// v27: linked numbers get the full menu (with their name), plus their two linked-only lines.
import { assert, assertStringIncludes } from "jsr:@std/assert@1";
import { linkedMenu } from "./ops.ts";
import { replyFor } from "./bot.ts";

Deno.test("v27 linked menu: name, every service, linked-only lines, Fingertip Vault", () => {
  const en = linkedMenu("en", "SRIDHAR");
  assert(en.startsWith("Hi SRIDHAR 🙏\n"), en);
  for (const w of ["Reply one number", "AUTO", "LATER", "JOBS", "HEALTH JOBS", "MY PAPERS", "UNLINK", "Fingertip Vault → Saved"]) assertStringIncludes(en, w);
  assert(!en.includes("Rx Vault"), "old Rx Vault name");
  assert(!en.includes("Welcome to Rx Fingertip"), "welcome line replaced by the name");
  const te = linkedMenu("te", "SRIDHAR");
  assert(te.startsWith("నమస్తే SRIDHAR 🙏\n"), te);
  for (const w of ["AUTO", "JOBS", "HEALTH JOBS", "MY PAPERS", "UNLINK", "Fingertip Vault"]) assertStringIncludes(te, w);
  assert(!te.includes("Rx Vault"));
  assert(linkedMenu("en", "").startsWith("Hi 🙏\n"));
});

Deno.test("v27 welcome menu names JOBS and HEALTH JOBS in both languages", () => {
  for (const lang of ["en", "te"] as const) {
    const m = replyFor("menu", lang, "https://x.test")!;
    assertStringIncludes(m, "JOBS");
    assertStringIncludes(m, "HEALTH JOBS");
  }
});
