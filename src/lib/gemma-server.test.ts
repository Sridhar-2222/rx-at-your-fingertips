import { afterEach, expect, test } from "bun:test";
import { callGemma } from "./gemma.server";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; delete process.env["GEMMA_API_KEY"]; });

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
