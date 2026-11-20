// Find saved photos by voice (owner, 20 Nov 2026). Pure matching over the person's OWN capture drafts
// (RLS capture_read_own: created_by = me and shop member). Nothing is changed; photos open via short signed URLs.
export type FoundDraft = { id: string; operation: string; created_at: string; photos: { path: string; side?: string }[]; details: Record<string, unknown> };
export type PhotoHit = { id: string; kind: "product" | "bill"; title: string; lines: string[]; paths: string[]; created_at: string };

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const str = (v: unknown) => (typeof v === "string" ? v : "");

function haystack(d: FoundDraft): string {
  const x = d.details;
  const lines = Array.isArray(x["lines"]) ? (x["lines"] as Record<string, unknown>[]).map((l) => `${str(l["product_name"])} ${str(l["batch"])}`).join(" ") : "";
  return norm([x["product_name"], x["brand"], x["strength"], x["batch"], x["supplier"], x["invoice"], x["ocr_text"]].map(str).join(" ") + " " + lines);
}

/** Every spoken word (2+ letters) must appear; newest first; at most `limit`. */
export function findPhotos(drafts: readonly FoundDraft[], what: "product" | "bill" | "any", words: string, limit = 6): PhotoHit[] {
  const want = norm(words).split(" ").filter((w) => w.length >= 2);
  if (!want.length) return [];
  return drafts
    .filter((d) => (what === "any" ? d.operation === "product" || d.operation === "purchase" : d.operation === (what === "bill" ? "purchase" : "product")))
    .filter((d) => Array.isArray(d.photos) && d.photos.some((p) => typeof p?.path === "string"))
    .filter((d) => { const h = haystack(d); return want.every((w) => h.includes(w)); })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
    .map((d) => {
      const x = d.details;
      const bill = d.operation === "purchase";
      const title = bill ? [str(x["supplier"]), str(x["invoice"]) && `#${str(x["invoice"])}`].filter(Boolean).join(" ") || "Bill"
        : [str(x["product_name"]), str(x["strength"])].filter(Boolean).join(" ") || "Product";
      const lines = bill ? [str(x["date"])].filter(Boolean)
        : [str(x["batch"]) && `Batch ${str(x["batch"])}`, str(x["expiry_date"]) && `Exp ${str(x["expiry_date"])}`, str(x["mrp"]) && `MRP ₹${str(x["mrp"])}`].filter(Boolean);
      return { id: d.id, kind: bill ? "bill" : "product", title, lines, paths: d.photos.map((p) => p.path).filter((p): p is string => typeof p === "string").slice(0, 2), created_at: d.created_at };
    });
}
