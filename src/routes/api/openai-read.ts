import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail } from "@/lib/gemma.server";
import { readableLabelImages } from "@/lib/cloud-read.server";
import { readWithOpenAI, openaiReady } from "@/lib/other-readers.server";

// OpenAI (model named in OPENAI_READ_MODEL) reads SAVED product-label photos of drafts whose owner chose OpenAI, or the comparison test.
// All checks are in readableLabelImages (caller auth, own product draft, RLS, shop's monthly paid share).
export const Route = createFileRoute("/api/openai-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const images = await readableLabelImages(request, (ai) => ai?.reader === "openai" || ai?.compare === true, openaiReady());
          const fields = await readWithOpenAI(images);
          return Response.json({ ok: true, kind: "product", fields }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
