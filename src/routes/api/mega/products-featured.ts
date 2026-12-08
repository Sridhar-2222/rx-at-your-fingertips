// Mega Pharmacy: Get featured products (top-selling, in stock)
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/mega/products-featured")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const businessId = url.searchParams.get("businessId");
          const limit = parseInt(url.searchParams.get("limit") ?? "6");

          if (!businessId) {
            return new Response(
              JSON.stringify({ ok: false, error: "businessId required" }),
              { status: 400, headers: { "content-type": "application/json" } }
            );
          }

          // TODO: Implement once migration is applied
          // Will fetch from mega_pharmacy.products where business_id = businessId
          // Order by stock_on_hand DESC, limit results
          // For now, return mock data

          const mockProducts = [
            {
              id: "prod-1",
              business_id: businessId,
              name: "Dolo 650mg",
              strength: "650mg",
              form: "Tablet",
              quantity: 10,
              unit_price: 500,
              stock_on_hand: 45,
              expiry_date: "2027-12-31",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            {
              id: "prod-2",
              business_id: businessId,
              name: "Aspirin",
              strength: "500mg",
              form: "Tablet",
              quantity: 20,
              unit_price: 300,
              stock_on_hand: 80,
              expiry_date: "2027-06-30",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            {
              id: "prod-3",
              business_id: businessId,
              name: "Cough Syrup",
              strength: "10mg/5ml",
              form: "Syrup",
              quantity: 100,
              unit_price: 1200,
              stock_on_hand: 20,
              expiry_date: "2027-09-15",
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ].slice(0, limit);

          return new Response(JSON.stringify(mockProducts), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        } catch (error) {
          console.error("[mega-products-featured] error:", error);
          return new Response(
            JSON.stringify({ ok: false, error: "Failed to load products" }),
            { status: 500, headers: { "content-type": "application/json" } }
          );
        }
      },
    },
  },
});
