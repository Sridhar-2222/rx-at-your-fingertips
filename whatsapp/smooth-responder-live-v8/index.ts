// Snapshot of the smooth-responder Edge Function that was LIVE (version 8, verify_jwt=false) on 6 Nov 2026,
// taken just before v6 was deployed. It was NOT v5: it replies "Hello" to every sender with no
// WA_LIVE_SEND / WA_TEST_RECIPIENTS gate and logs to whatsapp_inbox / whatsapp_status. Kept only as the exact
// previous state. Prefer v5 for a rollback (gated, fails closed); redeploy this only to restore the old behaviour.
import { createClient } from "npm:@supabase/supabase-js@2";

const VERIFY_TOKEN = Deno.env.get("WHATSAPP_VERIFY_TOKEN") ?? "";
const APP_SECRET = Deno.env.get("WHATSAPP_APP_SECRET") ?? "";
const ACCESS_TOKEN = Deno.env.get("WHATSAPP_ACCESS_TOKEN") ?? "";
const GRAPH_VERSION = "v26.0";
const REPLY_TEXT = "Hello";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// Checks Meta's signature only once WHATSAPP_APP_SECRET is added.
async function signatureIsValid(body: Uint8Array, header: string | null) {
  if (!APP_SECRET) return true;
  if (!header || !header.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(APP_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, body));
  const hex = Array.from(sig).map((b) => b.toString(16).padStart(2, "0")).join("");
  const expected = header.slice(7);
  if (hex.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function textOf(msg: any): string | null {
  switch (msg.type) {
    case "text": return msg.text?.body ?? null;
    case "button": return msg.button?.text ?? null;
    case "interactive":
      return msg.interactive?.button_reply?.title ?? msg.interactive?.list_reply?.title ?? null;
    case "image": case "video": case "document": case "audio": case "sticker":
      return msg[msg.type]?.caption ?? null;
    default: return null;
  }
}

function mediaIdOf(msg: any): string | null {
  return msg[msg.type]?.id ?? null;
}

async function sendReply(phoneNumberId: string, to: string, inReplyTo: string) {
  if (!ACCESS_TOKEN) {
    await supabase.from("whatsapp_status").insert({
      wa_message_id: inReplyTo, phone_number_id: phoneNumberId, recipient: to,
      status: "send_error", error_message: "WHATSAPP_ACCESS_TOKEN secret is missing",
    });
    return;
  }
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: REPLY_TEXT },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok) {
    await supabase.from("whatsapp_status").insert({
      wa_message_id: data?.messages?.[0]?.id ?? null, phone_number_id: phoneNumberId,
      recipient: to, status: "api_accepted", raw: data,
    });
  } else {
    const e = data?.error ?? {};
    await supabase.from("whatsapp_status").insert({
      wa_message_id: inReplyTo, phone_number_id: phoneNumberId, recipient: to,
      status: "send_error", error_code: e.code ?? res.status, error_title: e.type ?? null,
      error_message: e.message ?? null, error_details: e.error_data?.details ?? null, raw: data,
    });
  }
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Webhook verification from Meta
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token && token === VERIFY_TOKEN) {
      return new Response(challenge ?? "", { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const raw = new Uint8Array(await req.arrayBuffer());
  if (!(await signatureIsValid(raw, req.headers.get("x-hub-signature-256")))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }

  try {
    for (const entry of payload?.entry ?? []) {
      for (const change of entry?.changes ?? []) {
        const value = change?.value ?? {};
        const phoneNumberId = value?.metadata?.phone_number_id ?? null;

        // 1. Incoming messages: save, then reply "Hello" once
        for (const msg of value?.messages ?? []) {
          const contact = (value?.contacts ?? []).find((c: any) => c.wa_id === msg.from) ?? value?.contacts?.[0];
          const { data: inserted, error } = await supabase
            .from("whatsapp_inbox")
            .upsert({
              wa_message_id: msg.id,
              phone_number_id: phoneNumberId,
              from_number: msg.from,
              contact_name: contact?.profile?.name ?? null,
              msg_type: msg.type,
              text_body: textOf(msg),
              media_id: mediaIdOf(msg),
              sent_at: msg.timestamp ? new Date(Number(msg.timestamp) * 1000).toISOString() : null,
              raw: msg,
            }, { onConflict: "wa_message_id", ignoreDuplicates: true })
            .select("id");
          if (error) {
            console.error("inbox insert failed", error);
            continue;
          }
          // Only reply to new messages (Meta sometimes sends the same one twice)
          if (inserted && inserted.length > 0 && phoneNumberId) {
            await sendReply(phoneNumberId, msg.from, msg.id);
          }
        }

        // 2. Delivery statuses: sent / delivered / read / failed (+ reason)
        for (const st of value?.statuses ?? []) {
          const err = st?.errors?.[0] ?? {};
          const { error } = await supabase.from("whatsapp_status").insert({
            wa_message_id: st.id,
            phone_number_id: phoneNumberId,
            recipient: st.recipient_id ?? null,
            status: st.status,
            error_code: err.code ?? null,
            error_title: err.title ?? null,
            error_message: err.message ?? null,
            error_details: err.error_data?.details ?? null,
            status_at: st.timestamp ? new Date(Number(st.timestamp) * 1000).toISOString() : null,
            raw: st,
          });
          if (error) console.error("status insert failed", error);
        }
      }
    }
  } catch (e) {
    console.error("processing error", e);
  }

  // Always answer 200 so Meta doesn't keep retrying
  return new Response("OK", { status: 200 });
});
