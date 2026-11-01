import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, MAX_PRODUCT_PHOTOS, MAX_READ_PHOTOS, MAX_TOTAL_BYTES, parseJsonObject, readPrompt, toBase64, toReadFields } from "@/lib/gemma-core";
import { callGemma, gemmaFail, gemmaKey, readViaSupabase, userClient, type GemmaPart } from "@/lib/gemma.server";

// Optional cloud reading of SAVED product-pack / purchase-invoice photos. Sales bills are never accepted.
export const Route = createFileRoute("/api/gemma-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { supabase, userId } = await userClient(request);
          const len = Number(request.headers.get("content-length") ?? "0");
          if (len > 4000) throw new GemmaError("bad_input");
          const text = await request.text();
          if (text.length > 4000) throw new GemmaError("bad_input");
          let body: { draft?: unknown; paths?: unknown; consent?: unknown };
          try { body = JSON.parse(text); } catch { throw new GemmaError("bad_input"); }
          if (body.consent !== true || typeof body.draft !== "string" || !/^[0-9a-f-]{36}$/i.test(body.draft) || !Array.isArray(body.paths)) throw new GemmaError("bad_input");
          const paths = body.paths as unknown[];
          if (paths.length < 1 || paths.length > MAX_READ_PHOTOS || paths.some((p) => typeof p !== "string" || p.length > 200)) throw new GemmaError("bad_input");
          // The draft must be the caller's own, still a draft, and a product or purchase capture.
          const { data: draft } = await supabase.from("chemist_capture_drafts").select("id,business_id,operation,status,photos,created_by").eq("id", body.draft).maybeSingle();
          if (!draft || draft.created_by !== userId || draft.status !== "draft") throw new GemmaError("forbidden");
          if (draft.operation !== "product" && draft.operation !== "purchase") throw new GemmaError("forbidden");
          const kind = draft.operation as "product" | "purchase";
          if (kind === "product" && paths.length > MAX_PRODUCT_PHOTOS) throw new GemmaError("bad_input");
          const saved = new Set(((draft.photos as { path?: string }[] | null) ?? []).map((p) => p.path));
          // No Google key in this app: let the Supabase reader (which holds the key) do it.
          if (!gemmaKey()) {
            for (const p of paths as string[]) {
              if (!saved.has(p) || p.split("/")[0] !== draft.business_id || p.split("/")[1] !== draft.id) throw new GemmaError("forbidden");
            }
            const fields = toReadFields(kind, await readViaSupabase(request, kind, paths as string[]));
            return Response.json({ ok: true, kind, fields }, { headers: { "cache-control": "no-store" } });
          }
          const parts: GemmaPart[] = [{ text: readPrompt(kind) }];
          let total = 0;
          for (const p of paths as string[]) {
            if (!saved.has(p) || p.split("/")[0] !== draft.business_id || p.split("/")[1] !== draft.id) throw new GemmaError("forbidden");
            const { data: ok } = await supabase.rpc("can_access_chemist_capture", { p_path: p });
            if (ok !== true) throw new GemmaError("forbidden");
            // Download as the caller: storage RLS applies (no service-role bypass).
            const { data: blob, error } = await supabase.storage.from("chemist-captures").download(p);
            if (error || !blob) throw new GemmaError("forbidden");
            if (!GEMMA_MIME.has(blob.type) || blob.size <= 0 || blob.size > MAX_PHOTO_BYTES) throw new GemmaError("bad_input");
            total += blob.size;
            if (total > MAX_TOTAL_BYTES) throw new GemmaError("bad_input");
            parts.push({ inline_data: { mime_type: blob.type, data: toBase64(new Uint8Array(await blob.arrayBuffer())) } });
          }
          const out = await callGemma(parts, kind === "product" ? 800 : 6000);
          const fields = toReadFields(kind, parseJsonObject(out));
          return Response.json({ ok: true, kind, fields }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
