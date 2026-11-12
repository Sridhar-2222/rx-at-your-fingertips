import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, parseJsonObject, toBase64 } from "@/lib/gemma-core";
import { callGemma, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { parseSimpleLines, SHORTAGE_PROMPT } from "@/lib/simple";

// Shortage-book photo -> lines (owner, 12 Nov 2026). Google Gemini Flash for speed and handwriting, same Google key.
// The photo comes straight from the phone in this request and is NOT stored anywhere; only a member of the chemist
// shop may send one. If the request fails, the phone still has the photo and the person taps Try again.
const MODEL = () => process.env["SHORTAGE_READ_MODEL"] || "gemini-2.5-flash";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/api/shortage-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { supabase } = await userClient(request);
          if (Number(request.headers.get("content-length") ?? "0") > MAX_PHOTO_BYTES + 10_000) throw new GemmaError("bad_input");
          let form: FormData;
          try { form = await request.formData(); } catch { throw new GemmaError("bad_input"); }
          const shop = form.get("shop");
          const photo = form.get("photo");
          if (typeof shop !== "string" || !UUID.test(shop) || !(photo instanceof Blob)) throw new GemmaError("bad_input");
          if (!GEMMA_MIME.has(photo.type) || photo.size <= 0 || photo.size > MAX_PHOTO_BYTES) throw new GemmaError("bad_input");
          const { data: member } = await supabase.rpc("is_business_member", { p_business: shop });
          if (member !== true) throw new GemmaError("forbidden");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await callGemma(
            [{ text: SHORTAGE_PROMPT }, { inline_data: { mime_type: photo.type, data: toBase64(new Uint8Array(await photo.arrayBuffer())) } }],
            6000, undefined, MODEL());
          const lines = parseSimpleLines(parseJsonObject(out)["lines"]);
          return Response.json({ ok: true, lines }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
