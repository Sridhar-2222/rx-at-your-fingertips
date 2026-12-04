// sanatana-drive: thin wiring around core.ts. Deployed with verify_jwt = false because Google's redirect to /callback
// carries no Supabase token; every other path checks the caller itself (platform owner, or the service role).
// Secrets (Supabase → Edge Functions → Secrets; never in the repository or a chat):
//   GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET — the "Sanatana AI Drive" Web OAuth client
// The key that encrypts the stored Google token is NOT typed by anyone: the database makes it once and keeps it in
// Supabase Vault (function public.sanatana_drive_token_key, service role only). SANATANA_DRIVE_TOKEN_KEY, if set as a
// secret, is used instead.
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by the platform.
import { handle, type Deps, type Row } from "./core.ts";

const need = (k: string) => {
  const v = Deno.env.get(k);
  if (!v) throw new Error(`missing_secret_${k}`);
  return v;
};
const same = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
};

let vaultKey: string | null = null;
async function tokenKey(url: string, service: string): Promise<string> {
  const fromEnv = Deno.env.get("SANATANA_DRIVE_TOKEN_KEY");
  if (fromEnv) return fromEnv;
  if (vaultKey) return vaultKey;
  const r = await fetch(`${url}/rest/v1/rpc/sanatana_drive_token_key`, {
    method: "POST",
    headers: { apikey: service, authorization: `Bearer ${service}`, "content-type": "application/json" },
    body: "{}",
  });
  const k = r.ok ? await r.json() : null;
  if (typeof k !== "string" || k.length < 40) throw new Error("missing_secret_token_key_from_vault");
  return (vaultKey = k);
}

async function deps(): Promise<Deps> {
  const url = need("SUPABASE_URL");
  const service = need("SUPABASE_SERVICE_ROLE_KEY");
  const anon = need("SUPABASE_ANON_KEY");
  const rest = `${url}/rest/v1/sanatana_drive_account`;
  const sh = { apikey: service, authorization: `Bearer ${service}`, "content-type": "application/json" };
  return {
    env: { clientId: need("GOOGLE_DRIVE_CLIENT_ID"), clientSecret: need("GOOGLE_DRIVE_CLIENT_SECRET"), tokenKey: await tokenKey(url, service), supabaseUrl: url },
    store: {
      async load() {
        const r = await fetch(`${rest}?id=eq.1&select=token_cipher,scope,folder_id,connected_by,connected_at,needs_reconnect`, { headers: sh });
        if (!r.ok) throw new Error("store_load_failed");
        return ((await r.json()) as Row[])[0] ?? null;
      },
      async save(row) {
        const r = await fetch(`${rest}?on_conflict=id`, { method: "POST", headers: { ...sh, prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ id: 1, ...row }) });
        if (!r.ok) throw new Error("store_save_failed");
      },
      async clear() {
        const r = await fetch(`${rest}?id=eq.1`, { method: "DELETE", headers: sh });
        if (!r.ok) throw new Error("store_clear_failed");
      },
    },
    async ownerId(authorization) {
      if (!authorization?.startsWith("Bearer ")) return null;
      const h = { apikey: anon, authorization, "content-type": "application/json" };
      const own = await fetch(`${url}/rest/v1/rpc/is_platform_owner`, { method: "POST", headers: h, body: "{}" });
      if (!own.ok || (await own.json()) !== true) return null;
      const me = await fetch(`${url}/auth/v1/user`, { headers: h });
      const id = me.ok ? ((await me.json()) as { id?: unknown }).id : null;
      return typeof id === "string" ? id : null;
    },
    isService: (authorization) => !!authorization && same(authorization, `Bearer ${service}`),
    fetch,
    now: () => Date.now(),
    log: (event, data) => console.log(JSON.stringify({ fn: "sanatana-drive", event, ...(data ?? {}) })),
  };
}

Deno.serve(async (req) => {
  try {
    return await handle(req, await deps());
  } catch (e) {
    // A missing secret: say which name, never a value.
    console.log(JSON.stringify({ fn: "sanatana-drive", event: "not_configured", name: e instanceof Error ? e.message.slice(0, 80) : "unknown" }));
    return new Response(JSON.stringify({ error: "not_configured" }), { status: 503, headers: { "content-type": "application/json" } });
  }
});
