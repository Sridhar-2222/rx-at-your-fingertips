// v27: linked numbers get the full menu (with their name), plus their two linked-only lines.
import { assert, assertStringIncludes } from "jsr:@std/assert@1";
import { linkedMenu } from "./ops.ts";
import { replyFor } from "./bot.ts";

Deno.test("v27 linked menu: name, every service, linked-only lines, Fingertip Vault", () => {
  const en = linkedMenu("en", "SRIDHAR");
  assert(en.startsWith("Hi SRIDHAR 🙏\n"), en);
  for (const w of ["Reply one number", "AUTO", "LATER", "9 – 💼 Jobs", "MY PAPERS", "UNLINK", "Fingertip Vault → Saved"]) assertStringIncludes(en, w);
  assert(!en.includes("Rx Vault"), "old Rx Vault name");
  assert(!en.includes("Welcome to Rx Fingertip"), "welcome line replaced by the name");
  const te = linkedMenu("te", "SRIDHAR");
  assert(te.startsWith("నమస్తే SRIDHAR 🙏\n"), te);
  for (const w of ["AUTO", "9 – 💼 ఉద్యోగాలు", "MY PAPERS", "UNLINK", "Fingertip Vault"]) assertStringIncludes(te, w);
  assert(!te.includes("Rx Vault"));
  assert(linkedMenu("en", "").startsWith("Hi 🙏\n"));
});

Deno.test("v29 welcome menu: jobs are number 9 in both languages", () => {
  assertStringIncludes(replyFor("menu", "en", "https://x.test")!, "9 – 💼 Jobs (find a job · send resume · hire)");
  assertStringIncludes(replyFor("menu", "te", "https://x.test")!, "9 – 💼 ఉద్యోగాలు");
});
