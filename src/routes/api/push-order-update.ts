import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { notifyPreorderPatient } from "@/lib/push-send.server";
// A shop answered a patient's request → the patient's phone gets our own notification (no WhatsApp, no medicine
// names). Signed-in shop members only; checked in notifyPreorderPatient.
export const Route = createFileRoute("/api/push-order-update")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let userId: string;
        try { ({ userId } = await userClient(request)); } catch (e) { return gemmaFail(e); }
        let body: { preorder?: unknown };
        try { body = (await request.json()) as typeof body; } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
        return notifyPreorderPatient(userId, typeof body.preorder === "string" ? body.preorder : "");
      },
    },
  },
});
