import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { HelpLink } from "@/components/help-link";
import { VaultShop } from "@/components/vault-shop";
import { useLang } from "@/lib/i18n";
import { InvoiceForm } from "@/components/vault-invoice-form";
import { BillScan } from "@/components/bill-scan";

export const Route = createFileRoute("/_authenticated/gst-purchase")({
  head: () => ({
    meta: [
      { title: "Purchase bill — Rx Fingertip" },
      { name: "description", content: "Add a supplier's GST bill to the books, from a photo or typed." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GstPurchasePage,
});

const title = { en: "Purchase bill", te: "కొనుగోలు బిల్లు" };

/** Supplier GST bills into the Vault books (owner, 9 Nov 2026): photo read by free Gemma, checked, then posted. */
function GstPurchasePage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <BackHome />
          <HelpLink />
        </div>
        <h1 className="text-3xl font-bold text-primary">{t(title)}</h1>
        <VaultShop>
          {(shop, book) => (
            <>
              <BillScan shop={shop} book={book} />
              <InvoiceForm key={book.bookId} shop={shop} book={book} kind="purchase" />
            </>
          )}
        </VaultShop>
      </div>
    </SiteShell>
  );
}
