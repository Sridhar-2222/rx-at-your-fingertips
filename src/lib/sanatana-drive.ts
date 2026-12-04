// Owner's link to the sanatana-drive Edge Function (Google Drive for the Sanatana AI knowledge library).
// The browser never sees a Google token: it only asks the server for the status, a Google sign-in link, or a disconnect.
import { supabase } from "@/integrations/supabase/client";

export type DriveStatus = {
  connected: boolean;
  needs_reconnect: boolean;
  scope: string | null;
  folder_ready: boolean;
  connected_at: string | null;
  redirect_uri: string;
};

async function call<T>(op: "status" | "start" | "disconnect"): Promise<T> {
  const { data, error } = await supabase.functions.invoke(`sanatana-drive/${op}`, {
    method: "POST",
  });
  if (error) throw error;
  return data as T;
}
export const driveStatus = () => call<DriveStatus>("status");
export const driveDisconnect = () => call<{ connected: false }>("disconnect");

/** Only a real Google sign-in address is ever opened. */
export const isGoogleAuthUrl = (u: unknown): u is string =>
  typeof u === "string" && u.startsWith("https://accounts.google.com/o/oauth2/v2/auth?");

/**
 * Sends the owner to Google in the full browser (same tab). Google refuses sign-in inside an embedded app view, so a
 * future Android wrapper must open this address in a browser tab (Custom Tab), which a plain navigation allows.
 */
export async function driveConnect(
  go: (url: string) => void = (u) => window.location.assign(u),
): Promise<void> {
  const { url } = await call<{ url?: unknown }>("start");
  if (!isGoogleAuthUrl(url)) throw new Error("bad_link");
  go(url);
}
