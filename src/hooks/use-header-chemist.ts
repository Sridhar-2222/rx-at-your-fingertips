import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/hooks/use-session";
import { chemistCodes, headerChemist, type MyChemist } from "@/lib/chemist-code";

/** The chemist whose name the signed-in customer's header carries (null: none added, code stopped, or not switched on). */
export function useHeaderChemist(): MyChemist | null {
  const { session, ready } = useSession();
  const userId = session?.user.id;
  const q = useQuery({
    queryKey: ["cc-mine", userId], enabled: ready && !!userId,
    queryFn: () => chemistCodes.mine(), retry: false, staleTime: 10 * 60_000,
  });
  return userId && !q.error ? headerChemist(q.data) : null;
}
