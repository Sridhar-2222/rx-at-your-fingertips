import { supabase } from "@/integrations/supabase/client";

/** The other side gets our own phone alert (no medicines); a failed alert never blocks the order. */
export async function tellTrade(body: Record<string, string>): Promise<void> {
  try {
    const { data } = await supabase.auth.getSession();
    await fetch("/api/push-trade-order", { method: "POST", keepalive: true, headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify(body) });
  } catch { /* they still see it in the app */ }
}
