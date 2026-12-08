import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { GemmaError } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey } from "@/lib/gemma.server";
import { MAIN_SUPABASE } from "@/lib/vault-app";
import { NOT_FOUND, REFUSALS, buildPrompt, checkReply, present, scopeOf } from "@/lib/sanatana-ask";
import { askFacts, makeDailyLimit, questionOk } from "@/lib/temple-ask";
import type { SpacePublic } from "@/lib/temple-space";

// Ask the temple (owner, 8 Dec 2026). A signed-in devotee (Temple Doorway device key) asks one temple a question.
// 1. Distress, health and personal-prediction questions are answered with fixed text; the model is never called.
// 2. The key is checked in the database (temple_space_do "me"); the temple's PUBLIC page is read with the public
//    function temple_space_public, never anything private, and never facts sent by the browser.
// 3. The question and those numbered facts go to Google's free model (callBestFree; no paid fallback).
// 4. The reply is shown only if every sentence cites a fact we supplied (checkReply); otherwise the fixed "ask the Pujari".
// Nothing is stored: not the question, not the answer.
const allowed = makeDailyLimit();
const json = (body: unknown) => Response.json(body, { headers: { "cache-control": "no-store" } });

export const Route = createFileRoute("/api/temple-ask")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const raw = await request.text();
          if (raw.length > 2000) throw new GemmaError("bad_input");
          let body: { token?: unknown; temple?: unknown; question?: unknown; lang?: unknown };
          try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_input"); }
          const token = typeof body.token === "string" ? body.token : "";
          const temple = typeof body.temple === "string" ? body.temple : "";
          const question = typeof body.question === "string" ? body.question.trim() : "";
          const lang = body.lang === "en" ? "en" : "te";
          if (!/^[0-9a-f]{64}$/.test(token) || !/^[0-9a-f-]{36}$/.test(temple) || !questionOk(question)) throw new GemmaError("bad_input");

          const scope = scopeOf(question);
          if (scope !== "ok") return json({ ok: true, answered: false, answer: REFUSALS[scope][lang] });

          const db = createClient(MAIN_SUPABASE.url, MAIN_SUPABASE.key, { auth: { persistSession: false, autoRefreshToken: false, storage: undefined } });
          const me = await db.rpc("temple_space_do" as never, { p_token: token, p_op: "me", p_temple: null, p_args: {} } as never);
          if (me.error) throw new GemmaError(/not_signed_in/.test(me.error.message ?? "") ? "unauthorized" : "provider_error");
          if (!allowed(token)) throw new GemmaError("quota");
          if (!gemmaKey()) throw new GemmaError("not_configured");

          const pub = await db.rpc("temple_space_public" as never, { p_temple: temple } as never);
          if (pub.error) throw new GemmaError("provider_error");
          const facts = askFacts(pub.data as unknown as SpacePublic, question);
          if (facts.length === 0) return json({ ok: true, answered: false, answer: NOT_FOUND[lang] });

          const reply = await callBestFree([{ text: buildPrompt(question, lang, facts) }], 400, 3000);
          const checked = checkReply(reply, facts);
          return json(checked.ok ? { ok: true, answered: true, answer: present(checked, lang) } : { ok: true, answered: false, answer: NOT_FOUND[lang] });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
