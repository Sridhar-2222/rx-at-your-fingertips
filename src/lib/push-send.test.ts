import { describe, expect, it } from "vitest";
import { setupProblems } from "./push-send.server";
describe("push set-up check (names only)", () => {
  it("names what is missing or swapped", () => {
    expect(setupProblems({ pub: null, url: "" })).toEqual(["PUSH_CRON_SECRET", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);
    const longKey = "B".repeat(87), shortKey = "a".repeat(43);
    expect(setupProblems({ secret: "s", pub: null, rawPub: shortKey, priv: longKey, url: "https://x", service: "k" }))
      .toEqual(["VAPID_PUBLIC_KEY (looks wrong: should be the long ~87-character value)", "VAPID_PRIVATE_KEY (looks wrong: should be the short ~43-character value)"]);
    expect(setupProblems({ secret: "s", pub: longKey, rawPub: longKey, priv: shortKey, url: "https://x", service: "k" })).toEqual([]);
  });
});
