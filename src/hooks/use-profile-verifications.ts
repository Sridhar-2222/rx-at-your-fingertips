import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Public: when each listed profile was verified (the private note is not readable). */
export function useProfileVerifications(ids: string[]) {
  return useQuery({
    queryKey: ["care-verifications", ids.join(",")],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("care_profile_verifications")
        .select("profile_id, verified_at")
        .in("profile_id", ids);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((v) => [v.profile_id, v.verified_at])) as Record<
        string,
        string
      >;
    },
  });
}
