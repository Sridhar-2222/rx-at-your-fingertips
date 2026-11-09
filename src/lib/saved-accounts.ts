// Accounts on this phone (owner request 9 Nov 2026: "every step it asks me for login... the generic business app
// lets me work without any login"). Each account signed in on this phone is remembered here with its latest
// sign-in tokens, so the person can switch accounts with one tap instead of signing out and typing a password.
// Switching never signs the other account out (signOut would end its session on the server). "Sign out" removes
// the account from this phone. The tokens are the same ones Supabase already keeps in this phone's storage.
import type { Session } from "@supabase/supabase-js";

export const SAVED_ACCOUNTS_KEY = "rxf-accounts";
/** A phone shared by a family or a shop rarely needs more; the oldest unused falls off. */
export const MAX_SAVED_ACCOUNTS = 6;

export type SavedAccount = { id: string; email: string; name: string; access_token: string; refresh_token: string; at: number };

type Store = { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void };

function valid(a: unknown): a is SavedAccount {
  const x = a as SavedAccount;
  return !!x && typeof x.id === "string" && typeof x.refresh_token === "string" && !!x.refresh_token && typeof x.access_token === "string";
}

export function readAccounts(store: Store | null): SavedAccount[] {
  if (!store) return [];
  try {
    const list = JSON.parse(store.getItem(SAVED_ACCOUNTS_KEY) ?? "[]") as unknown;
    return Array.isArray(list) ? list.filter(valid) : [];
  } catch {
    return [];
  }
}

function write(store: Store | null, list: SavedAccount[]) {
  try { store?.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(list)); } catch { /* storage full or blocked: switching just needs a sign-in */ }
}

/** The account as remembered from a live session: newest first, one entry per account, at most MAX_SAVED_ACCOUNTS. */
export function withSession(list: SavedAccount[], s: Pick<Session, "access_token" | "refresh_token" | "user">, now = Date.now()): SavedAccount[] {
  const meta = (s.user.user_metadata ?? {}) as Record<string, unknown>;
  const name = String(meta["full_name"] ?? meta["name"] ?? "").trim();
  const entry: SavedAccount = { id: s.user.id, email: s.user.email ?? "", name, access_token: s.access_token, refresh_token: s.refresh_token, at: now };
  return [entry, ...list.filter((a) => a.id !== s.user.id)].slice(0, MAX_SAVED_ACCOUNTS);
}

export function withoutAccount(list: SavedAccount[], id: string): SavedAccount[] {
  return list.filter((a) => a.id !== id);
}

/** What to call an account in the menu: its name, else its email. */
export function accountLabel(a: Pick<SavedAccount, "name" | "email">): string {
  return a.name || a.email || "?";
}

const browserStore = (): Store | null => {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
};

export function savedAccounts(): SavedAccount[] { return readAccounts(browserStore()); }
export function rememberSession(s: Pick<Session, "access_token" | "refresh_token" | "user">) {
  const store = browserStore();
  write(store, withSession(readAccounts(store), s));
}
export function forgetAccount(id: string) {
  const store = browserStore();
  write(store, withoutAccount(readAccounts(store), id));
}

let started = false;
/**
 * Keeps the remembered tokens current: every sign-in and every token refresh (tokens rotate) updates the entry,
 * otherwise a later switch would carry an out-of-date token. Safe to call more than once.
 */
export async function startRememberingAccounts(): Promise<void> {
  if (started || typeof window === "undefined") return;
  started = true;
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  if (data.session) rememberSession(data.session);
  supabase.auth.onAuthStateChange((event, session) => {
    if (session && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION" || event === "USER_UPDATED")) rememberSession(session);
  });
}

/** The keys Supabase keeps this phone's current sign-in under ("sb-<project>-auth-token", plus its code verifier). */
export function isSignInKey(k: string): boolean {
  return /^sb-[a-z0-9]+-auth-token(-code-verifier)?$/.test(k);
}
/** Clears only this phone's current sign-in, leaving the session valid on the server (so it can be switched back to). */
export function clearCurrentSignInOnly() {
  try {
    const ls = window.localStorage;
    for (const k of Object.keys(ls)) if (isSignInKey(k)) ls.removeItem(k);
  } catch { /* storage blocked */ }
}

export type SwitchResult = "ok" | "signin";
/** Opens another remembered account on this phone. A token the server no longer accepts is forgotten: sign in once. */
export async function switchToAccount(id: string): Promise<SwitchResult> {
  const a = savedAccounts().find((x) => x.id === id);
  if (!a) return "signin";
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase.auth.setSession({ access_token: a.access_token, refresh_token: a.refresh_token });
  if (error || data.session?.user.id !== id) {
    forgetAccount(id);
    return "signin";
  }
  rememberSession(data.session);
  return "ok";
}

const p = (en: string, te: string) => ({ en, te });
export const accountsUi = {
  menu: p("Account", "ఖాతా"),
  signedInAs: p("Signed in as", "సైన్ ఇన్ అయిన ఖాతా"),
  switchTo: p("Switch to", "మారండి"),
  addAccount: p("Add another account", "మరో ఖాతా చేర్చండి"),
  signOut: p("Sign out of this phone", "ఈ ఫోన్ నుండి సైన్ అవుట్"),
  confirmSignOut: p("Sign out? You will need your email or password to come back.", "సైన్ అవుట్ చేయాలా? తిరిగి రావడానికి ఈమెయిల్ లేదా పాస్‌వర్డ్ కావాలి."),
  switchFailed: p("That account needs a sign-in once more.", "ఆ ఖాతాకు మళ్లీ ఒకసారి సైన్ ఇన్ కావాలి."),
};
