// Mega Pharmacy Home Screen Route
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MegaHome } from "@/components/mega/mega-home";

export const Route = createFileRoute("/_authenticated/mega_/home")({
  component: MegaHomeRoute,
});

function MegaHomeRoute() {
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get user ID and business ID from localStorage
    const userStored = localStorage.getItem("mega_user_id");
    const businessStored = localStorage.getItem("mega_business_id");

    if (userStored) {
      setUserId(userStored);
    }
    if (businessStored) {
      setBusinessId(businessStored);
    }
    setLoading(false);
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
  }

  if (!userId || !businessId) {
    return <Navigate to="/mega/select-pharmacy" />;
  }

  return <MegaHome userId={userId} businessId={businessId} />;
}
