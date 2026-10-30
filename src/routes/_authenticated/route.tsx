import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { pilotDeviceAccessEnabled } from "@/lib/auth-content";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user) return;
    // Pilot: no sign-in step. The phone gets its own private identity (Supabase anonymous user, same RLS) silently.
    if (pilotDeviceAccessEnabled(import.meta.env["VITE_PILOT_DEVICE_ACCESS"])) {
      const r = await supabase.auth.signInAnonymously();
      if (!r.error && r.data.user) return;
    }
    throw redirect({ to: "/auth", search: { next: location.pathname } });
  },
  component: () => <Outlet />,
});
