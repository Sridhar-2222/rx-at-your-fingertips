import { describe, expect, test } from "bun:test";
import { accountLabel, isSignInKey, MAX_SAVED_ACCOUNTS, readAccounts, SAVED_ACCOUNTS_KEY, withoutAccount, withSession } from "./saved-accounts";

const sess = (id: string, email: string, rt = "r-" + id, name?: string) =>
  ({ access_token: "a-" + id, refresh_token: rt, user: { id, email, user_metadata: name ? { full_name: name } : {} } }) as never;

describe("accounts on this phone", () => {
  test("a sign-in is remembered newest first, once per account, with its latest tokens", () => {
    let list = withSession([], sess("u1", "owner@x.in"), 1);
    list = withSession(list, sess("u2", "chemist@x.in"), 2);
    list = withSession(list, sess("u1", "owner@x.in", "r-u1-rotated"), 3);
    expect(list.map((a) => a.id)).toEqual(["u1", "u2"]);
    expect(list[0]!.refresh_token).toBe("r-u1-rotated");
  });
  test("keeps at most the newest few accounts", () => {
    let list: ReturnType<typeof withSession> = [];
    for (let i = 0; i < MAX_SAVED_ACCOUNTS + 3; i++) list = withSession(list, sess("u" + i, i + "@x.in"), i);
    expect(list).toHaveLength(MAX_SAVED_ACCOUNTS);
    expect(list[0]!.id).toBe("u" + (MAX_SAVED_ACCOUNTS + 2));
  });
  test("sign out forgets only that account", () => {
    const list = withSession(withSession([], sess("u1", "a@x.in")), sess("u2", "b@x.in"));
    expect(withoutAccount(list, "u2").map((a) => a.id)).toEqual(["u1"]);
  });
  test("reading tolerates broken or old storage", () => {
    const store = (v: string | null) => ({ getItem: () => v, setItem: () => {} });
    expect(readAccounts(null)).toEqual([]);
    expect(readAccounts(store("not json"))).toEqual([]);
    expect(readAccounts(store(JSON.stringify([{ id: "x" }, { id: "y", refresh_token: "r", access_token: "a", email: "", name: "", at: 1 }])))).toHaveLength(1);
    expect(SAVED_ACCOUNTS_KEY).toBe("rxf-accounts");
  });
  test("menu shows the name, else the email", () => {
    expect(accountLabel({ name: "Sridhar", email: "s@x.in" })).toBe("Sridhar");
    expect(accountLabel({ name: "", email: "s@x.in" })).toBe("s@x.in");
    expect(accountLabel(withSession([], sess("u1", "p@x.in", "r", "Preetham"))[0]!)).toBe("Preetham");
  });
  test("only Supabase's current sign-in keys are cleared, never the remembered accounts", () => {
    expect(isSignInKey("sb-fsftbvchnifshndssowe-auth-token")).toBe(true);
    expect(isSignInKey("sb-fsftbvchnifshndssowe-auth-token-code-verifier")).toBe(true);
    expect(isSignInKey("rxf-accounts")).toBe(false);
    expect(isSignInKey("rxf-password-set")).toBe(false);
  });
});
