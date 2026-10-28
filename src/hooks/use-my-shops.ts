import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type MyShop = { business_id: string; role: string; businesses: { legal_name: string; kind: string } | null };

/** Businesses the signed-in person belongs to (RLS limits this to their own memberships). */
export function useMyShops() {
  return useQuery({
    queryKey: ["my-shops-kind"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_members").select("business_id, role, businesses(legal_name, kind)");
      if (error) throw error;
      return (data ?? []) as MyShop[];
    },
  });
}

export function ShopPicker({ list, value, onChange }: { list: MyShop[]; value: string; onChange: (v: string) => void }) {
  if (list.length < 2) return <p className="text-lg font-semibold">{list[0]?.businesses?.legal_name}</p>;
  return (
    <select aria-label="Shop" value={value} onChange={(e) => onChange(e.target.value)} className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3 font-semibold">
      {list.map((s) => <option key={s.business_id} value={s.business_id}>{s.businesses?.legal_name}</option>)}
    </select>
  );
}
