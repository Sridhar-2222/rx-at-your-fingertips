import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, MAX_TOTAL_BYTES, parseJsonObject, toBase64 } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey, userClient, type GemmaPart } from "@/lib/gemma.server";
import { RX_AI_MAX_PAGES, rxAiPrompt, toRxLines } from "@/lib/rx-ai-read";

// Reads the photo pages of ONE saved prescription with Google's free AI (owner, 8 Dec 2026: "build prescription
// reading"; "AI ... will fill anything. Then confirming comes."). Rules, same family as /api/vault-bill-read:
// - signed-in caller only, acting AS the caller (no service role): the pages are found through prescription_pages
//   RLS and downloaded through the rx-scans storage policy, so only someone who may open the prescription can read it;
// - only with consent: true, which the screen sends after the "patient agrees" tick;
// - photos only (jpeg/png/webp, 4 MB each, first RX_AI_MAX_PAGES pages); PDFs are not sent;
// - Google only, the free model chain, no paid fallback and no other provider;
// - nothing is saved here. The screen saves the answer as UNVERIFIED lines that a person confirms one by one.
export const Route = createFileRoute("/api/rx-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { supabase } = await userClient(request);
          if (Number(request.headers.get("content-length") ?? "0") > 300) throw new GemmaError("bad_input");
          const text = await request.text();
          if (text.length > 300) throw new GemmaError("bad_input");
          let body: { rx?: unknown; consent?: unknown };
          try { body = JSON.parse(text); } catch { throw new GemmaError("bad_input"); }
          if (body.consent !== true || typeof body.rx !== "string" || !/^[0-9a-f-]{36}$/i.test(body.rx)) throw new GemmaError("bad_input");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const { data: pages, error } = await supabase
            .from("prescription_pages")
            .select("page_no, file_path, mime_type")
            .eq("prescription_id", body.rx)
            .order("page_no");
          if (error || !pages || pages.length === 0) throw new GemmaError("forbidden");
          const photos = pages.filter((p) => GEMMA_MIME.has(p.mime_type));
          if (photos.length === 0) throw new GemmaError("bad_input");
          const parts: GemmaPart[] = [{ text: rxAiPrompt() }];
          let total = 0;
          let read = 0;
          for (const p of photos.slice(0, RX_AI_MAX_PAGES)) {
            const { data: blob, error: dl } = await supabase.storage.from("rx-scans").download(p.file_path);
            if (dl || !blob) throw new GemmaError("forbidden");
            if (blob.size <= 0 || blob.size > MAX_PHOTO_BYTES) continue; // larger is skipped, never cut down
            if (total + blob.size > MAX_TOTAL_BYTES) break;
            total += blob.size;
            parts.push({ inline_data: { mime_type: p.mime_type, data: toBase64(new Uint8Array(await blob.arrayBuffer())) } });
            read += 1;
          }
          if (read === 0) throw new GemmaError("bad_input");
          const out = await callBestFree(parts, 6000);
          const lines = toRxLines(parseJsonObject(out));
          return Response.json(
            { ok: true, lines, pages_read: read, pages_left: pages.length - read },
            { headers: { "cache-control": "no-store" } },
          );
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
