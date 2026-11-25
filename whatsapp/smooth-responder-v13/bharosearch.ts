// BharoSearch bot (owner, 25 Nov 2026: separate Supabase project for WhatsApp shops only).
// Same v13 code as smooth-responder, deployed as Edge Function "bharosearch-bot" in the BharoSearch project with this
// file as the entrypoint: only the shop chat runs (no Rx Vault account actions, no Seva), anything else gets the
// BharoSearch welcome, and shop replies carry no web-page links (BS_PAGE_BASE defaults to "none").
// Database: bharosearch/supabase/migrations/0001_init.sql. Live replies still need WA_LIVE_SEND + WA_TEST_RECIPIENTS.
import { createClient } from "npm:@supabase/supabase-js@2";
import { handle, supabaseDeps } from "./handler.ts";
import { shopsWelcome } from "./shops.ts";

Deno.serve((req) => {
  const env = (k: string) => (k === "BS_PAGE_BASE" ? (Deno.env.get(k) ?? "none") : Deno.env.get(k));
  const db = createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  // deno-lint-ignore no-explicit-any
  const bg = (p: Promise<unknown>) => { const er = (globalThis as any).EdgeRuntime; if (er?.waitUntil) er.waitUntil(p); else p.catch(() => {}); };
  const deps = supabaseDeps(db, bg, env);
  delete deps.ops;
  delete deps.seva;
  deps.fallback = () => shopsWelcome();
  return handle(req, deps, env);
});
