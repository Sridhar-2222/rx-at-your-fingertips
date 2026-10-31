// ocr-read: reads saved chemist photos (product labels, purchase invoices, handwritten sales bills) with a vision AI
// model and returns SUGGESTED fields. Nothing is saved or verified here: staff check every value on the details page.
// Access: the caller's own session must be allowed to read each photo (same rule as the private photo bucket).
// Provider: the first key found among LOVABLE_API_KEY (Lovable AI), GEMINI_API_KEY, OPENAI_API_KEY.
// Prescriptions are not accepted here (patient data).
import { createClient } from "jsr:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const MAX_PHOTOS = 6;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

const RULES = `Read only what is clearly printed or written. If a value is unclear, cut off or missing, use null and add the field name to "unclear". Never guess. Dates as YYYY-MM-DD (an expiry like 02/2028 means the last day of that month). Numbers without currency symbols. Reply with JSON only.`;
const PROMPTS: Record<string, string> = {
  product: `These are photos of one Indian medicine pack (front and back label). ${RULES}
JSON: {"product_name": string|null, "strength": string|null, "pack": string|null, "batch": string|null, "expiry_date": string|null, "mrp": number|null, "unclear": string[]}`,
  purchase: `These are pages of one pharmacy purchase invoice from a distributor. ${RULES}
JSON: {"supplier": string|null, "invoice": string|null, "date": string|null, "lines": [{"product_name": string|null, "pack": string|null, "batch": string|null, "expiry_date": string|null, "mrp": number|null, "quantity": number|null, "rate": number|null}], "unclear": string[]}`,
  sale: `These are pages of one handwritten pharmacy sales bill. Ignore any customer name, phone or address. ${RULES}
JSON: {"date": string|null, "lines": [{"product_name": string|null, "quantity": number|null, "rate": number|null}], "unclear": string[]}`,
};

function b64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function callModel(prompt: string, images: { mime: string; data: string }[]): Promise<string> {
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
        messages: [{
          role: "user",
          content: [{ type: "text", text: prompt }, ...images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.data}` } }))],
        }],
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
        contents: [{ parts: [{ text: prompt }, ...images.map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))] }],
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
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json(401, { error: "sign_in" });

  let kind = "", paths: string[] = [];
  try {
    const body = await req.json();
    kind = String(body.kind ?? "");
    paths = Array.isArray(body.paths) ? body.paths.map(String).slice(0, MAX_PHOTOS) : [];
  } catch {
    return json(400, { error: "bad_request" });
  }
  if (!PROMPTS[kind] || paths.length === 0) return json(400, { error: "bad_request" });

  // Each photo must be readable by this user under the private-bucket rule.
  const asUser = createClient(URL_, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: auth } } });
  const who = await asUser.auth.getUser();
  if (who.error || !who.data.user) return json(401, { error: "sign_in" });
  for (const p of paths) {
    const ok = await asUser.rpc("can_access_chemist_capture", { p_path: p });
    if (ok.error || ok.data !== true) return json(403, { error: "not_allowed" });
  }

  const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
  const images: { mime: string; data: string }[] = [];
  for (const p of paths) {
    const f = await admin.storage.from("chemist-captures").download(p);
    if (f.error || !f.data) return json(404, { error: "photo_missing" });
    const mime = f.data.type || "image/jpeg";
    if (!mime.startsWith("image/")) continue; // PDFs are typed by hand for now
    if (f.data.size > 6 * 1024 * 1024) continue;
    images.push({ mime, data: b64(new Uint8Array(await f.data.arrayBuffer())) });
  }
  if (images.length === 0) return json(422, { error: "no_images" });

  try {
    const text = await callModel(PROMPTS[kind]!, images);
    const start = text.indexOf("{"), end = text.lastIndexOf("}");
    const fields = JSON.parse(text.slice(start, end + 1));
    return json(200, { fields });
  } catch (e) {
    const m = e instanceof Error ? e.message : "failed";
    if (m === "not_configured") return json(503, { error: "not_configured" });
    if (m === "busy") return json(429, { error: "busy" });
    if (m === "credits") return json(402, { error: "credits" });
    return json(502, { error: "read_failed" });
  }
});
