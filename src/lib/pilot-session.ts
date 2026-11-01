// Pilot phones in a shared pilot shop (Shop 33 / Mega) can lose their sign-in mid-work, for example when the shop's
// account was signed out on another phone. Instead of failing a save with "not allowed", the photo pages sign the phone
// back in to the same shop and retry once. The shop's account is shared, so drafts and records continue as before.
// Only the two shared pilot shops can be restored silently: a phone's own test account cannot, because pilot-access
// would make a new, empty account. Those phones get a clear "Open my shop again" button instead.
import { supabase } from "@/integrations/supabase/client";

export type PilotShop = "33" | "mega";
const KEY = "rxf-pilot-shop";

/** Shared pilot shop accounts, as created by supabase/functions/pilot-access (codes 101 and 102). */
const SHOP_BY_EMAIL: Record<string, PilotShop> = {
  "pilot-101@pilot.rxfingertip.app": "33",
  "pilot-102@pilot.rxfingertip.app": "mega",
};

export const isPilotShop = (v: unknown): v is PilotShop => v === "33" || v === "mega";

/** Which shared pilot shop a signed-in account belongs to, if any. */
export function pilotShopForEmail(email: string | null | undefined): PilotShop | null {
  return SHOP_BY_EMAIL[(email ?? "").trim().toLowerCase()] ?? null;
}

/** A phone-only test account made by pilot-access {device: true}. It has no password, so signing out ends it. */
export function isDeviceAccount(email: string | null | undefined): boolean {
  return /^device-[0-9a-f-]{36}@pilot\.rxfingertip\.app$/.test((email ?? "").trim().toLowerCase());
}

// "Skip for now" on the Welcome page: remembered on this phone, per account, so it is not asked on every visit.
// Nothing is written to the database; the account simply stays without a chosen type until the person picks one.
export const welcomeSkipKey = (userId: string) => `rxf-welcome-skip:${userId}`;
export function skipWelcome(userId: string): void {
  try { window.localStorage.setItem(welcomeSkipKey(userId), "1"); } catch { /* storage blocked: asked again next time */ }
}
export function welcomeSkipped(userId: string | null | undefined): boolean {
  if (!userId) return false;
  try { return window.localStorage.getItem(welcomeSkipKey(userId)) === "1"; } catch { return false; }
}
/** The Welcome page is shown only when nothing is known about the account and the person has not skipped it. */
export function needsWelcome(r: { accountType: string | null | undefined; memberships: number; skipped: boolean }): boolean {
  return !r.accountType && r.memberships === 0 && !r.skipped;
}

export function rememberPilotShop(shop: PilotShop | null): void {
  try {
    if (shop) window.localStorage.setItem(KEY, shop);
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the phone just gets the "Open my shop again" button */
  }
}

export function rememberedPilotShop(): PilotShop | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return isPilotShop(v) ? v : null;
  } catch {
    return null;
  }
}

/** live: signed in. gone: no working sign-in. offline: could not check (no network), so treat errors as normal. */
export type SessionState = "live" | "gone" | "offline";

export class SessionLostError extends Error {
  constructor() {
    super("session_lost");
    this.name = "SessionLostError";
  }
}

/**
 * Runs `run`. If it fails and the sign-in is gone, reconnects once and runs it again.
 * Any other failure (offline, a real server error) is passed through unchanged.
 */
export async function retryAfterReconnect<T>(
  run: () => Promise<T>,
  deps: { sessionState: () => Promise<SessionState>; reconnect: () => Promise<boolean> },
): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if ((await deps.sessionState()) !== "gone") throw error;
    if (!(await deps.reconnect())) throw new SessionLostError();
    return await run();
  }
}

export async function sessionState(): Promise<SessionState> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  try {
    const { data, error } = await supabase.auth.getUser();
    if (data.user && !error) return "live";
    const status = (error as { status?: number } | null)?.status;
    if (error && (error.name === "AuthRetryableFetchError" || !status)) return "offline";
    return "gone";
  } catch {
    return "offline";
  }
}

/** Sign this phone back in to its remembered shared pilot shop. False when that is not possible. */
export async function reconnectPilotShop(): Promise<boolean> {
  const shop = rememberedPilotShop();
  if (!shop) return false;
  try {
    const { data, error } = await supabase.functions.invoke("pilot-access", { body: { shop } });
    if (error || !data?.access_token || !data?.refresh_token) return false;
    const s = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });
    return !s.error;
  } catch {
    return false;
  }
}

/** For saves on the photo pages: if the phone was signed out, reconnect it to its pilot shop and try once more. */
export function withReconnect<T>(run: () => Promise<T>): Promise<T> {
  return retryAfterReconnect(run, { sessionState, reconnect: reconnectPilotShop });
}
