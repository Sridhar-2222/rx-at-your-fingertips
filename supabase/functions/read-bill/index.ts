// read-bill: reads ONE handwritten pharmacy sales bill photo (sent from the phone's gallery) and returns SUGGESTED
// fields: bill number, bill date, items, total. Nothing is stored here; the photo is not kept by this function.
// Access: the caller must be signed in (their login token). Anyone signed in may read a bill photo they hold.
// Provider: the first key found among LOVABLE_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY (same order as ocr-read).
// Totals and checks are done by the app (src/lib/bill-totals.ts), not by the model.
// Prescriptions and patient details are not read: the prompt asks the model to ignore names, phones and addresses.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { PROMPT, parseBill } from "./parse.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const MAX_B64 = 8 * 1024 * 1024; // about 6 MB of image
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

async function callModel(image: { mime: string; data: string }): Promise<string> {
  const lovable = Deno.env.get("LOVABLE_API_KEY");
  const openai = Deno.env.get("OPENAI_API_KEY");
  const gemini = Deno.env.get("GEMINI_API_KEY");
  if (lovable || openai) {
    const res = await fetch(lovable ? "https://ai.gateway.lovable.dev/v1/chat/completions" : "https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${lovable ?? openai}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: lovable ? "google/gemini-2.5-flash" : "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: [
          { type: "text", text: PROMPT },
          { type: "image_url", image_url: { url: `data:${image.mime};base64,${image.data}` } },
        ] }],
      }),
    });
    if (res.status === 429) throw new Error("busy");
    if (res.status === 402) throw new Error("credits");
    if (!res.ok) throw new Error(`provider_${res.status}`);
    const j = await res.json();
    return j.choices?.[0]?.message?.content ?? "";
  }
  if (gemini) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${gemini}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: image.mime, data: image.data } }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (res.status === 429) throw new Error("busy");
    if (!res.ok) throw new Error(`provider_${res.status}`);
    const j = await res.json();
    return j.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  }
  throw new Error("not_configured");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { ok: false, reason: "method_not_allowed" });
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json(401, { ok: false, reason: "not_signed_in" });

  let image_base64 = "", mime = "";
  try {
    const body = await req.json();
    image_base64 = String(body.image_base64 ?? "");
    mime = String(body.mime ?? "").toLowerCase();
  } catch {
    return json(400, { ok: false, reason: "bad_request" });
  }
  if (!TYPES.includes(mime) || !image_base64) return json(400, { ok: false, reason: "bad_request" });
  if (image_base64.length > MAX_B64) return json(413, { ok: false, reason: "too_big" });

  const asUser = createClient(URL_, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: auth } } });
  const who = await asUser.auth.getUser();
  if (who.error || !who.data.user) return json(401, { ok: false, reason: "not_signed_in" });

  try {
    const bill = parseBill(await callModel({ mime, data: image_base64 }));
    return json(200, { ok: true, bill: { ...bill, unsure: (bill.unclear as string[]).length > 0 } });
  } catch (e) {
    const m = e instanceof Error ? e.message : "failed";
    if (m === "not_configured") return json(503, { ok: false, reason: "not_configured" });
    if (m === "busy") return json(429, { ok: false, reason: "busy" });
    if (m === "credits") return json(402, { ok: false, reason: "credits" });
    return json(502, { ok: false, reason: "unreadable" });
  }
});
