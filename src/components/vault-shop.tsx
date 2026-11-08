import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { NotMember } from "@/components/task-nav";
import { Loading, LoadFailed } from "@/components/net-status";
import { ShopPicker, useMyShops, type MyShop } from "@/hooks/use-my-shops";
import { openVaultBook, vaultErr, type VaultBook } from "@/lib/vault/vault-data";
import { vaultUi } from "@/lib/vault/vault-content";

/** Picks the person's shop, opens its Vault book, then renders the page with it (or a clear next step). */
export function VaultShop({
  children,
}: {
  children: (shop: MyShop, book: VaultBook) => ReactNode;
}) {
  const shops = useMyShops();
  const [picked, setPicked] = useState("");
  const list = shops.data ?? [];
  const shop = list.find((s) => s.business_id === picked) ?? list[0];
  const book = useQuery({
    queryKey: ["vault-book", shop?.business_id],
    enabled: !!shop,
    retry: false,
    queryFn: () => openVaultBook(shop!.business_id),
  });
  if (shops.isLoading || (shop && book.isLoading)) return <Loading />;
  if (shops.error) return <LoadFailed onRetry={() => shops.refetch()} />;
  if (!shop) return <NotMember message={vaultUi.noShop} />;
  if (book.error) {
    const e = vaultErr(String((book.error as Error).message));
    return e === "ownerFirst" ? (
      <NotMember message={vaultUi.ownerFirst} />
    ) : (
      <LoadFailed onRetry={() => book.refetch()} />
    );
  }
  return (
    <div className="space-y-5">
      <ShopPicker list={list} value={shop.business_id} onChange={setPicked} />
      {book.data && children(shop, book.data)}
    </div>
  );
}
