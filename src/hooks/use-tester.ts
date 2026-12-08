import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";

/** Tester switch (issue #682 Stage 0.1): true only for a signed-in account in public.app_testers.
 *  `checking` stays true until that is known, so a hidden page does not flash the WhatsApp screen for a tester.
 *  Any error counts as "not a tester" (the safe answer: the page stays hidden). UI only; RLS is unchanged.
 *  The root component renders ABOVE <QueryClientProvider>, so the client must be passed in explicitly. */
export function useTester(enabled: boolean, queryClient: QueryClient) {
  const { session, ready } = useSession();
  const userId = session?.user.id;
  const query = useQuery({
    queryKey: ["am-i-tester", userId],
    enabled: enabled && ready && !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("am_i_tester" as never);
      if (error) throw error;
      return data === true;
    },
    retry: false,
    staleTime: 5 * 60_000,
  }, queryClient);
  const checking = enabled && (!ready || (!!userId && query.isPending));
  return { isTester: query.data === true, checking };
}
