import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PatientAudioMessage } from "@/components/patient-audio-message";
import { PatientLocationShare } from "@/components/patient-location-share";
import { LoadFailed, Loading } from "@/components/net-status";
import { useLang } from "@/lib/i18n";
import { audioUi } from "@/lib/patient-audio-content";
import { supabase } from "@/integrations/supabase/client";

export function PatientCommunication({ userId }: { userId: string }) {
  const shops = useQuery({ queryKey: ["patient-communication-shops", userId], enabled: userId !== "pending", queryFn: async () => { const { data, error } = await supabase.rpc("list_my_shops"); if (error) throw error; return data ?? []; } });
  if (shops.isLoading) return <Loading />;
  if (shops.error) return <LoadFailed onRetry={() => shops.refetch()} />;
  const active = (shops.data ?? []).filter(s => s.status === "active");
  const scope = active.map(s => `${s.business_id}:${s.shop_name}`).join("|");
  return <CommunicationPanels key={`${userId}:${scope}`} shops={active} />;
}
function CommunicationPanels({ shops }: { shops: { business_id: string; shop_name: string; status: string }[] }) {
  const { t } = useLang(); const [panel, setPanel] = useState<"audio" | "hospital" | "location" | null>(null);
  const [biz, setBiz] = useState(shops[0]?.business_id ?? "");
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2"><Button aria-expanded={panel === "audio"} variant="outline" onClick={() => setPanel(panel === "audio" ? null : "audio")} className="h-auto min-h-16 whitespace-normal px-2 py-3 text-base font-bold"><Mic />{t(audioUi.voice)}</Button><Button aria-expanded={panel === "hospital"} variant="outline" onClick={() => setPanel(panel === "hospital" ? null : "hospital")} className="h-auto min-h-16 whitespace-normal px-2 py-3 text-base font-bold"><Mic />{t(audioUi.voiceHospital)}</Button><Button aria-expanded={panel === "location"} variant="outline" onClick={() => setPanel(panel === "location" ? null : "location")} className="h-auto min-h-16 whitespace-normal px-2 py-3 text-base font-bold"><MapPin />{t(audioUi.location)}</Button></div>
    {panel === "audio" && <>{shops.length ? <label className="block font-semibold">{t(audioUi.recipient)}<select value={biz} onChange={e => setBiz(e.target.value)} className="min-h-12 w-full rounded-lg border border-input bg-background px-3">{shops.map(s => <option key={s.business_id} value={s.business_id}>{s.shop_name}</option>)}</select></label> : <p className="text-sm">{t(audioUi.noShop)}</p>}<PatientAudioMessage key={biz} /></>}
    {panel === "hospital" && <PatientAudioMessage key="hospital" to="hospital" />}
    {panel === "location" && <PatientLocationShare shops={shops} />}
  </div>;
}
