// Server-only gate shared by the paid label readers (Claude, OpenAI, Google Vision). Every check of the original
// Gemma route applies: the caller is verified (auth.getUser) and acts as themselves (RLS), the draft is their own
// product draft, every photo is one of its saved photos and passes can_access_chemist_capture, photos are
// downloaded through storage RLS, and each paid call first takes one read from the shop's monthly share
// (claim_claude_read). Never service role. Sales bills, purchase bills and prescriptions are never accepted.
import { GemmaError, GEMMA_MIME, MAX_PHOTO_BYTES, MAX_TOTAL_BYTES, toBase64 } from "@/lib/gemma-core";
import { userClient } from "@/lib/gemma.server";
import { CLAUDE_MAX_PHOTOS } from "@/lib/claude-read-core";

export type LabelImage = { mime: "image/jpeg" | "image/png" | "image/webp"; data: string; side: string };
type Ai = { reader?: string; compare?: boolean } | undefined;

export async function readableLabelImages(request: Request, allowed: (ai: Ai) => boolean, configured: boolean): Promise<LabelImage[]> {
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
  const { data: draft } = await supabase.from("chemist_capture_drafts").select("id,business_id,operation,status,photos,created_by,details").eq("id", body.draft).maybeSingle();
  if (!draft || draft.created_by !== userId || draft.status !== "draft" || draft.operation !== "product") throw new GemmaError("forbidden");
  if (!allowed((draft.details as { ai?: Ai } | null)?.ai)) throw new GemmaError("forbidden");
  if (!configured) throw new GemmaError("not_configured");
  const saved = new Map(((draft.photos as { path?: string; side?: string }[] | null) ?? []).map((p) => [p.path, p.side ?? "front"]));
  const images: LabelImage[] = [];
  let total = 0;
  for (const p of paths as string[]) {
    if (!saved.has(p) || p.split("/")[0] !== draft.business_id || p.split("/")[1] !== draft.id) throw new GemmaError("forbidden");
    const { data: ok } = await supabase.rpc("can_access_chemist_capture", { p_path: p });
    if (ok !== true) throw new GemmaError("forbidden");
    const { data: blob, error } = await supabase.storage.from("chemist-captures").download(p);
    if (error || !blob) throw new GemmaError("forbidden");
    if (!GEMMA_MIME.has(blob.type) || blob.size <= 0 || blob.size > MAX_PHOTO_BYTES) throw new GemmaError("bad_input");
    total += blob.size;
    if (total > MAX_TOTAL_BYTES) throw new GemmaError("bad_input");
    images.push({ mime: blob.type as LabelImage["mime"], data: toBase64(new Uint8Array(await blob.arrayBuffer())), side: saved.get(p)! });
  }
  // One read from this shop's monthly paid share (counted in the database, as the caller). Refused when used up.
  const { data: claimed, error: claimError } = await supabase.rpc("claim_claude_read", { p_draft: draft.id });
  if (claimError) throw new GemmaError(claimError.code === "PGRST202" ? "not_configured" : "forbidden");
  if (claimed !== true) throw new GemmaError("shop_limit");
  return images;
}
