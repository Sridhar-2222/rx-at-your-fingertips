import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { HelpLink } from "@/components/help-link";
import { VaultShop } from "@/components/vault-shop";
import { useLang } from "@/lib/i18n";
import { vaultUi } from "@/lib/vault/vault-content";
import { InvoiceForm } from "@/components/vault-invoice-form";

export const Route = createFileRoute("/_authenticated/gst-invoice")({
  head: () => ({
    meta: [
      { title: "GST invoice — Rx Fingertip" },
      { name: "description", content: "Make a GST sale invoice with tax checks." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GstInvoicePage,
});

/** GST sale invoice in the Vault books of the person's shop (owner plan 8 Nov 2026: Sell → GST invoice). */
function GstInvoicePage() {
  const { t } = useLang();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <BackHome />
          <HelpLink />
        </div>
        <h1 className="text-3xl font-bold text-primary">{t(vaultUi.invoiceTitle)}</h1>
        <VaultShop>
          {(shop, book) => <InvoiceForm key={book.bookId} shop={shop} book={book} />}
        </VaultShop>
      </div>
    </SiteShell>
  );
}
