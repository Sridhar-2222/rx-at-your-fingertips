// Server side of /api/live-token (BX-2, see live-voice.ts). Visitors need no sign-in (job card: no compulsory
// registration); spending is held by the per-business daily cap in bz_live_claim, which fails closed.
import { createClient } from "@supabase/supabase-js";
import type { BizRead } from "@/lib/talk-biz";
import { gemmaKey } from "@/lib/gemma.server";
import { AUTH_TOKENS_URL, CALL_MINUTES, LIVE_WS, liveEnv, liveGate, liveInstruction, liveSwitch, tokenBody, tokenFrom, validWord } from "./live-voice";

type Why = "off" | "not_set_up" | "bad_word" | "no_business" | "not_allowed" | "cap" | "provider" | "server";
const fail = (why: Why, status: number) => Response.json({ ok: false, why }, { status, headers: { "cache-control": "no-store" } });

function db() {
  const tr = (s?: string) => s?.trim() || undefined;
  const url = tr(process.env["SUPABASE_URL"]) || (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || "";
  const service = tr(process.env["RXF_SERVICE_KEY"]) || tr(process.env["SUPABASE_SERVICE_ROLE_KEY"]);
  return url && service ? createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export async function liveToken(request: Request): Promise<Response> {
  const sw = liveSwitch(liveEnv(process.env as Record<string, string | undefined>));
  if (!sw.on) return fail("off", 503);
  let word: unknown;
  try { word = ((await request.json()) as { word?: unknown }).word; } catch { word = null; }
  if (!validWord(word)) return fail("bad_word", 400);
  const w = word.trim().toLowerCase();
  const key = gemmaKey();
  const client = db();
  if (!key || !client) return fail("not_set_up", 503);

  const read = await client.rpc("biz_talk_read", { p_word: w });
  if (read.error) { console.error("biz_talk_read", read.error.message); return fail("server", 500); }
  const biz = read.data as BizRead | null;
  if (!biz) return fail("no_business", 404);
  const gate = liveGate(biz, w, sw);
  if (!gate.ok) return gate.why === "off" ? fail("off", 503) : fail("not_allowed", 403);
  const instruction = liveInstruction(biz, biz.kb ?? []);
  if (!instruction) return fail("not_allowed", 403);

  // Count the session BEFORE asking Google, so a broken cap can never mean unlimited spending.
  const claim = await client.rpc("bz_live_claim", { p_word: w, p_cap: gate.cap });
  if (claim.error) { console.error("bz_live_claim", claim.error.message); return fail("not_set_up", 503); }
  const c = claim.data as { ok?: boolean; why?: string } | null;
  if (!c?.ok) return c?.why === "cap" ? fail("cap", 429) : c?.why === "off" ? fail("off", 503) : fail("no_business", 404);

  const now = Date.now();
  let res: Response;
  try {
    res = await fetch(AUTH_TOKENS_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(tokenBody(now, sw.model, instruction)),
      signal: AbortSignal.timeout(10_000),
    });
  } catch { return fail("provider", 502); }
  if (!res.ok) { console.error("auth_tokens", res.status); return fail("provider", 502); }
  const token = tokenFrom(await res.json().catch(() => null));
  if (!token) return fail("provider", 502);
  return Response.json(
    { ok: true, token, model: sw.model, ws: LIVE_WS, endsAt: new Date(now + CALL_MINUTES * 60_000).toISOString() },
    { headers: { "cache-control": "no-store" } },
  );
}
