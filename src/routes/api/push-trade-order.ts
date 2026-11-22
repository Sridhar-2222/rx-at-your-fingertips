import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { notifyTradeOrder } from "@/lib/push-send.server";
// Chemist ⇄ distributor order → the other side's phone alert (no medicines). Checked in notifyTradeOrder.
export const Route = createFileRoute("/api/push-trade-order")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let userId: string;
        try { ({ userId } = await userClient(request)); } catch (e) { return gemmaFail(e); }
        let body: { order?: unknown; chemist?: unknown; distributor?: unknown };
        try { body = (await request.json()) as typeof body; } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
        const s = (v: unknown) => (typeof v === "string" ? v : undefined);
        return notifyTradeOrder(userId, { order: s(body.order), chemist: s(body.chemist), distributor: s(body.distributor) });
      },
    },
  },
});
