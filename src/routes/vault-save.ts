import { createFileRoute } from "@tanstack/react-router";
import { shareQueryFrom } from "@/lib/vault-save";

// Bharose AI Store's share target (manifest share_target POST /vault-save) is normally caught on the phone by the
// service worker (public/sw.js). When it is not running yet (first open after install, right after an update),
// the share reached the server and showed "404 page not found" (owner screenshot, 29 Nov 2026). Now the server
// sends the person on to /vault/save with the shared words; files cannot travel this way and are counted.
export const Route = createFileRoute("/vault-save")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let q = {};
        try {
          const form = await request.formData();
          const files = form.getAll("files").filter((v) => typeof v !== "string").length;
          q = shareQueryFrom({ title: form.get("title"), text: form.get("text"), url: form.get("url"), files });
        } catch {
          // Not a form: open the save page empty.
        }
        const qs = new URLSearchParams(Object.entries(q).map(([k, v]) => [k, String(v)])).toString();
        return new Response(null, { status: 303, headers: { location: `/vault/save${qs ? `?${qs}` : ""}`, "cache-control": "no-store" } });
      },
      GET: async () => new Response(null, { status: 303, headers: { location: "/vault", "cache-control": "no-store" } }),
    },
  },
});
