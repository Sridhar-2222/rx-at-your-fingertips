import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, parseJsonObject, toBase64 } from "@/lib/gemma-core";
import { callGemma, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { parseSimpleLines, SHORTAGE_PROMPT } from "@/lib/simple";
import { parsePrintRead, PRINT_PROMPT } from "@/lib/shortage-print";

// Shortage-book photo -> lines (owner, 12 Nov 2026). Google Gemini Flash for speed and handwriting, same Google key.
// The photo comes straight from the phone in this request and is NOT stored anywhere; only a member of the chemist
// shop may send one. If the request fails, the phone still has the photo and the person taps Try again.
// Google's list (checked 12 Nov 2026): 3.8 Flash is the recommended current model; 2.5 Flash is only open to keys that
// used it before.
// Mode "print" (owner, 23 Nov 2026, /shortage-list): any signed-in person, no shop needed; returns a clean list
// (exact writing, [CHECK] for unclear parts, crossed-out lines skipped). Nothing is saved; no order is made. Try each in turn when a model is not available to this key (provider_error), never on quota/key errors.
const MODELS = () => [process.env["SHORTAGE_READ_MODEL"], "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"]
  .filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
async function readWithFallback(parts: Parameters<typeof callGemma>[0]): Promise<string> {
  let last: unknown;
  for (const model of MODELS()) {
    try { return await callGemma(parts, 6000, undefined, model); }
    catch (e) { last = e; if (!(e instanceof GemmaError && e.code === "provider_error")) throw e; }
  }
  throw last;
}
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
          const print = form.get("mode") === "print";
          if (!(photo instanceof Blob)) throw new GemmaError("bad_input");
          if (!GEMMA_MIME.has(photo.type) || photo.size <= 0 || photo.size > MAX_PHOTO_BYTES) throw new GemmaError("bad_input");
          if (print) {
            if (!gemmaKey()) throw new GemmaError("not_configured");
            const out = await readWithFallback(
              [{ text: PRINT_PROMPT }, { inline_data: { mime_type: photo.type, data: toBase64(new Uint8Array(await photo.arrayBuffer())) } }]);
            let read;
            try { read = parsePrintRead(parseJsonObject(out)); } catch { throw new GemmaError("bad_response"); }
            return Response.json({ ok: true, read }, { headers: { "cache-control": "no-store" } });
          }
          if (typeof shop !== "string" || !UUID.test(shop)) throw new GemmaError("bad_input");
          const { data: member } = await supabase.rpc("is_business_member", { p_business: shop });
          if (member !== true) throw new GemmaError("forbidden");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await readWithFallback(
            [{ text: SHORTAGE_PROMPT }, { inline_data: { mime_type: photo.type, data: toBase64(new Uint8Array(await photo.arrayBuffer())) } }]);
          const lines = parseSimpleLines(parseJsonObject(out)["lines"]);
          return Response.json({ ok: true, lines }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
