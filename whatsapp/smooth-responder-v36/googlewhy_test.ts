import { assertEquals } from "jsr:@std/assert@1";
import { googleWhy } from "./handler.ts";

const res = (body: string) => ({ text: () => Promise.resolve(body) });

Deno.test("googleWhy: paused / billing error gives status, reason and message", async () => {
  const body = JSON.stringify({ error: { code: 403, status: "PERMISSION_DENIED", message: "Billing is disabled for project 123456789012. Visit https://console.cloud.google.com/billing",
    details: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "BILLING_DISABLED" }] } });
  assertEquals(await googleWhy(res(body)), { g_status: "PERMISSION_DENIED", g_reason: "BILLING_DISABLED", g_msg: "Billing is disabled for project [n]. Visit [link]" });
});

Deno.test("googleWhy: quota error without details", async () => {
  const body = JSON.stringify({ error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "Quota exceeded" } });
  assertEquals(await googleWhy(res(body)), { g_status: "RESOURCE_EXHAUSTED", g_msg: "Quota exceeded" });
});

Deno.test("googleWhy: masks a key, cuts long text, never throws", async () => {
  assertEquals(await googleWhy(res("bad key AIzaSyA1234567890abcdefXYZ here")), { g_msg: "bad key [key] here" });
  assertEquals((await googleWhy(res("x".repeat(500)))).g_msg!.length, 160);
  assertEquals(await googleWhy(res("")), {});
  assertEquals(await googleWhy({ text: () => Promise.reject(new Error("gone")) }), {});
});
