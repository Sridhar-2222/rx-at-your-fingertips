import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, parseJsonObject } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { toVoiceIntent, VOICE_AI_MAX, voiceAiPrompt } from "@/lib/voice-ai";

// Voice AI: words -> one known read-only question or one known page to open (see lib/voice-ai.ts). Signed-in only; only the person's own
// question text is sent to Google's free model; no shop data. Nothing is stored. The answer is fetched on the
// phone through the existing RLS-checked voice_* RPCs.
export const Route = createFileRoute("/api/voice-understand")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request);
          const raw = await request.text();
          if (raw.length > 1000) throw new GemmaError("bad_input");
          let body: unknown;
          try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_input"); }
          const text = typeof (body as { text?: unknown })?.text === "string" ? (body as { text: string }).text.trim() : "";
          if (!text || text.length > VOICE_AI_MAX) throw new GemmaError("bad_input");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await callBestFree([{ text: voiceAiPrompt(text) }], 200, 1000);
          let parsed: unknown = null;
          try { parsed = parseJsonObject(out); } catch { parsed = null; }
          return Response.json({ ok: true, intent: toVoiceIntent(parsed) }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
