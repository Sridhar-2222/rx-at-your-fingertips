import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { GemmaError, parseJsonObject } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey } from "@/lib/gemma.server";
import { MAIN_SUPABASE } from "@/lib/vault-app";
import { REFUSALS, scopeOf } from "@/lib/sanatana-ask";
import { ASSIST_FALLBACK, ASSIST_MAX, assistPrompt, assistSafe, textAllowed, type AssistContext } from "@/lib/consultations";

// Sanatani Consultations · AI assistant (owner, 6 Dec 2026). A signed-in devotee asks one consultant's assistant a question.
// sc_ai_context (database) checks the device key, the consultant's AI switch and daily limits, logs who + when (never the
// words) and returns ONLY that consultant's own public words. The question (max 300 characters, no phone numbers or links)
// and those words go to Google's free model (callBestFree; no paid fallback). The answer is shown only when the model says
// it is in scope AND every number in it appears in the consultant's facts (assistSafe); otherwise a fixed "please book" line.
// Nothing is stored. No predictions, readings, remedies or advice: those are for the consultant in person.
export const Route = createFileRoute("/api/sanatani-assist")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const raw = await request.text();
          if (raw.length > 2000) throw new GemmaError("bad_input");
          let body: { token?: unknown; word?: unknown; question?: unknown; lang?: unknown };
          try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_input"); }
          const token = typeof body.token === "string" ? body.token : "";
          const word = typeof body.word === "string" ? body.word.trim().toLowerCase() : "";
          const question = typeof body.question === "string" ? body.question.trim() : "";
          const lang = body.lang === "en" ? "en" : "te";
          if (!/^[0-9a-f]{64}$/.test(token) || !/^[a-z0-9][a-z0-9-]{2,29}$/.test(word)) throw new GemmaError("bad_input");
          if (question.length < 2 || question.length > ASSIST_MAX || !textAllowed(question)) throw new GemmaError("bad_input");
          // A person in distress gets people first, never a model reply (no quota spent, nothing sent out).
          if (scopeOf(question) === "distress") return Response.json({ ok: true, answered: false, answer: REFUSALS.distress[lang] }, { headers: { "cache-control": "no-store" } });
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const db = createClient(MAIN_SUPABASE.url, MAIN_SUPABASE.key, { auth: { persistSession: false, autoRefreshToken: false, storage: undefined } });
          const { data, error } = await db.rpc("sc_ai_context" as never, { p_token: token, p_word: word } as never);
          if (error) {
            const m = error.message ?? "";
            if (/not_signed_in/.test(m)) throw new GemmaError("unauthorized");
            if (/too_often/.test(m)) throw new GemmaError("quota");
            if (/ai_off|not_found/.test(m)) throw new GemmaError("forbidden");
            throw new GemmaError("provider_error");
          }
          const ctx = data as unknown as AssistContext;
          const out = await callBestFree([{ text: assistPrompt(ctx, question, lang) }], 300, 2000);
          let parsed: { in_scope?: unknown; answer?: unknown } | null;
          try { parsed = parseJsonObject(out) as { in_scope?: unknown; answer?: unknown }; } catch { parsed = null; }
          const answer = typeof parsed?.answer === "string" ? parsed.answer.trim() : "";
          const ok = parsed?.in_scope === true && assistSafe(answer, ctx);
          return Response.json({ ok: true, answered: ok, answer: ok ? answer : ASSIST_FALLBACK[lang] }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
