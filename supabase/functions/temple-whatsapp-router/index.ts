// temple-whatsapp-router (v5, 1 Dec 2026; v4 added the read-only "health" op; v5 also accepts flow names starting with
// "bharose_" — the jobs / kids / classes / circles full-screen pages — besides "temple_").
// 1) GET ?t=<32–64 hex share token> → public details of one event for the optional browser player (read-only).
// 2) POST with header x-auto-notify = the Vault secret fingertip_bot_secret → a short allow-list of WhatsApp Flows
//    management calls on the ONE Bharose AI WhatsApp Business account (list / create / update JSON / publish /
//    get + preview link). Called only from SQL (net.http_post reads the secret from Vault), so no secret passes through
//    chat. The Meta token stays in the edge secret WHATSAPP_ACCESS_TOKEN and is never returned.
// WhatsApp messages are NOT handled here — they go to smooth-responder (the bot).
// Source copy: rx-at-your-fingertips supabase/functions/temple-whatsapp-router/index.ts (the Temple repo keeps v4).
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, OPTIONS", "access-control-allow-headers": "content-type" };
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });

const WABA = "1587466106402736"; // Bharose AI WhatsApp Business account (+91 78424 49808)
const PHONE_ID = "1306304762575933"; // its phone number id
const G = "https://graph.facebook.com/v21.0";
const NAME_OK = /^(temple|bharose)_[a-z0-9_]{2,40}$/;
const ID_OK = /^[0-9]{6,25}$/;

async function graph(path: string, init: RequestInit = {}) {
  const token = Deno.env.get("WHATSAPP_ACCESS_TOKEN") ?? "";
  if (!token) return { status: 500, body: { error: "no_token" } };
  const r = await fetch(`${G}${path}`, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}` } });
  let body: unknown = null;
  try { body = await r.json(); } catch { body = { error: "bad_json" }; }
  return { status: r.status, body };
}

async function admin(req: Request) {
  const key = req.headers.get("x-auto-notify") ?? "";
  if (key.length < 32) return json({ error: "forbidden" }, 403);
  const { data: ok } = await sb.rpc("auto_wa_key_ok", { p_key: key });
  if (ok !== true) return json({ error: "forbidden" }, 403);
  // deno-lint-ignore no-explicit-any
  let b: any;
  try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const op = String(b?.op ?? "");
  const id = String(b?.flow_id ?? "");
  if (op === "list") {
    return json(await graph(`/${WABA}/flows?fields=id,name,status,categories,validation_errors&limit=50`));
  }
  if (op === "health") {
    const [waba, phone] = await Promise.all([
      graph(`/${WABA}?fields=name,account_review_status,business_verification_status,ownership_type,health_status`),
      graph(`/${PHONE_ID}?fields=display_phone_number,verified_name,name_status,quality_rating,code_verification_status,platform_type,messaging_limit_tier,health_status`),
    ]);
    return json({ waba, phone });
  }
  if (op === "create") {
    const name = String(b?.name ?? "");
    if (!NAME_OK.test(name) || typeof b?.flow_json !== "object") return json({ error: "bad_request" }, 400);
    const form = new FormData();
    form.set("name", name);
    form.set("categories", JSON.stringify(["OTHER"]));
    form.set("flow_json", JSON.stringify(b.flow_json));
    return json(await graph(`/${WABA}/flows`, { method: "POST", body: form }));
  }
  if (!ID_OK.test(id)) return json({ error: "bad_request" }, 400);
  // The flow must belong to this account (Graph also enforces this through the token's account).
  const own = await graph(`/${WABA}/flows?fields=id&limit=100`);
  // deno-lint-ignore no-explicit-any
  const mine = Array.isArray((own.body as any)?.data) && (own.body as any).data.some((f: any) => f?.id === id);
  if (!mine) return json({ error: "not_this_account" }, 404);
  if (op === "update_json") {
    if (typeof b?.flow_json !== "object") return json({ error: "bad_request" }, 400);
    const form = new FormData();
    form.set("name", "flow.json");
    form.set("asset_type", "FLOW_JSON");
    form.set("file", new Blob([JSON.stringify(b.flow_json)], { type: "application/json" }), "flow.json");
    return json(await graph(`/${id}/assets`, { method: "POST", body: form }));
  }
  if (op === "publish") return json(await graph(`/${id}/publish`, { method: "POST" }));
  if (op === "get") return json(await graph(`/${id}?fields=id,name,status,validation_errors,json_version,preview.invalidate(false)`));
  return json({ error: "bad_request" }, 400);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "POST") {
    if (!req.headers.get("x-auto-notify")) return json({ error: "gone", note: "WhatsApp goes to smooth-responder" }, 410);
    try { return await admin(req); } catch (e) {
      console.error("admin_error", String((e as Error)?.message ?? e).slice(0, 120));
      return json({ error: "unavailable" }, 503);
    }
  }
  if (req.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  const t = new URL(req.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f]{32,64}$/.test(t)) return json({ error: "not_found" }, 404);
  try {
    const { data, error } = await sb.from("temple_events")
      .select("title, event_type, status, youtube_url, starts_at, expires_at, temple:temple_temples(name, town)")
      .eq("share_token", t).maybeSingle();
    if (error) { console.error("player_read", error.message); return json({ error: "unavailable" }, 503); }
    if (!data || data.status === "cancelled" || (data.expires_at && Date.parse(data.expires_at) <= Date.now())) return json({ error: "not_found" }, 404);
    const id = /[?&]v=([A-Za-z0-9_-]{11})$/.exec(data.youtube_url ?? "")?.[1] ?? null;
    // deno-lint-ignore no-explicit-any
    const tp: any = data.temple;
    return json({ title: data.title, type: data.event_type, status: data.status, starts_at: data.starts_at, youtube_id: id,
      temple: tp ? { name: tp.name, town: tp.town } : null });
  } catch (e) {
    console.error("player_error", String((e as Error)?.message ?? e).slice(0, 120));
    return json({ error: "unavailable" }, 503);
  }
});
