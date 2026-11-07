// pilot-access: exchange a short pilot code (e.g. 101) for that pilot account's session. No email, no password.
// Deployed to Supabase as Edge Function "pilot-access" (verify_jwt off: the code itself is the check).
// On first use of a code it creates the pilot user, sets its account type and creates its TEST workspace.
// Wrong codes are logged per IP; more than 8 wrong tries in 15 minutes from one IP are refused.
// {device: true, role} instead of a code: makes a new TEST account just for this phone (owner: "no code, open the page
// directly"). Each phone gets its own account and workspace, so data stays separate. Limited per IP per hour.
// {shop: "33" | "mega"}: joins that pilot shop's shared account (codes 101/102), so every phone sees the same records.
import { createClient } from "jsr:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const MAX_WRONG = 8;
const WINDOW_MIN = 15;
const MAX_DEVICES_PER_HOUR = 20;
// Pilot shops: every phone that picks the same shop signs in to that shop's one shared pilot account,
// so all its phones see the same stock records (owner request, 31 Oct 2026).
const SHOPS: Record<string, string> = { "33": "101", mega: "102" };
const ROLES: Record<string, { label: string; te: string; kind: string | null }> = {
  chemist: { label: "Pilot Chemist", te: "కెమిస్ట్", kind: "chemist" },
  distributor: { label: "Pilot Distributor", te: "డిస్ట్రిబ్యూటర్", kind: "distributor" },
  patient: { label: "Pilot Patient", te: "రోగి", kind: null },
  hospital: { label: "Pilot Hospital", te: "ఆసుపత్రి", kind: "hospital" },
  doctor: { label: "Pilot Doctor", te: "డాక్టర్", kind: "clinic" },
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim().slice(0, 64);
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const wrong = await admin.from("pilot_code_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).gte("at", since);
  if ((wrong.count ?? 0) >= MAX_WRONG) return json(429, { error: "too_many_tries" });

  let code = "";
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) ?? {};
    code = String(body.code ?? "").replace(/\D/g, "").slice(0, 8);
  } catch {
    // fall through to bad_code
  }
  if (body.device === true) return deviceAccount(admin, ip, String(body.role ?? ""));
  if (typeof body.shop === "string") {
    code = SHOPS[body.shop] ?? "";
    if (!code) return json(400, { error: "bad_shop" });
  }
  const row = code.length >= 3
    ? (await admin.from("pilot_access_codes").select("*").eq("code", code).eq("active", true).maybeSingle()).data
    : null;
  if (!row) {
    await admin.from("pilot_code_attempts").insert({ ip });
    return json(401, { error: "bad_code" });
  }

  const email = `pilot-${row.code}@pilot.rxfingertip.app`;
  let userId: string | null = row.user_id;
  if (!userId) {
    const made = await admin.auth.admin.createUser({
      email, email_confirm: true, password: crypto.randomUUID() + crypto.randomUUID(),
      user_metadata: { full_name: row.label, pilot_code: true },
    });
    if (made.error || !made.data.user) {
      // Another phone may be setting up the same shop right now: tell the app to try again shortly.
      const again = await admin.from("pilot_access_codes").select("user_id").eq("code", row.code).maybeSingle();
      return json(again.data?.user_id ? 503 : 500, { error: again.data?.user_id ? "try_again" : "setup_failed" });
    }
    userId = made.data.user.id;
    await admin.from("profiles").update({ full_name: row.label, account_type: row.account_type }).eq("user_id", userId);
    await admin.from("pilot_access_codes").update({ user_id: userId }).eq("code", row.code);
  }

  // Server-side one-time link -> session (nothing is emailed).
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const hashed = link.data?.properties?.hashed_token;
  if (link.error || !hashed) return json(500, { error: "session_failed" });
  const pub = createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const v = await pub.auth.verifyOtp({ type: "magiclink", token_hash: hashed });
  if (v.error || !v.data.session) return json(500, { error: "session_failed" });
  const session = v.data.session;

  // Make sure the account has its workspace (first use, or an earlier setup that stopped half way).
  // It is created as the user, so the normal audited RPC and ownership rules apply.
  const member = await admin.from("business_members").select("business_id", { count: "exact", head: true }).eq("user_id", userId);
  if (!member.count) {
    if (row.workspace_kind && row.workspace_name) {
      const asUser = createClient(URL_, ANON, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${session.access_token}` } },
      });
      const ws = await asUser.rpc("create_my_workspace", { p_kind: row.workspace_kind, p_name: row.workspace_name });
      if (ws.error && !String(ws.error.message).includes("name_taken")) return json(500, { error: "workspace_failed" });
    }
  }
  await admin.from("pilot_access_codes").update({ last_used_at: new Date().toISOString() }).eq("code", row.code);

  return json(200, { access_token: session.access_token, refresh_token: session.refresh_token, label: row.label });
});

// deno-lint-ignore no-explicit-any
async function sessionFor(admin: any, email: string) {
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const hashed = link.data?.properties?.hashed_token;
  if (link.error || !hashed) return null;
  const pub = createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const v = await pub.auth.verifyOtp({ type: "magiclink", token_hash: hashed });
  return v.error ? null : v.data.session;
}

// deno-lint-ignore no-explicit-any
async function deviceAccount(admin: any, ip: string, role: string) {
  const r = ROLES[role];
  if (!r) return json(400, { error: "bad_role" });
  const tag = `dev:${ip}`.slice(0, 64);
  const since = new Date(Date.now() - 60 * 60_000).toISOString();
  const made = await admin.from("pilot_code_attempts").select("id", { count: "exact", head: true }).eq("ip", tag).gte("at", since);
  if ((made.count ?? 0) >= MAX_DEVICES_PER_HOUR) return json(429, { error: "too_many_tries" });
  await admin.from("pilot_code_attempts").insert({ ip: tag });

  const short = crypto.randomUUID().slice(0, 6).toUpperCase();
  const name = `${r.label} ${short}`;
  const email = `device-${crypto.randomUUID()}@pilot.rxfingertip.app`;
  const u = await admin.auth.admin.createUser({
    email, email_confirm: true, password: crypto.randomUUID() + crypto.randomUUID(),
    user_metadata: { full_name: name, pilot_device: true },
  });
  if (u.error || !u.data.user) return json(500, { error: "setup_failed" });
  await admin.from("profiles").update({ full_name: name, account_type: role }).eq("user_id", u.data.user.id);
  const session = await sessionFor(admin, email);
  if (!session) return json(500, { error: "session_failed" });
  if (r.kind) {
    const asUser = createClient(URL_, ANON, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${session.access_token}` } },
    });
    const ws = await asUser.rpc("create_my_workspace", { p_kind: r.kind, p_name: `${name} (TEST)` });
    if (ws.error) return json(500, { error: "workspace_failed" });
  }
  return json(200, { access_token: session.access_token, refresh_token: session.refresh_token, label: name });
}
