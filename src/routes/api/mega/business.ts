// Mega Pharmacy: Get business profile
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/mega/business")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          // TODO: Implement once migration is applied
          // Will fetch from mega_pharmacy.businesses where id = params.businessId
          // For now, return mock data

          const mockBusiness = {
            id: params.businessId,
            name: "Mega Pharmacy",
            phone: "+91 98765 43210",
            location: "Karimnagar, Telangana",
            delivery_zones: ["Karimnagar", "Nearby towns"],
            logo: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          return new Response(JSON.stringify(mockBusiness), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        } catch (error) {
          console.error("[mega-business] error:", error);
          return new Response(
            JSON.stringify({ ok: false, error: "Failed to load pharmacy" }),
            { status: 500, headers: { "content-type": "application/json" } }
          );
        }
      },
    },
  },
});
