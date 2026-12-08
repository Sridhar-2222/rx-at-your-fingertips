// Mega Pharmacy: Email OTP signup (customers + owners)
// Same pattern as Rx Fingertip, separate schema

import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/mega/signup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { email, role } = (await request.json()) as {
            email?: string;
            role?: "customer" | "owner";
          };

          if (!email || !role || !["customer", "owner"].includes(role)) {
            return new Response(
              JSON.stringify({ ok: false, error: "Invalid email or role" }),
              { status: 400, headers: { "content-type": "application/json" } }
            );
          }

          const url = process.env["SUPABASE_URL"];
          const pk = process.env["SUPABASE_PUBLISHABLE_KEY"];

          if (!url || !pk) {
            return new Response(
              JSON.stringify({ ok: false, error: "Missing Supabase config" }),
              { status: 500, headers: { "content-type": "application/json" } }
            );
          }

          const supabase = createClient<Database>(url, pk);

          // Sign in with OTP (same as Rx Fingertip)
          const { error: signInError } = await supabase.auth.signInWithOtp({
            email,
            shouldCreateUser: true,
          });

          if (signInError) {
            console.error("[mega-signup] sign-in error:", signInError.message);
            return new Response(
              JSON.stringify({ ok: false, error: signInError.message }),
              { status: 400, headers: { "content-type": "application/json" } }
            );
          }

          // Create user record in mega_pharmacy.users (non-blocking; we'll insert after they verify OTP)
          // For now, return success; the user will be created after OTP verification

          return new Response(
            JSON.stringify({
              ok: true,
              message: `OTP sent to ${email}`,
            }),
            { status: 200, headers: { "content-type": "application/json" } }
          );
        } catch (error) {
          console.error("[mega-signup] error:", error);
          return new Response(
            JSON.stringify({ ok: false, error: "Signup failed" }),
            { status: 500, headers: { "content-type": "application/json" } }
          );
        }
      },
    },
  },
});
