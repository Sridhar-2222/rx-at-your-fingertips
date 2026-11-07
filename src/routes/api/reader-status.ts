import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { claudeKey } from "@/lib/claude.server";
import { openaiReady, visionReady } from "@/lib/other-readers.server";

// Which label readers are set up on the server: yes/no only, never a key or any part of one.
// Batch photos uses it to pre-select the first working reader (OpenAI, then Claude, then free Gemma).
export const Route = createFileRoute("/api/reader-status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          await userClient(request); // signed-in people only
          return Response.json(
            { ok: true, readers: { openai: openaiReady(), claude: !!claudeKey(), gemma: !!gemmaKey(), gvision: visionReady() } },
            { headers: { "cache-control": "no-store" } },
          );
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
