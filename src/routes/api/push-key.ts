import { createFileRoute } from "@tanstack/react-router";
import { pushPublicKey } from "@/lib/push-send.server";
// The PUBLIC VAPID key the browser needs to subscribe (not a secret). 503 until the owner sets it up.
export const Route = createFileRoute("/api/push-key")({
  server: { handlers: { GET: () => { const k = pushPublicKey(); return k ? Response.json({ ok: true, key: k }, { headers: { "cache-control": "no-store" } }) : Response.json({ ok: false, error: "not_configured" }, { status: 503 }); } } },
});
