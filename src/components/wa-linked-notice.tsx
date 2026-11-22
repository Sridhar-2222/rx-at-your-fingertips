import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { isRecentLink, maskNumber, waLinkUi as w } from "@/lib/wa-link-content";

/**
 * Home-screen notice for a WhatsApp link made in the last few days, so a link the person
 * did not make (e.g. a code they were tricked into sharing) is noticed and can be undone.
 * Reads only the person's own wa_links row (RLS). Shows nothing when not linked, on error,
 * or once the link is older than RECENT_LINK_DAYS.
 */
export function WaLinkedNotice({ userId }: { userId: string }) {
  const { t } = useLang();
  const key = `rxf-wa-link-ok-${userId}`;
  const [ok, setOk] = useState(() => { try { return localStorage.getItem(key); } catch { return null; } });
  const q = useQuery({
    queryKey: ["wa-link", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wa_links")
        .select("wa_number, linked_at")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  // "Yes, it's me" hides the notice for this link on this phone; a new link (other time) shows it again.
  if (!q.data || !isRecentLink(q.data.linked_at) || ok === q.data.linked_at) return null;
  const confirm = () => { try { localStorage.setItem(key, q.data!.linked_at); } catch { /* shows again next time */ } setOk(q.data!.linked_at); };
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-2xl border-2 border-accent bg-accent/15 p-3"
    >
      <MessageCircle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div className="min-w-0 space-y-1">
        <p className="font-semibold">
          {t(w.recentLinked)}: <b className="tabular-nums">{maskNumber(q.data.wa_number)}</b>
        </p>
        <p className="text-sm">{t(w.notYou)}</p>
        <Link
          to="/whatsapp-link"
          className="inline-flex min-h-12 items-center font-semibold text-primary underline"
        >
          {t(w.manage)} →
        </Link>
        <button type="button" onClick={confirm} className="ml-3 inline-flex min-h-12 items-center rounded-lg border-2 border-primary px-3 font-semibold text-primary">
          {t({ en: "Yes, it's me", te: "అవును, నేనే" })}
        </button>
      </div>
    </div>
  );
}
