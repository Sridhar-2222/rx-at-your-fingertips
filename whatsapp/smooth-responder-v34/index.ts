import { createClient } from "npm:@supabase/supabase-js@2";
import { handle, supabaseDeps } from "./handler.ts";

Deno.serve((req) => {
  const env = (k: string) => Deno.env.get(k);
  const db = createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  // deno-lint-ignore no-explicit-any
  const bg = (p: Promise<unknown>) => { const er = (globalThis as any).EdgeRuntime; if (er?.waitUntil) er.waitUntil(p); else p.catch(() => {}); };
  return handle(req, supabaseDeps(db, bg, env), env);
});
