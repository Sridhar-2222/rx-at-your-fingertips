import { createFileRoute } from "@tanstack/react-router";
import { nextStatus, processPayload, verifyChallenge, verifySignature, type BotStore, type Lang, type Sender } from "@/lib/wa-bot";

// Rx Fingertip WhatsApp bot receiver. OFF unless WA_BOT_ENABLED=true, so it never competes with the
// existing Supabase "smooth-responder" webhook registered in Meta. Real sends only when WA_LIVE_SEND=true;
// otherwise replies are recorded as dry_run.

async function makeStore(): Promise<BotStore> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const must = <T extends { error: unknown }>(r: T) => { if (r.error) throw new Error(String((r.error as { message?: string }).message ?? r.error)); return r; };
  return {
    async claimEvent(id, from, kind) {
      const ins = await db.from("wa_events").insert({ wa_message_id: id, from_number: from, kind });
      if (!ins.error) return true;
      if (ins.error.code !== "23505") throw new Error(ins.error.message);
      const ex = must(await db.from("wa_events").select("processed_at, processing_error").eq("wa_message_id", id).single());
      return !ex.data!.processed_at || !!ex.data!.processing_error;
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
      if (!r.data) return; // message not sent by this bot (e.g. smooth-responder); ignore
      const st = nextStatus(r.data.status, s.status);
      if (st !== r.data.status || s.error) must(await db.from("wa_outbound").update({ status: st, status_at: s.at ?? new Date().toISOString(), error: s.error }).eq("wa_message_id", s.id));
    },
  };
}

const sender: Sender = async (body, phoneNumberId) => {
  if (process.env["WA_LIVE_SEND"] !== "true") return { id: null, status: "dry_run", error: null };
  const token = process.env["WHATSAPP_ACCESS_TOKEN"];
  if (!token || !phoneNumberId) return { id: null, status: "failed", error: "not_configured" };
  const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const txt = await res.text();
  if (!res.ok) return { id: null, status: "failed", error: `${res.status} ${txt.slice(0, 200)}` };
  const id = (JSON.parse(txt) as { messages?: { id: string }[] }).messages?.[0]?.id ?? null;
  return { id, status: "accepted", error: null };
};

export const Route = createFileRoute("/api/public/wa-bot/webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (process.env["WA_BOT_ENABLED"] !== "true") return new Response("disabled", { status: 404 });
        const c = verifyChallenge(new URL(request.url).searchParams, process.env["WHATSAPP_VERIFY_TOKEN"]);
        return c ? new Response(c, { status: 200, headers: { "content-type": "text/plain" } }) : new Response("forbidden", { status: 403 });
      },
      POST: async ({ request }) => {
        if (process.env["WA_BOT_ENABLED"] !== "true") return new Response("disabled", { status: 404 });
        const raw = await request.text();
        if (raw.length > 1_000_000) return new Response("too large", { status: 413 });
        if (!(await verifySignature(raw, request.headers.get("x-hub-signature-256"), process.env["WHATSAPP_APP_SECRET"]))) return new Response("bad signature", { status: 401 });
        let payload: unknown;
        try { payload = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
        try {
          await processPayload(payload, await makeStore(), sender, process.env["APP_PUBLIC_URL"] ?? new URL(request.url).origin);
          return new Response("ok");
        } catch (e) {
          console.error("wa-bot processing failed", (e as Error).message);
          return new Response("retry", { status: 500 });
        }
      },
    },
  },
});
