import { createFileRoute } from "@tanstack/react-router";
import { GemmaError } from "@/lib/gemma-core";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { chemistAiTurn } from "@/lib/chemist-ai/service";
import { WRITE_ACTIONS, type WriteAction } from "@/lib/chemist-ai/contract";
import { drugBankStore, regulationStore, shopData } from "@/lib/chemist-ai/deps.server";
import { groundedSearch, webSearchOn } from "@/lib/chemist-ai/web.server";

// Chemist AI internal service (issue #847). Signed-in only; no screen calls it yet (no UI change in #847).
// Body: { question: string (≤500), lang: "en"|"te", business: uuid|null, confirm?: { action } }.
// One question → one source (shop records, authorised patient services, Drug Bank, official rules or general web),
// each answer section labelled with its source and provenance. Shop data is read AS the caller (RLS) after a
// membership check; web search only sees a cleaned public query and is off until CHEMIST_AI_WEB_SEARCH=on.
// Read-only: proposed changes are returned for confirmation and are not executed. Nothing is stored; the log line
// records only the intent and statuses, never the question or any record.
export const Route = createFileRoute("/api/chemist-ai")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { supabase, userId } = await userClient(request);
          const raw = await request.text();
          if (raw.length > 4000) throw new GemmaError("bad_input");
          let body: { question?: unknown; lang?: unknown; business?: unknown; confirm?: { action?: unknown } };
          try { body = JSON.parse(raw); } catch { throw new GemmaError("bad_input"); }
          const question = typeof body.question === "string" ? body.question.trim().slice(0, 500) : "";
          if (!question) throw new GemmaError("bad_input");
          const action = body.confirm?.action;
          const confirm = typeof action === "string" && (WRITE_ACTIONS as readonly string[]).includes(action) ? { action: action as WriteAction } : null;
          const res = await chemistAiTurn(
            { question, lang: body.lang === "te" ? "te" : "en", business: typeof body.business === "string" ? body.business : null, confirm },
            {
              shop: shopData(supabase, userId),
              drugBank: drugBankStore(supabase),
              regulations: regulationStore(supabase),
              search: webSearchOn() ? groundedSearch : null,
              audit: (e) => console.info("[chemist-ai]", JSON.stringify(e)),
              now: new Date(),
            },
          );
          return Response.json(res, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
