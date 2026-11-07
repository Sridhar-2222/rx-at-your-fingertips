import { createFileRoute } from "@tanstack/react-router";
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, MAX_TOTAL_BYTES, toBase64 } from "@/lib/gemma-core";
import { gemmaFail, userClient } from "@/lib/gemma.server";
import { CLAUDE_MAX_PHOTOS, claudeFields } from "@/lib/claude-read-core";
import { callClaudeRead, claudeKey } from "@/lib/claude.server";

// Optional fast reading of SAVED product-label photos with Claude Haiku 5.5 (the person chose this reader).
// Product drafts only: purchase bills, sales bills and prescriptions are never accepted here.
export const Route = createFileRoute("/api/claude-read")({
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
          if (paths.length < 1 || paths.length > CLAUDE_MAX_PHOTOS || paths.some((p) => typeof p !== "string" || p.length > 200)) throw new GemmaError("bad_input");
          // The draft must be the caller's own product draft, still a draft, and chosen for the Claude reader (or comparison).
          const { data: draft } = await supabase.from("chemist_capture_drafts").select("id,business_id,operation,status,photos,created_by,details").eq("id", body.draft).maybeSingle();
          if (!draft || draft.created_by !== userId || draft.status !== "draft" || draft.operation !== "product") throw new GemmaError("forbidden");
          const ai = (draft.details as { ai?: { reader?: string; compare?: boolean } } | null)?.ai;
          // The person chose Claude, or chose the comparison test (which sends each label to both readers).
          if (ai?.reader !== "claude" && ai?.compare !== true) throw new GemmaError("forbidden");
          if (!claudeKey()) throw new GemmaError("not_configured");
          const saved = new Set(((draft.photos as { path?: string }[] | null) ?? []).map((p) => p.path));
          const images: { mime: "image/jpeg" | "image/png" | "image/webp"; data: string }[] = [];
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
            images.push({ mime: blob.type as "image/jpeg", data: toBase64(new Uint8Array(await blob.arrayBuffer())) });
          }
          // Takes one read from this shop's monthly share (counted in the database, as the caller). Refused when used up.
          const { data: allowed, error: claimError } = await supabase.rpc("claim_claude_read", { p_draft: draft.id });
          // The counter not installed yet (app published before the database change): pause, do not misreport.
          if (claimError) throw new GemmaError(claimError.code === "PGRST202" ? "not_configured" : "forbidden");
          if (allowed !== true) throw new GemmaError("shop_limit");
          const fields = claudeFields(await callClaudeRead(images));
          return Response.json({ ok: true, kind: "product", fields }, { headers: { "cache-control": "no-store" } });
        } catch (e) {
          return gemmaFail(e);
        }
      },
    },
  },
});
