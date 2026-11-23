// smooth-responder v11 — v10 plus Fingertip Seva in chat (seva.ts): SEVA / JOIN / 8 → find, join, list, free today.
// A Seva member's key is HMAC(SEVA_WA_SECRET, "seva-wa:" + number); without that secret, finding works and joining waits.
// smooth-responder v7 — v6 plus forward-to-save (links and notes → Rx Vault → Saved via wa_save_items).
// v6 — v5 plus account actions for LINKED numbers (ops.ts) through the service-role wa_* functions.
// Still fail-closed, idempotent, queued, and live replies OFF by default (WA_LIVE_SEND + WA_TEST_RECIPIENTS).
import { nextStatus, parsePayload, processPayload, verifyChallenge, verifySignature, type BotStore, type Lang, type Sender } from "./bot.ts";
import { handleOps, VAULT_MIME, type Ops, type Pending } from "./ops.ts";
import { handleSeva, phoneOf, type SevaKind, type SevaOps, type SevaState } from "./seva.ts";

export type Env = (k: string) => string | undefined;
export type QueueRow = { id: number; payload: unknown; attempts: number };
export type Deps = {
  enqueue(eventKey: string, payload: unknown): Promise<{ id: number } | "duplicate">;
  claim(id: number): Promise<QueueRow | null>;
  pending(limit: number): Promise<number[]>;
  finish(id: number): Promise<void>;
  fail(id: number, attempts: number, err: string): Promise<void>;
  archive(payload: unknown): Promise<void>; // whatsapp_inbox / whatsapp_status rows
  store: BotStore;
  /** v6: account actions (optional so v5-style deps without it still work: menus only). */
  ops?: Ops;
  /** v11: Fingertip Seva in chat (optional so older deps still work). */
  seva?: SevaOps;
  background(p: Promise<unknown>): void;
  log(event: string, data?: Record<string, unknown>): void;
};

export const MAX_BODY = 1_000_000;
export const MAX_ATTEMPTS = 8;
export const DEFAULT_APP_URL = "https://project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app";

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const mask = (n: string) => (n.length > 4 ? "…" + n.slice(-4) : "…");

