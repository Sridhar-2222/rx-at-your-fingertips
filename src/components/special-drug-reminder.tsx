import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { LoadFailed } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { loadOpenPurchases, stampReminders } from "@/lib/special-drug-data";
import { reminderDue } from "@/lib/special-drugs";
import { specialReminderText, specialUi } from "@/lib/special-drug-content";
import { todayIst } from "@/lib/iso-date";
export function SpecialDrugReminder({ businessId, userId }: { businessId: string; userId: string }) {
  const { t } = useLang(); const [stampFailed, setStampFailed] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const query = useQuery({ queryKey: ["special-open", userId, businessId], queryFn: () => loadOpenPurchases(businessId) });
  const due = !!query.data && reminderDue(query.data, now);
  const sent = useRef("");
  useEffect(() => {
    if (!due || !query.data) return;
    const key = `${businessId}:${todayIst(now)}:${query.data.map((r) => r.id).join(",")}`;
    if (sent.current === key) return;
    sent.current = key;
    void stampReminders(query.data, businessId, now).catch(() => setStampFailed(true));
  }, [due, query.data, businessId, now]);
  if (query.error) return <LoadFailed onRetry={() => query.refetch()} />;
  if (!due || !query.data) return null;
  return <aside role="status" className="space-y-2 rounded-lg border-2 border-accent bg-accent/15 p-4">
    <p className="text-lg font-bold">{t(specialReminderText(query.data.length))}</p>
    <p className="text-sm">{t(specialUi.manual)}</p>
    <Button asChild className="min-h-12 h-auto whitespace-normal"><Link to="/special-drugs">{t(specialUi.subtitle)}</Link></Button>
    {stampFailed && <p className="text-sm" role="alert">{t(specialUi.reminderFailed)}</p>}
  </aside>;
}