import { createFileRoute } from "@tanstack/react-router";
import { explainPrompt, GemmaError, MAX_EXPLAIN_CHARS, unknownNumbers, validateExplainInput } from "@/lib/gemma-core";
import { callGemma, gemmaFail, userClient } from "@/lib/gemma.server";

// Optional narrative for a report. Input: aggregate numbers + generic ids only. Output: text, never written anywhere.
export const Route = createFileRoute("/api/gemma-explain")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request);
          const text = await request.text();
          if (text.length > 20_000) throw new GemmaError("bad_input");
          let raw: unknown;
          try { raw = JSON.parse(text); } catch { throw new GemmaError("bad_input"); }
          const input = validateExplainInput(raw);
          const out = await callGemma([{ text: explainPrompt(input) }], 1200, MAX_EXPLAIN_CHARS);
          // Fail closed: any number not taken from the report means the text is never shown.
          if (unknownNumbers(out, input).length > 0) throw new GemmaError("unchecked_numbers");
          return Response.json({ ok: true, text: out }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
