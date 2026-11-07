import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail } from "@/lib/gemma.server";
import { claudeFields } from "@/lib/claude-read-core";
import { callClaudeRead, claudeKey } from "@/lib/claude.server";
import { readableLabelImages } from "@/lib/cloud-read.server";

// Optional fast reading of SAVED product-label photos with Claude Haiku 5.5: the person chose this reader, or the
// comparison test. All checks are in readableLabelImages (caller auth, own product draft, RLS, shop share).
export const Route = createFileRoute("/api/claude-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const images = await readableLabelImages(request, (ai) => ai?.reader === "claude" || ai?.compare === true, !!claudeKey());
          const fields = claudeFields(await callClaudeRead(images));
          return Response.json({ ok: true, kind: "product", fields }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
