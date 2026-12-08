// Mega Pharmacy: Create medicine inquiry (customer asks what the shop has)

import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/mega/inquiries")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { medicine_wanted, quantity, business_id } = (
            await request.json()
          ) as {
            medicine_wanted?: string;
            quantity?: number;
            business_id?: string;
          };

          if (!medicine_wanted || !quantity || !business_id) {
            return new Response(
              JSON.stringify({ ok: false, error: "Missing required fields" }),
              { status: 400, headers: { "content-type": "application/json" } }
            );
          }

          if (quantity <= 0) {
            return new Response(
              JSON.stringify({
                ok: false,
                error: "Quantity must be positive",
              }),
              { status: 400, headers: { "content-type": "application/json" } }
            );
          }

          const url = process.env["SUPABASE_URL"];
          const pk = process.env["SUPABASE_PUBLISHABLE_KEY"];
          const auth = request.headers.get("authorization") ?? "";
          const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

          if (
            !url ||
            !pk ||
            !token ||
            token.split(".").length !== 3
          ) {
            return new Response(
              JSON.stringify({ ok: false, error: "Unauthorized" }),
              { status: 401, headers: { "content-type": "application/json" } }
            );
          }

          const supabase = createClient<Database>(url, pk, {
            auth: {
              storage: undefined,
              persistSession: false,
              autoRefreshToken: false,
            },
            global: {
              headers: { Authorization: `Bearer ${token}` },
              fetch: (input, init) => {
                const h = new Headers(init?.headers);
                h.set("apikey", pk);
                return fetch(input, { ...init, headers: h });
              },
            },
          });

          const { data: authUser, error: authError } =
            await supabase.auth.getUser(token);

          if (authError || !authUser.user) {
            return new Response(
              JSON.stringify({ ok: false, error: "Unauthorized" }),
              { status: 401, headers: { "content-type": "application/json" } }
            );
          }

          const userId = authUser.user.id;

          // Insert inquiry into mega_pharmacy.inquiries
          const { data: inquiry, error: insertError } = await (
            supabase.from("mega_pharmacy.inquiries") as any
          ).insert({
            customer_id: userId,
            business_id,
            medicine_wanted,
            quantity,
            status: "new",
          });

          if (insertError) {
            console.error("[mega-inquiry] insert error:", insertError.message);
            return new Response(
              JSON.stringify({ ok: false, error: insertError.message }),
              { status: 400, headers: { "content-type": "application/json" } }
            );
          }

          return new Response(
            JSON.stringify({
              ok: true,
              inquiry: inquiry?.[0] || {},
              message: "Inquiry created. The pharmacy will respond soon.",
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          );
        } catch (error) {
          console.error("[mega-inquiry] error:", error);
          return new Response(
            JSON.stringify({ ok: false, error: "Failed to create inquiry" }),
            { status: 500, headers: { "content-type": "application/json" } }
          );
        }
      },
    },
  },
});
