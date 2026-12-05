import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, parseJsonObject } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { CONSULT_AI_MAX, consultAiPrompt, toProblemIds } from "@/lib/chemist-quadrants";

// Chemist business consultant, optional free AI step (5 Dec 2026): when the rules do not understand the chemist's own
// words and they TAP "Ask free AI", only those words (max 300 characters) go to Google's free model with the list of
// known problem ids. The answer is reduced to known ids (toProblemIds). Signed-in only; no shop data; nothing stored.
export const Route = createFileRoute("/api/consult-match")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request);
          const raw = await request.text();
          if (raw.length > 1200) throw new GemmaError("bad_input");
          let body: unknown;
          try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_input"); }
          const text = typeof (body as { text?: unknown })?.text === "string" ? (body as { text: string }).text.trim() : "";
          if (!text || text.length > CONSULT_AI_MAX) throw new GemmaError("bad_input");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await callBestFree([{ text: consultAiPrompt(text) }], 200, 1000);
          let parsed: unknown = null;
          try { parsed = parseJsonObject(out); } catch { parsed = null; }
          return Response.json({ ok: true, ids: toProblemIds(parsed) }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
