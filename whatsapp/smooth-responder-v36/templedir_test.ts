import { assert } from "jsr:@std/assert@1";
import { TEMPLES } from "./templedir.ts";
const d = { temples: TEMPLES };
Deno.test("temple directory: a phone is shown only with an official source and date", () => {
  assert(d.temples.length > 0);
  for (const t of d.temples) {
    if (t.phone) assert(t.status === "verified" && /^https:\/\/[^ ]+/.test(t.source) && t.verified_on, t.id);
    else assert(t.status === "unverified", t.id);
    assert(!t.source || /gov\.in|\.org|\.in\//.test(t.source), t.id);
  }
});
