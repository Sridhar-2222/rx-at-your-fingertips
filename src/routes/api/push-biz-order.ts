import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { notifyBizOrder } from "@/lib/push-send.server";
// Business app order or quote → the other side gets our own phone notification (Rule 00: no WhatsApp, no items).
// Signed-in customer or business member only; checked in notifyBizOrder.
export const Route = createFileRoute("/api/push-biz-order")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let userId: string;
        try { ({ userId } = await userClient(request)); } catch (e) { return gemmaFail(e); }
        let body: { order?: unknown };
        try { body = (await request.json()) as typeof body; } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
        return notifyBizOrder(userId, typeof body.order === "string" ? body.order : "");
      },
    },
  },
});
