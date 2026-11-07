import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { asKind, kindText, vaultUi } from "@/lib/customer-vault";
import { Loading, LoadFailed } from "@/components/net-status";

/**
 * Customer side of the universal customer vault: files that the person's chemist shops, clinics, hospitals and
 * distributors keep for them (list_my_shop_files: own rows only). Folded until opened, so the page stays calm.
 * Files open through a 60-second private link; storage rules let only that customer and that business read them.
 */
export function MyBusinessFiles({ userId }: { userId: string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(false);
  const files = useQuery({
    queryKey: ["my-business-files", userId],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_my_shop_files");
      if (error) throw error;
      return data ?? [];
    },
  });
  async function openFile(path: string) {
    setMsg(false);
    const w = window.open("", "_blank");
    const { data } = await supabase.storage.from("shop-patient-files").createSignedUrl(path, 60);
    if (!data?.signedUrl) { w?.close(); setMsg(true); return; }
    if (w) { w.opener = null; w.location.href = data.signedUrl; } else window.location.href = data.signedUrl;
  }
  return (
    <details className="rounded-xl border-2 border-border p-3" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="min-h-12 cursor-pointer content-center font-semibold text-primary">{t(vaultUi.myTitle)}</summary>
      {open && (
        <div className="space-y-2 pt-2">
          {files.isPending && <Loading />}
          {files.error && <LoadFailed onRetry={() => void files.refetch()} />}
          {files.data && files.data.length === 0 && <p>{t(vaultUi.myNone)}</p>}
          {files.data && files.data.length > 0 && (
            <ul className="space-y-2">
              {files.data.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-secondary p-2">
                  <span className="min-w-0">
                    <span className="block break-words font-semibold">{f.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {f.shop_name} · {t(kindText[asKind(f.kind)])} · {new Date(f.doc_date ?? f.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </span>
                  <button type="button" onClick={() => void openFile(f.file_path)} className="min-h-11 rounded-lg bg-primary px-3 font-bold text-primary-foreground">
                    {t(vaultUi.open)}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {msg && <p role="alert" className="font-semibold text-destructive">{t(vaultUi.openFailed)}</p>}
        </div>
      )}
    </details>
  );
}
