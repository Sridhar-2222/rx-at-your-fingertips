import nodeAssert from "node:assert/strict";
import { devaToTelugu } from "./index.ts";
import { devaToTelugu as appVersion } from "../../../src/lib/deva-telugu.ts";

Deno.test("the function's Telugu-letter table gives exactly what the tested app version gives, for all 701 verses", async () => {
  const verses = JSON.parse(await Deno.readTextFile(new URL("../../library/gita/verses.json", import.meta.url))) as [string, string][];
  nodeAssert.equal(verses.length, 701);
  for (const [ref, t] of verses) nodeAssert.equal(devaToTelugu(t), appVersion(t).text, ref);
  nodeAssert.equal(devaToTelugu("ॐ तत्सत्"), "ఓం తత్సత్");
});
