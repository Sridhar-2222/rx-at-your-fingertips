// Decides what to do with this phone's saved sign-in before opening a private page.
// The key rule: a slow or dropped connection must NEVER look like "not signed in". Before this, a failed token
// refresh sent the phone to /auth, and in the pilot that silently made a brand-new empty patient account, so a
// returning patient was asked to set everything up again.
import { supabase } from "@/integrations/supabase/client";

export type AuthErr = { name?: string | undefined; status?: number | undefined; message?: string | undefined } | null | undefined;

/** allow: open the page. signin: there is no usable sign-in. offline: could not check — keep the saved sign-in. */
export type GateDecision = "allow" | "signin" | "offline";

/** Network trouble or a server hiccup, as opposed to the server saying "this sign-in is not valid". */
export function isTransientAuthError(e: AuthErr): boolean {
  if (!e) return false;
  if (e.name === "AuthRetryableFetchError") return true;
  const s = e.status;
  if (s === undefined || s === null || s === 0) return true;
  return s >= 500 || s === 408 || s === 429;
}

export function gateDecision(r: {
  hasSession: boolean;
  sessionError?: AuthErr;
  hasUser: boolean;
  userError?: AuthErr;
  online?: boolean | undefined;
}): GateDecision {
  if (!r.hasSession) return isTransientAuthError(r.sessionError) || r.online === false ? "offline" : "signin";
  if (r.hasUser) return "allow";
  // Saved sign-in exists but the check failed because of the network: keep it, pages show their own "try again".
  if (isTransientAuthError(r.userError) || r.online === false) return "allow";
  return "signin";
}

/**
 * Waits for the saved sign-in to load (and refresh if it expired), then confirms it with the server.
 * getSession() reads the phone's storage first, so a returning user is never sent away before it has loaded.
 */
export async function checkSavedSignIn(): Promise<GateDecision> {
  const online = typeof navigator === "undefined" ? undefined : navigator.onLine;
  try {
    const s = await supabase.auth.getSession();
    if (!s.data.session) return gateDecision({ hasSession: false, sessionError: s.error, hasUser: false, online });
    const u = await supabase.auth.getUser();
    return gateDecision({ hasSession: true, hasUser: !!u.data.user, userError: u.error, online });
  } catch (e) {
    return gateDecision({ hasSession: false, sessionError: { name: (e as Error)?.name }, hasUser: false, online: false });
  }
}

/** On the pilot start page: what to do for this phone. A new test account is made only when there is truly none. */
export function pilotStart(d: GateDecision, autoRole: string | null): "open-page" | "offline" | "make-account" | "ask-role" {
  if (d === "allow") return "open-page";
  if (d === "offline") return "offline";
  return autoRole && autoRole !== "chemist" ? "make-account" : "ask-role";
}
