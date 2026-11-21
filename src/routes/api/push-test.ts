import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { sendTestReminder } from "@/lib/push-send.server";
// "Send a test reminder now": signed-in people only, and only to their own phones.
export const Route = createFileRoute("/api/push-test")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let userId: string;
        try { ({ userId } = await userClient(request)); } catch (e) { return gemmaFail(e); }
        const lang = new URL(request.url).searchParams.get("lang") === "en" ? "en" : "te";
        return sendTestReminder(userId, lang);
      },
    },
  },
});
