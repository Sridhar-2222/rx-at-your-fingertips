import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, parseJsonObject } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { sciencePrompt, scienceQuestionProblem, toScienceAnswer } from "@/lib/rxd-ai";

// ఔషధ విజ్ఞానం (Rx Desk AI, 5 Dec 2026): a pharmacology reference answer for pharmacy staff. Signed-in only; ONLY the
// question text (max 500 characters, no phone numbers or emails) goes to Google's free model (callBestFree: Gemini Flash →
// Flash-Lite → Gemma on the same free key, no paid fallback). Nothing is stored. The reply is cleaned by toScienceAnswer:
// sources can only be picked from a fixed list (no invented links) and it is always shown as "AI summary — not verified".
export const Route = createFileRoute("/api/drug-science")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request);
          const raw = await request.text();
          if (raw.length > 2000) throw new GemmaError("bad_input");
          let body: unknown;
          try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_input"); }
          const b = body as { question?: unknown; lang?: unknown };
          const question = typeof b.question === "string" ? b.question.trim() : "";
          const lang = b.lang === "te" ? "te" : "en";
          if (scienceQuestionProblem(question)) throw new GemmaError("bad_input");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await callBestFree([{ text: sciencePrompt(question, lang) }], 1200, 6000);
          let parsed: unknown = null;
          try { parsed = parseJsonObject(out); } catch { parsed = null; }
          return Response.json({ ok: true, answer: toScienceAnswer(parsed) }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
