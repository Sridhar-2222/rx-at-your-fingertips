import { expect, test } from "bun:test";
import { createClient } from "@supabase/supabase-js";
import { loadProductDrafts } from "./product-drafts";
import { readQueue } from "./photo-check";

test("review and reader reach a queued product after 620 older drafts, with the same shop/user filters on every page", async () => {
  const items = Array.from({ length: 621 }, (_, i) => ({
    id: `draft-${i}`, created_at: "2026-11-09T00:00:00Z",
    photos: [{ path: `shop-a/${i}/front.jpg`, side: "front", name: "front.jpg", type: "image/jpeg", size: 100 }],
    details: i === 620 ? { ai: { status: "queued", consent_at: "2026-11-09T00:00:00Z" } } : {},
  }));
  const requests: string[] = [];
  const client = createClient("https://example.supabase.co", "test-publishable-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, init) => {
      const url = new URL(String(input));
      requests.push(url.search);
      expect(url.searchParams.get("business_id")).toBe("eq.shop-a");
      expect(url.searchParams.get("created_by")).toBe("eq.staff-a");
      expect(url.searchParams.get("operation")).toBe("eq.product");
      expect(url.searchParams.get("status")).toBe("eq.draft");
      expect(url.searchParams.get("order")).toBe("created_at.asc,id.asc");
      expect(new Headers(init?.headers).get("Prefer")).toContain("count=exact");
      const from = Number(url.searchParams.get("offset"));
      const to = from + Number(url.searchParams.get("limit"));
      return new Response(JSON.stringify(items.slice(from, to)), { status: 206, headers: { "content-type": "application/json", "content-range": `${from}-${Math.min(to, items.length) - 1}/${items.length}` } });
    } },
  });
  const rows = await loadProductDrafts(client, "shop-a", "staff-a");
  expect(rows).toHaveLength(621);
  expect(requests).toHaveLength(2);
  expect(readQueue(rows as unknown as typeof items).map((r) => r.id)).toEqual(["draft-620"]);
});

test("a failed later page refuses an incomplete review list", async () => {
  let requests = 0;
  const client = createClient("https://example.supabase.co", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async () => {
      requests++;
      if (requests > 1) return new Response('{"message":"offline"}', { status: 400 });
      return new Response(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({ id: String(i) }))), { status: 206, headers: { "content-type": "application/json", "content-range": "0-499/501" } });
    } },
  });
  await expect(loadProductDrafts(client, "shop-a", "staff-a")).rejects.toThrow("query");
});
