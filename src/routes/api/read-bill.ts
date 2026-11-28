import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { READ_BILL_PROMPT, parseReadBill } from "@/lib/read-bill-core";

// One chemist bill photo → sale / purchase / not_a_bill, with the suggested fields. Signed-in caller only (their own
// session through userClient, no service role). Google Gemini only, through the app's existing free-reader chain.
// Nothing is stored. Totals are added up in the app (src/lib/bill-totals.ts), not by the model.
export const Route = createFileRoute("/api/read-bill")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          await userClient(request); // throws if not signed in
          const text = await request.text();
          if (text.length > Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 200) throw new GemmaError("bad_input");
          let body: { image_base64?: unknown; mime?: unknown };
          try { body = JSON.parse(text); } catch { throw new GemmaError("bad_input"); }
          const mime = typeof body.mime === "string" ? body.mime.toLowerCase() : "";
          const data = typeof body.image_base64 === "string" ? body.image_base64 : "";
          if (!GEMMA_MIME.has(mime) || !data) throw new GemmaError("bad_input");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const out = await callBestFree([{ text: READ_BILL_PROMPT }, { inline_data: { mime_type: mime, data } }], 4000);
          const bill = parseReadBill(out);
          return Response.json({ ok: true, bill }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
