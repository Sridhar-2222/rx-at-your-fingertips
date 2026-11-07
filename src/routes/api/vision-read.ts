import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail } from "@/lib/gemma.server";
import { readableLabelImages } from "@/lib/cloud-read.server";
import { readWithVision, visionReady } from "@/lib/other-readers.server";

// Comparison test only: Google Cloud Vision OCR + the app's label rules reads SAVED product-label photos of drafts marked for the comparison.
// All checks are in readableLabelImages (caller auth, own product draft, RLS, shop's monthly paid share).
export const Route = createFileRoute("/api/vision-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const images = await readableLabelImages(request, (ai) => ai?.compare === true, visionReady());
          const fields = await readWithVision(images);
          return Response.json({ ok: true, kind: "product", fields }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
