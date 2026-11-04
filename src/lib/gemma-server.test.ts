import { afterEach, beforeEach, expect, test } from "bun:test";
import { callGemma } from "./gemma.server";
import { Route as ReadRoute } from "../routes/api/gemma-read";

const realFetch = globalThis.fetch;
const testEnv = ["GEMMA_API_KEY", "GEMINI_API_KEY", "LOVABLE_API_KEY", "OPENAI_API_KEY", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"];
beforeEach(() => { for (const key of testEnv) delete process.env[key]; });
afterEach(() => { globalThis.fetch = realFetch; for (const key of testEnv) delete process.env[key]; });

test("request turns thinking off and keeps the output cap; no responseMimeType", async () => {
  process.env["GEMMA_API_KEY"] = "test-not-a-real-key";
  let sent: Record<string, unknown> = {};
  globalThis.fetch = (async (_u: unknown, init?: RequestInit) => {
    sent = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "{}" }] } }] }));
  }) as typeof fetch;
  await callGemma([{ text: "x" }], 800);
  const gc = sent.generationConfig as Record<string, unknown>;
  expect(gc.thinkingConfig).toEqual({ thinkingLevel: "minimal" });
  expect(gc.maxOutputTokens).toBe(800);
  expect("responseMimeType" in gc).toBe(false);
});
test("no key: not_configured, and no network call", async () => {
  let called = false;
  globalThis.fetch = (async () => { called = true; return new Response("{}"); }) as unknown as typeof fetch;
  await expect(callGemma([{ text: "x" }], 10)).rejects.toMatchObject({ code: "not_configured" });
  expect(called).toBe(false);
});

test("other provider keys never substitute for a missing Google reader key", async () => {
  process.env["LOVABLE_API_KEY"] = "test-lovable-key";
  process.env["OPENAI_API_KEY"] = "test-openai-key";
  const calls: string[] = [];
  globalThis.fetch = (async (url: unknown) => {
    calls.push(String(url));
    throw new Error("Unexpected provider request");
  }) as typeof fetch;
  await expect(callGemma([{ text: "x" }], 800)).rejects.toMatchObject({ code: "not_configured" });
  expect(calls).toEqual([]);
});

test("read route returns not_configured without downloading or forwarding photos to legacy OCR", async () => {
  const user = "11111111-1111-4111-8111-111111111111";
  const business = "22222222-2222-4222-8222-222222222222";
  const draft = "33333333-3333-4333-8333-333333333333";
  const path = `${business}/${draft}/front.jpg`;
  process.env["SUPABASE_URL"] = "https://reader-test.invalid";
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
  process.env["LOVABLE_API_KEY"] = "test-lovable-key";
  process.env["OPENAI_API_KEY"] = "test-openai-key";
  const calls: string[] = [];
  globalThis.fetch = (async (input: unknown) => {
    const url = String(input);
    calls.push(url);
    if (url === "https://reader-test.invalid/auth/v1/user") return Response.json({ id: user, aud: "authenticated" });
    if (url.startsWith("https://reader-test.invalid/rest/v1/chemist_capture_drafts?")) {
      return Response.json({ id: draft, business_id: business, operation: "product", status: "draft", created_by: user, photos: [{ path }] });
    }
    throw new Error("Unexpected photo or provider request");
  }) as typeof fetch;
  const handlers = ReadRoute.options.server!.handlers!;
  const response = await handlers.POST!({ request: new Request("https://app-test.invalid/api/gemma-read", {
    method: "POST", headers: { "content-type": "application/json", authorization: "Bearer test.payload.signature" },
    body: JSON.stringify({ draft, paths: [path], consent: true }),
  }) } as Parameters<NonNullable<typeof handlers.POST>>[0]);
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ ok: false, error: "not_configured" });
  expect(calls).toHaveLength(2);
  expect(calls.every(url => url.startsWith("https://reader-test.invalid/auth/v1/") || url.startsWith("https://reader-test.invalid/rest/v1/"))).toBe(true);
});

test("Google quota failure never retries through legacy OCR or another provider", async () => {
  process.env["GEMINI_API_KEY"] = "test-google-key";
  process.env["LOVABLE_API_KEY"] = "test-lovable-key";
  process.env["OPENAI_API_KEY"] = "test-openai-key";
  const calls: string[] = [];
  globalThis.fetch = (async (url: unknown) => {
    calls.push(String(url));
    return new Response("{}", { status: 429 });
  }) as typeof fetch;
  await expect(callGemma([{ text: "x" }], 800)).rejects.toMatchObject({ code: "quota" });
  expect(calls).toEqual(["https://generativelanguage.googleapis.com/v1beta/models/gemma-4-31b-it:generateContent"]);
});

import { gemmaTiming } from "./gemma.server";
import { GEMMA_TIMEOUT_MS, GEMMA_TOTAL_BUDGET_MS, gemmaShouldRetry } from "./gemma-core";
const OK = () => new Response(JSON.stringify({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "OK" }] } }] }));
test("timeout is 90 s per attempt and the whole budget stays under 100 s", () => {
  expect(GEMMA_TIMEOUT_MS).toBe(90_000);
  expect(GEMMA_TOTAL_BUDGET_MS).toBeLessThan(100_000);
});
test("retries exactly once after Google 500, then succeeds", async () => {
  process.env["GEMINI_API_KEY"] = "test-google-key"; gemmaTiming.pauseMs = 1;
  let n = 0;
  globalThis.fetch = (async () => (++n === 1 ? new Response(JSON.stringify({ error: { status: "INTERNAL" } }), { status: 500 }) : OK())) as unknown as typeof fetch;
  expect(await callGemma([{ text: "x" }], 50)).toBe("OK");
  expect(n).toBe(2);
});
test("two 500s: only one retry, then provider_error", async () => {
  process.env["GEMINI_API_KEY"] = "test-google-key"; gemmaTiming.pauseMs = 1;
  let n = 0;
  globalThis.fetch = (async () => { n++; return new Response("{}", { status: 500 }); }) as unknown as typeof fetch;
  await expect(callGemma([{ text: "x" }], 50)).rejects.toMatchObject({ code: "provider_error" });
  expect(n).toBe(2);
});
for (const status of [400, 401, 403, 429]) test(`no retry on ${status}`, async () => {
  process.env["GEMINI_API_KEY"] = "test-google-key"; gemmaTiming.pauseMs = 1;
  let n = 0;
  globalThis.fetch = (async () => { n++; return new Response("{}", { status }); }) as unknown as typeof fetch;
  await expect(callGemma([{ text: "x" }], 50)).rejects.toBeDefined();
  expect(n).toBe(1);
});
test("400 API_KEY_INVALID maps to not_configured", async () => {
  process.env["GEMINI_API_KEY"] = "test-google-key";
  globalThis.fetch = (async () => new Response(JSON.stringify({ error: { status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID" }] } }), { status: 400 })) as unknown as typeof fetch;
  await expect(callGemma([{ text: "x" }], 50)).rejects.toMatchObject({ code: "not_configured" });
});
test("retry rule: 500/503/timeout on first attempt only", () => {
  expect(gemmaShouldRetry(1, 500)).toBe(true); expect(gemmaShouldRetry(1, 503)).toBe(true); expect(gemmaShouldRetry(1, "timeout")).toBe(true);
  expect(gemmaShouldRetry(2, 500)).toBe(false); expect(gemmaShouldRetry(1, 429)).toBe(false); expect(gemmaShouldRetry(1, 400)).toBe(false);
});
