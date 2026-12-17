import { createFileRoute } from "@tanstack/react-router";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { notifyPreorderShop } from "@/lib/push-send.server";
// One loop (issue #682): a customer asked their chemist "Is it available?" → the shop's phones get our own alert
// (no WhatsApp, no medicine names). Only the customer who asked; checked in notifyPreorderShop.
export const Route = createFileRoute("/api/push-preorder-new")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let userId: string;
        try { ({ userId } = await userClient(request)); } catch (e) { return gemmaFail(e); }
        let body: { preorder?: unknown };
        try { body = (await request.json()) as typeof body; } catch { return Response.json({ error: "bad_request" }, { status: 400 }); }
        return notifyPreorderShop(userId, typeof body.preorder === "string" ? body.preorder : "");
      },
    },
  },
});
