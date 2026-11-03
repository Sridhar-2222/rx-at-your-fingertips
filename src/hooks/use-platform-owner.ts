import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { showOwnerSwitch } from "@/lib/owner-module";
export function usePlatformOwner() {
  const { session, ready } = useSession();
  const userId = session?.user.id;
  const query = useQuery({
    queryKey: ["platform-owner", userId], enabled: ready && !!userId,
    queryFn: async () => { const { data, error } = await supabase.rpc("is_platform_owner"); if (error) throw error; return data; },
    retry: false, staleTime: 0,
  });
  return { isOwner: showOwnerSwitch(!!session, query.data, query.error), userId, checking: !!userId && query.isPending };
}