// Live sending needs ALL of: WA_LIVE_SEND=true, an access token, and the recipient in WA_TEST_RECIPIENTS.
export function makeSender(env: Env, log: Deps["log"]): Sender {
  return async (body, phoneNumberId) => {
    const to = String((body as { to?: string }).to ?? "");
    const allow = (env("WA_TEST_RECIPIENTS") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const token = env("WHATSAPP_ACCESS_TOKEN");
    if (env("WA_LIVE_SEND") !== "true" || !allow.includes(to)) { log("reply_dry_run", { to: mask(to) }); return { id: null, status: "dry_run", error: null }; }
    if (!token || !phoneNumberId) return { id: null, status: "failed", error: "not_configured" };
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const txt = await res.text();
    if (!res.ok) { log("reply_failed", { status: res.status }); return { id: null, status: "failed", error: `${res.status} ${txt.slice(0, 200)}` }; }
    const id = (JSON.parse(txt) as { messages?: { id: string }[] }).messages?.[0]?.id ?? null;
    log("reply_accepted", { to: mask(to) });
    return { id, status: "accepted", error: null };
  };
}

export async function processRow(id: number, deps: Deps, env: Env) {
  const row = await deps.claim(id);
  if (!row) return;
  try {
    await deps.archive(row.payload);
    const appUrl = env("APP_PUBLIC_URL") || DEFAULT_APP_URL;
    const ops = deps.ops;
    const seva = deps.seva;
    const hook = ops || seva ? async (m: Parameters<typeof handleOps>[0], lang: Lang) => {
      const s = seva ? await handleSeva(m, lang, appUrl, seva) : undefined;
      if (s !== undefined) return s;
      return ops ? handleOps(m, lang, appUrl, ops) : undefined;
    } : undefined;
    const r = await processPayload(row.payload, deps.store, makeSender(env, deps.log), appUrl, hook);
    await deps.finish(id);
    deps.log("processed", { id, ...r });
  } catch (e) {
    await deps.fail(id, row.attempts + 1, String((e as Error).message).slice(0, 300));
    deps.log("process_error", { id, attempt: row.attempts + 1 });
  }
}

export async function drain(deps: Deps, env: Env, first?: number) {
  if (first !== undefined) await processRow(first, deps, env);
  for (const id of await deps.pending(5)) if (id !== first) await processRow(id, deps, env);
}

export async function handle(req: Request, deps: Deps, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const c = verifyChallenge(url.searchParams, env("WHATSAPP_VERIFY_TOKEN"));
    deps.log(c ? "challenge_ok" : "challenge_rejected", { token_configured: !!env("WHATSAPP_VERIFY_TOKEN") });
    return c ? new Response(c, { status: 200, headers: { "content-type": "text/plain" } }) : new Response("forbidden", { status: 403 });
  }
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  const secret = env("WHATSAPP_APP_SECRET");
  if (!secret) { deps.log("rejected_no_app_secret"); return new Response("not configured", { status: 503 }); }
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BODY) return new Response("too large", { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > MAX_BODY) return new Response("too large", { status: 413 });
  // Verify the signature on the exact bytes received, before decoding anything.
  if (!(await verifySignature(bytes, req.headers.get("x-hub-signature-256"), secret))) { deps.log("rejected_bad_signature"); return new Response("bad signature", { status: 401 }); }
  let raw: string;
  try { raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { deps.log("rejected_bad_utf8"); return new Response("bad body", { status: 400 }); }
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { deps.log("rejected_bad_json"); return new Response("bad json", { status: 400 }); }
  let q: { id: number } | "duplicate";
  try { q = await deps.enqueue(await sha256Hex(raw), payload); } catch (e) {
    deps.log("enqueue_failed", { err: String((e as Error).message).slice(0, 120) });
    return new Response("retry", { status: 500 });
  }
  if (q === "duplicate") { deps.log("duplicate_delivery"); deps.background(drain(deps, env)); return new Response("ok"); }
  deps.log("queued", { id: q.id });
  deps.background(drain(deps, env, q.id));
  return new Response("ok");
}

// ---- Supabase wiring (only used when deployed) ----
// deno-lint-ignore no-explicit-any
export function supabaseDeps(db: any, background: (p: Promise<unknown>) => void, env?: Env): Deps {
  const must = <T extends { error: unknown }>(r: T) => { if (r.error) throw new Error(String((r.error as { message?: string }).message ?? r.error)); return r; };
  const log: Deps["log"] = (event, data = {}) => console.log(JSON.stringify({ fn: "smooth-responder", event, ...data }));
  const store: BotStore = {
    async claimEvent(id, from, kind) {
      const ins = await db.from("wa_events").insert({ wa_message_id: id, from_number: from, kind });
      if (!ins.error) return true;
      if (ins.error.code !== "23505") throw new Error(ins.error.message);
      const ex = must(await db.from("wa_events").select("processed_at, processing_error").eq("wa_message_id", id).single());
      return !ex.data.processed_at || !!ex.data.processing_error;
    },
    async finishEvent(id, intent, error) { must(await db.from("wa_events").update({ intent, processed_at: new Date().toISOString(), processing_error: error }).eq("wa_message_id", id)); },
    async getContact(n) { const r = must(await db.from("wa_contacts").select("opted_in, lang").eq("wa_number", n).maybeSingle()); return r.data ? { opted_in: r.data.opted_in, lang: (r.data.lang === "en" ? "en" : "te") as Lang } : null; },
    async upsertContact(n, c) {
      const now = new Date().toISOString();
      must(await db.from("wa_contacts").upsert({ wa_number: n, ...c, ...(c.opted_in === false ? { opted_out_at: now } : {}), last_inbound_at: now, updated_at: now }));
    },
    async recordOutbound(o) { must(await db.from("wa_outbound").upsert({ to_number: o.to, kind: o.kind, reply_to: o.reply_to, wa_message_id: o.wa_message_id, status: o.status, error: o.error, status_at: new Date().toISOString() }, { onConflict: "reply_to" })); },
    async applyStatus(s) {
      const r = must(await db.from("wa_outbound").select("status").eq("wa_message_id", s.id).maybeSingle());
      if (!r.data) return;
      const st = nextStatus(r.data.status, s.status);
      if (st !== r.data.status || s.error) must(await db.from("wa_outbound").update({ status: st, status_at: s.at ?? new Date().toISOString(), error: s.error }).eq("wa_message_id", s.id));
    },
  };
  const ops: Ops = {
    async whoami(n) {
      const r = must(await db.rpc("wa_whoami", { p_number: n }));
      const row = (r.data ?? [])[0];
      return { linked: !!row?.linked, first_name: row?.first_name ?? "" };
    },
    async claimLink(n, code) { return must(await db.rpc("wa_claim_link", { p_number: n, p_code: code })).data; },
    async shopByCode(code) { return (must(await db.rpc("preview_join_code", { p_code: code })).data ?? [])[0]?.shop_name ?? null; },
    async unlink(n) { return !!must(await db.rpc("wa_unlink_number", { p_number: n })).data; },
    async myShops(n) { return must(await db.rpc("wa_my_shops", { p_number: n })).data ?? []; },
    async submitPreorder(n, biz, request, items) { must(await db.rpc("wa_submit_preorder", { p_number: n, p_business: biz, p_request: request, p_items: items })); },
    async getPending(n) {
      const r = must(await db.from("wa_pending").select("action, payload, expires_at").eq("wa_number", n).maybeSingle());
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return null;
      return { action: r.data.action, ...r.data.payload } as Pending;
    },
    async setPending(n, p) {
      const { action, ...payload } = p;
      must(await db.from("wa_pending").upsert({ wa_number: n, action, payload, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clearPending(n) { must(await db.from("wa_pending").delete().eq("wa_number", n)); },
    async saveMedia(n, mediaId, mime, kind) {
      // Download from Meta with the business token, store in the person's OWN vault folder, then record it
      // through wa_add_record (same table rules as the app). Never sent to any AI.
      const token = env?.("WHATSAPP_ACCESS_TOKEN");
      if (!token) return "not_configured";
      if (!VAULT_MIME.includes(mime)) return "bad_type";
      const who = must(await db.rpc("wa_whoami", { p_number: n })).data?.[0];
      if (!who?.linked || !who.user_id) throw new Error("not_linked");
      const meta = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!meta.ok) throw new Error(`media_meta_${meta.status}`);
      const info = await meta.json() as { url?: string; mime_type?: string; file_size?: number };
      if (!info.url || !/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//i.test(info.url)) throw new Error("media_url");
      if ((info.file_size ?? 0) > 10 * 1024 * 1024) return "too_big";
      const realMime = String(info.mime_type ?? mime).toLowerCase().split(";")[0]!.trim();
      if (!VAULT_MIME.includes(realMime)) return "bad_type";
      const file = await fetch(info.url, { headers: { Authorization: `Bearer ${token}` } });
      if (!file.ok) throw new Error(`media_get_${file.status}`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > 10 * 1024 * 1024) return "too_big";
      const record = crypto.randomUUID();
      const ext = realMime === "application/pdf" ? "pdf" : realMime.split("/")[1]!.replace("jpeg", "jpg");
      const path = `${who.user_id}/wa-${record}.${ext}`;
      must(await db.storage.from("patient-vault").upload(path, bytes, { contentType: realMime, upsert: false }));
      const label = kind === "prescription" ? "Prescription" : kind === "report" ? "Report" : "Document";
      const title = `${label} from WhatsApp ${new Date().toISOString().slice(0, 10)}`;
      try {
        must(await db.rpc("wa_add_record", { p_number: n, p_record: record, p_kind: kind, p_title: title, p_path: path }));
      } catch (e) {
        await db.storage.from("patient-vault").remove([path]);
        throw e;
      }
      log("vault_saved", { kind });
      return "saved";
    },
    newRequestId() { return crypto.randomUUID(); },
    async saveItems(n, items) {
      const r = must(await db.rpc("wa_save_items", { p_number: n, p_items: items }));
      const d = (r.data ?? {}) as { ids?: string[]; duplicates?: number };
      log("saved_items", { saved: d.ids?.length ?? 0, duplicates: d.duplicates ?? 0 });
      return { ids: d.ids ?? [], duplicates: d.duplicates ?? 0 };
    },
    async setItemCategory(n, ids, category) {
      return Number(must(await db.rpc("wa_set_saved_category", { p_number: n, p_ids: ids, p_category: category })).data ?? 0);
    },
  };
  // v11: Seva. The key never leaves the server; the database stores only its SHA-256 (ka_device), like the app's phone key.
  const sevaSecret = env?.("SEVA_WA_SECRET") ?? "";
  const ready = sevaSecret.length >= 32;
  const keyOf = async (n: string) => {
    if (!ready) throw new Error("seva_not_ready");
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(sevaSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`seva-wa:${n}`));
    return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  const seva: SevaOps = {
    ready,
    async state(n) {
      const r = must(await db.from("wa_pending").select("action, payload, expires_at").eq("wa_number", n).maybeSingle());
      if (!r.data || new Date(r.data.expires_at).getTime() < Date.now()) return { seva: null, other: false };
      return r.data.action === "seva" ? { seva: r.data.payload as SevaState, other: false } : { seva: null, other: true };
    },
    async setState(n, st) {
      must(await db.from("wa_pending").upsert({ wa_number: n, action: "seva", payload: st, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }));
    },
    async clearState(n) { must(await db.from("wa_pending").delete().eq("wa_number", n).eq("action", "seva")); },
    async catalog() { return (must(await db.rpc("seva_catalog")).data ?? []) as SevaKind[]; },
    async me(n) {
      if (!ready) return null;
      const row = (must(await db.rpc("seva_wa_me", { p_key: await keyOf(n) })).data ?? [])[0];
      return row ? { code: row.code, name: row.name, area: row.area ?? null, free_today: !!row.free_today } : null;
    },
    async myListings(n) { return must(await db.rpc("seva_my_listings", { p_key: await keyOf(n) })).data ?? []; },
    async join(n, name, area) {
      const r = must(await db.rpc("seva_wa_join", { p_key: await keyOf(n), p_name: name, p_phone: phoneOf(n), p_area: area }));
      log("seva_joined");
      return String(r.data);
    },
    async list(n, kind, item, side, on) { must(await db.rpc("seva_listing_set", { p_key: await keyOf(n), p_kind: kind, p_item: item, p_side: side, p_on: on })); },
    async addItem(n, kind, label, side) { return String(must(await db.rpc("seva_add_item", { p_key: await keyOf(n), p_kind: kind, p_label: label, p_side: side })).data); },
    async people(kind, item, side) { return must(await db.rpc("seva_wa_people", { p_kind: kind, p_item: item, p_side: side, p_limit: 5 })).data ?? []; },
    async freeToday(n, on) { must(await db.rpc("seva_free_today", { p_key: await keyOf(n), p_on: on })); },
  };
  return {
    store, ops, seva, background, log,
    async enqueue(event_key, payload) {
      const r = await db.from("whatsapp_webhook_queue").insert({ event_key, payload }).select("id").single();
      if (r.error?.code === "23505") return "duplicate";
      must(r); return { id: r.data.id };
    },
    async claim(id) {
      const r = must(await db.from("whatsapp_webhook_queue").update({ status: "processing" }).eq("id", id).eq("status", "pending").lte("available_at", new Date().toISOString()).select("id, payload, attempts").maybeSingle());
      return r.data ?? null;
    },
    async pending(limit) {
      const r = must(await db.from("whatsapp_webhook_queue").select("id").eq("status", "pending").lte("available_at", new Date().toISOString()).order("attempts").order("created_at").limit(limit));
      return (r.data ?? []).map((x: { id: number }) => x.id);
    },
    async finish(id) { must(await db.from("whatsapp_webhook_queue").update({ status: "completed", processed_at: new Date().toISOString(), last_error: null }).eq("id", id)); },
    async fail(id, attempts, err) {
      const wait = Math.min(3600, 30 * 2 ** attempts);
      must(await db.from("whatsapp_webhook_queue").update({ status: attempts >= MAX_ATTEMPTS ? "failed" : "pending", attempts, last_error: err, available_at: new Date(Date.now() + wait * 1000).toISOString() }).eq("id", id));
    },
    async archive(payload) {
      const { messages, statuses } = parsePayload(payload);
      // deno-lint-ignore no-explicit-any
      const entries = ((payload as any)?.entry ?? []).flatMap((e: any) => e?.changes ?? []).map((c: any) => c?.value ?? {});
      for (const v of entries) {
        const pid = v?.metadata?.phone_number_id ?? null;
        for (const m of (v?.messages ?? [])) {
          if (!messages.some((x) => x.id === m?.id)) continue;
          const ts = Number(m.timestamp);
          must(await db.from("whatsapp_inbox").upsert({
            wa_message_id: m.id, phone_number_id: pid, from_number: m.from, contact_name: v?.contacts?.[0]?.profile?.name ?? null,
            msg_type: m.type ?? null, text_body: m.text?.body ?? null, media_id: m.image?.id ?? m.document?.id ?? m.audio?.id ?? m.video?.id ?? null,
            sent_at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null, raw: m,
          }, { onConflict: "wa_message_id", ignoreDuplicates: true }));
        }
        for (const s of (v?.statuses ?? [])) {
          if (!statuses.some((x) => x.id === s?.id)) continue;
          const ts = Number(s.timestamp); const er = s.errors?.[0];
          must(await db.from("whatsapp_status").insert({
            wa_message_id: s.id, phone_number_id: pid, recipient: s.recipient_id ?? null, status: s.status ?? null,
            error_code: er?.code ?? null, error_title: er?.title ?? null, error_message: er?.message ?? null, error_details: er?.error_data?.details ?? null,
            status_at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null, raw: s,
          }));
        }
      }
    },
  };
}
