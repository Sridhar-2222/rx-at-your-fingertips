import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Listing } from "@/lib/care-listings";

export const LISTING_COLS =
  "id, kind, name, district, town, address, phone, open_24x7, home_collection, services, timings, verification_status, verified_at, active";

export function useCareListings() {
  return useQuery({
    queryKey: ["care-listings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("care_listings")
        .select(LISTING_COLS)
        .order("name")
        .limit(3000);
      if (error) throw error;
      return (data ?? []) as Listing[];
    },
  });
}
