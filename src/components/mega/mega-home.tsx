// Mega Pharmacy Customer Home
import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Search, ShoppingCart, Clock, AlertCircle, Loader } from "lucide-react";
import type { MegaProduct, MegaBusiness } from "@/lib/mega-pharmacy";
import { megaUi } from "@/lib/mega-pharmacy";

interface MegaHomeProps {
  userId: string;
  businessId: string;
}

export function MegaHome({ userId, businessId }: MegaHomeProps) {
  const [business, setBusiness] = useState<MegaBusiness | null>(null);
  const [featuredProducts, setFeaturedProducts] = useState<MegaProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const lang = "en" as const;

  useEffect(() => {
    fetchData();
  }, [businessId, userId]);

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);

      // Fetch business data
      const businessRes = await fetch(`/api/mega/business/${businessId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("mega_token")}`,
        },
      });

      if (!businessRes.ok) throw new Error("Failed to load pharmacy");

      const businessData = await businessRes.json();
      setBusiness(businessData);

      // Fetch featured products (top-selling, in stock)
      const productsRes = await fetch(
        `/api/mega/products/featured?businessId=${businessId}&limit=6`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("mega_token")}`,
          },
        }
      );

      if (productsRes.ok) {
        const products = await productsRes.json();
        setFeaturedProducts(products);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <Loader className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-destructive/10 border border-destructive rounded-lg p-4 text-destructive flex items-start gap-3">
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium">{megaUi(lang, "error_loading")}</p>
          <p className="text-sm">{error}</p>
          <button
            onClick={fetchData}
            className="text-sm underline mt-2 hover:no-underline"
          >
            {megaUi(lang, "try_again")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-4 rounded-b-2xl shadow-sm">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold">{business?.name || "Mega Pharmacy"}</h1>
          <p className="text-sm opacity-90">{business?.location}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Search Bar */}
        <div className="mt-4 flex gap-2">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder={megaUi(lang, "medicine_search")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <Link
            to="/mega/medicine-search"
            search={{ q: searchQuery }}
            className="px-4 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
          >
            {megaUi(lang, "search")}
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Link
            to="/mega/my-medicines"
            className="flex flex-col items-center gap-2 p-3 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-primary/5 transition"
          >
            <ShoppingCart className="w-6 h-6 text-primary" />
            <span className="text-sm font-medium text-center">
              {megaUi(lang, "my_medicines")}
            </span>
          </Link>

          <Link
            to="/mega/prescription"
            className="flex flex-col items-center gap-2 p-3 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-primary/5 transition"
          >
            <AlertCircle className="w-6 h-6 text-primary" />
            <span className="text-sm font-medium text-center">
              {megaUi(lang, "upload_prescription")}
            </span>
          </Link>

          <Link
            to="/mega/track-order"
            className="flex flex-col items-center gap-2 p-3 rounded-lg bg-card border border-border hover:border-primary/50 hover:bg-primary/5 transition"
          >
            <Clock className="w-6 h-6 text-primary" />
            <span className="text-sm font-medium text-center">
              {megaUi(lang, "track_order")}
            </span>
          </Link>
        </div>

        {/* Featured Products */}
        {featuredProducts.length > 0 && (
          <div>
            <h2 className="text-lg font-bold mb-3">Featured Medicines</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-card border border-border rounded-lg p-3 hover:shadow-md transition"
                >
                  <h3 className="font-semibold text-sm">{product.name}</h3>
                  {product.strength && (
                    <p className="text-xs text-muted-foreground">
                      {product.strength}
                    </p>
                  )}
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm font-bold text-primary">
                      ₹{(product.unit_price / 100).toFixed(2)}
                    </span>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                      In Stock: {product.stock_on_hand}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Call to Action */}
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 text-center">
          <p className="text-sm font-medium mb-2">Need a specific medicine?</p>
          <Link
            to="/mega/medicine-search"
            className="text-primary font-semibold text-sm hover:underline"
          >
            Browse our complete catalog →
          </Link>
        </div>
      </div>
    </div>
  );
}
