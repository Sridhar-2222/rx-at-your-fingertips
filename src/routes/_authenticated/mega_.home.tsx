// Mega Pharmacy Home Screen Route
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MegaHome } from "@/components/mega/mega-home";
import { useAuth } from "@/components/auth-context";
import { Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/mega_/home")({
  component: MegaHomeRoute,
});

function MegaHomeRoute() {
  const auth = useAuth();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get business ID from localStorage or query param
    const stored = localStorage.getItem("mega_business_id");
    if (stored) {
      setBusinessId(stored);
    }
    setLoading(false);
  }, []);

  if (!auth.user) {
    return <Navigate to="/auth" />;
  }

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  }

  if (!businessId) {
    return <Navigate to="/mega/select-pharmacy" />;
  }

  return <MegaHome userId={auth.user.id} businessId={businessId} />;
}
