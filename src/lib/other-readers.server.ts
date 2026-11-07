// Server-only calls for the comparison readers. Keys live in the app's (Lovable) secrets: OPENAI_API_KEY plus
// OPENAI_READ_MODEL, and GOOGLE_VISION_API_KEY. Status codes only are logged; never request data or keys.
import { GemmaError } from "@/lib/gemma-core";
import type { ReadFields } from "@/lib/chemist-capture";
import { OPENAI_URL, openaiBody, openaiError, openaiFields, VISION_URL, visionBody, visionError, visionFields } from "@/lib/other-readers-core";
import type { LabelImage } from "@/lib/cloud-read.server";

const TIMEOUT_MS = 60_000;
export const openaiReady = () => !!process.env["OPENAI_API_KEY"] && !!process.env["OPENAI_READ_MODEL"];
export const visionReady = () => !!process.env["GOOGLE_VISION_API_KEY"];
const base = (name: string, fallback: string) => process.env[name] || fallback; // test override only

async function post(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    throw new GemmaError((e as Error)?.name === "TimeoutError" ? "timeout" : "provider_error");
  }
}

export async function readWithOpenAI(images: LabelImage[]): Promise<ReadFields> {
  const res = await post(base("OPENAI_BASE_URL_FOR_TESTS", OPENAI_URL), {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env["OPENAI_API_KEY"]}` },
    body: JSON.stringify(openaiBody(process.env["OPENAI_READ_MODEL"]!, images)),
  });
  if (!res.ok) {
    const code = ((await res.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code;
    console.error("[openai] read failed:", res.status, code ?? "");
    throw new GemmaError(openaiError(res.status, code));
  }
  return openaiFields(await res.json().catch(() => null));
}

export async function readWithVision(images: LabelImage[]): Promise<ReadFields> {
  const res = await post(`${base("VISION_BASE_URL_FOR_TESTS", VISION_URL)}?key=${encodeURIComponent(process.env["GOOGLE_VISION_API_KEY"]!)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(visionBody(images)),
  });
  if (!res.ok) { console.error("[vision] read failed:", res.status); throw new GemmaError(visionError(res.status)); }
  return visionFields(await res.json().catch(() => null), images);
}
