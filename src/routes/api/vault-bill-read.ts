import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, parseJsonObject, toBase64 } from "@/lib/gemma-core";
import { callBestFree, gemmaFail, gemmaKey, userClient } from "@/lib/gemma.server";
import { billPrompt, toBillRead } from "@/lib/vault/bill-read";

// Reads ONE supplier bill photo already saved in the Vault (owner decision 9 Nov 2026: free Gemma for Vault bills).
// Same rules as /api/gemma-read: signed-in caller only, the file must be in a Vault business the caller belongs to
// (customer_vault.business_files RLS + storage policy cv_business_read), downloaded AS the caller (no service role),
// photos only, Google's Gemma only. The answer only fills the purchase form; nothing is saved here.
export const Route = createFileRoute("/api/vault-bill-read")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { supabase } = await userClient(request);
          const len = Number(request.headers.get("content-length") ?? "0");
          if (len > 500) throw new GemmaError("bad_input");
          const text = await request.text();
          if (text.length > 500) throw new GemmaError("bad_input");
          let body: { file?: unknown; consent?: unknown };
          try { body = JSON.parse(text); } catch { throw new GemmaError("bad_input"); }
          if (body.consent !== true || typeof body.file !== "string" || !/^[0-9a-f-]{36}$/i.test(body.file)) throw new GemmaError("bad_input");
          if (!gemmaKey()) throw new GemmaError("not_configured");
          const vault = (supabase as unknown as SupabaseClient).schema("customer_vault");
          const { data: f } = await vault.from("business_files").select("file_path, business_id").eq("id", body.file).maybeSingle();
          const row = f as { file_path?: string; business_id?: string } | null;
          if (!row?.file_path || !row.business_id || !row.file_path.startsWith(`b/${row.business_id}/`)) throw new GemmaError("forbidden");
          const { data: blob, error } = await supabase.storage.from("customer-vault").download(row.file_path);
          if (error || !blob) throw new GemmaError("forbidden");
          if (!GEMMA_MIME.has(blob.type) || blob.size <= 0 || blob.size > MAX_PHOTO_BYTES) throw new GemmaError("bad_input");
          const out = await callBestFree(
            [{ text: billPrompt() }, { inline_data: { mime_type: blob.type, data: toBase64(new Uint8Array(await blob.arrayBuffer())) } }],
            6000,
          );
          const bill = toBillRead(parseJsonObject(out));
          return Response.json({ ok: true, bill }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
