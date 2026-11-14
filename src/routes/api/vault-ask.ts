// Ask my Vault: signed-in person only; the body carries their consent, the question and up to 25 short snippets
// of their OWN saved items that the phone already matched. Free Gemma answers from those snippets only; sources
// are limited to the ids sent (toAnswer). Nothing is stored. Rules and tests: src/lib/vault/ask.ts.
import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, parseJsonObject } from "@/lib/gemma-core";
import { callGemma, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { askPrompt, toAnswer, validateAsk } from "@/lib/vault/ask";

const MAX_BODY = 16_000;

export const Route = createFileRoute("/api/vault-ask")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request); // throws unless signed in
          const len = Number(request.headers.get("content-length") ?? "0");
          if (len > MAX_BODY) throw new GemmaError("bad_input");
          const text = await request.text();
          if (text.length > MAX_BODY) throw new GemmaError("bad_input");
          let input: ReturnType<typeof validateAsk>;
          let lang: "en" | "te" = "en";
          try {
            const body = JSON.parse(text) as { lang?: unknown };
            input = validateAsk(body);
            if (body.lang === "te") lang = "te";
          } catch { throw new GemmaError("bad_input"); }
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await callGemma([{ text: askPrompt(input.question, input.items, lang) }], 1200);
          const answer = toAnswer(parseJsonObject(out), input.items);
          return Response.json({ ok: true, ...answer }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
