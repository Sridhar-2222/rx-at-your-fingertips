import { createFileRoute } from "@tanstack/react-router";
import { GemmaError } from "@/lib/gemma-core";
import { callGemma, gemmaFail, userClient } from "@/lib/gemma.server";
import { aiPrompt, aiSafe, validAiRequest } from "@/lib/companion";

// Patient Companion "More help". Input: a known topic id + option id + language ONLY (no person data).
// Free Gemma via the existing key and retry rules; output shown only if aiSafe passes. Nothing is stored.
export const Route = createFileRoute("/api/companion")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request);
          const text = await request.text();
          if (text.length > 500) throw new GemmaError("bad_input");
          let raw: unknown;
          try { raw = JSON.parse(text); } catch { throw new GemmaError("bad_input"); }
          const q = validAiRequest(raw);
          if (!q) throw new GemmaError("bad_input");
          const out = (await callGemma([{ text: aiPrompt(q) }], 400, 1500)).trim();
          if (!aiSafe(out)) throw new GemmaError("blocked");
          return Response.json({ ok: true, text: out }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
