// /auto-live "Add people" (owner, 26 Nov 2026: "We have to keep on adding to Supabase every time" → "without you").
// Platform owner only (the database functions refuse everyone else). Adding a driver or customer also puts the number on
// the bot's reply list, and gives a ready WhatsApp message to forward.
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { addError, ago, customerInvite, driverInvite, peopleUi as u, phoneShow, waNumber, waSend, type Added, type Replies } from "@/lib/auto-live";

const errText = (e: unknown) => String((e as { message?: string })?.message ?? e);

function useRefresh() {
  const qc = useQueryClient();
  return () => { void qc.invalidateQueries({ queryKey: ["auto-live"] }); void qc.invalidateQueries({ queryKey: ["wa-replies"] }); };
}
async function allowReplies(phone: string, name: string) {
  const { error } = await supabase.rpc("wa_admin_reply_set", { p_number: phone, p_name: name, p_on: true });
  if (error) throw error;
}

/** The result card: the code and one tap to send the ready message from the owner's WhatsApp. */
function Ready({ added, text }: { added: Added; text: string }) {
  const { t } = useLang();
  return (
    <div className="space-y-2 rounded-2xl bg-green-50 p-3 text-green-950">
      <div className="font-bold">✅ {added.name} · {phoneShow(added.phone)}</div>
      {added.code && <div className="text-lg">{t(u.code)}: <b className="tracking-widest">{added.code}</b></div>}
      <a className="inline-block rounded-xl bg-green-700 px-4 py-2 font-bold text-white" href={waSend(added.phone, text)} target="_blank" rel="noreferrer">
        💬 {t(u.sendWa)}
      </a>
    </div>
  );
}

export function AutoPeople() {
  const { t } = useLang();
  const refresh = useRefresh();
  const [dName, setDName] = useState(""); const [dPhone, setDPhone] = useState(""); const [dAuto, setDAuto] = useState("");
  const [cName, setCName] = useState(""); const [cPhone, setCPhone] = useState(""); const [extra, setExtra] = useState("");
  const [eName, setEName] = useState("");

  const addDriver = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("auto_admin_add_driver", { p_name: dName, p_phone: dPhone, p_auto_number: dAuto });
      if (error) throw error;
      const a = data as unknown as Added;
      await allowReplies(a.phone, a.name);
      return a;
    },
    onSuccess: () => { setDName(""); setDPhone(""); setDAuto(""); refresh(); },
  });
  const addCustomer = useMutation({
    mutationFn: async (): Promise<Added> => {
      const n = cName.replace(/\s+/g, " ").trim();
      if (n.length < 2 || n.length > 40) throw new Error("bad_name");
      if (!/^91[6-9]\d{9}$/.test(waNumber(cPhone))) throw new Error("bad_phone");
      await allowReplies(cPhone, n);
      return { phone: waNumber(cPhone), name: n, code: "" };
    },
    onSuccess: () => { setCName(""); setCPhone(""); refresh(); },
  });
  const replies = useQuery({
    queryKey: ["wa-replies"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("wa_admin_replies");
      if (error) throw error;
      return data as unknown as Replies;
    },
  });
  const setReply = useMutation({
    mutationFn: async (v: { phone: string; name: string; on: boolean }) => {
      const { error } = await supabase.rpc("wa_admin_reply_set", { p_number: v.phone, p_name: v.name, p_on: v.on });
      if (error) throw error;
    },
    onSuccess: () => { setExtra(""); setEName(""); refresh(); },
  });
  const openAll = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase.rpc("wa_admin_open_all", { p_on: on });
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  const now = Date.now();
  const r = replies.data;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-primary">👥 {t(u.people)}</h2>

      <form className="space-y-2 rounded-2xl border p-3" onSubmit={(e) => { e.preventDefault(); addDriver.mutate(); }}>
        <div className="font-bold">🛺 {t(u.addDriver)}</div>
        <Input placeholder={t(u.name)} value={dName} onChange={(e) => setDName(e.target.value)} />
        <Input placeholder={t(u.phone)} inputMode="tel" value={dPhone} onChange={(e) => setDPhone(e.target.value)} />
        <Input placeholder={t(u.autoNo)} value={dAuto} onChange={(e) => setDAuto(e.target.value.toUpperCase())} />
        <Button type="submit" disabled={addDriver.isPending}>{t(u.add)}</Button>
        {addDriver.error && <div className="text-red-800">{t(addError(errText(addDriver.error)))}</div>}
        {addDriver.data && <Ready added={addDriver.data} text={driverInvite(addDriver.data.name, addDriver.data.phone, addDriver.data.code)} />}
      </form>

      <form className="space-y-2 rounded-2xl border p-3" onSubmit={(e) => { e.preventDefault(); addCustomer.mutate(); }}>
        <div className="font-bold">🙋 {t(u.addCustomer)}</div>
        <Input placeholder={t(u.name)} value={cName} onChange={(e) => setCName(e.target.value)} />
        <Input placeholder={t(u.phone)} inputMode="tel" value={cPhone} onChange={(e) => setCPhone(e.target.value)} />
        <Button type="submit" disabled={addCustomer.isPending}>{t(u.add)}</Button>
        {addCustomer.error && <div className="text-red-800">{t(addError(errText(addCustomer.error)))}</div>}
        {addCustomer.data && <Ready added={addCustomer.data} text={customerInvite(addCustomer.data.name)} />}
      </form>

      <div className="space-y-2 rounded-2xl border p-3">
        <div className="font-bold">💬 {t(u.replies)}</div>
        <div className="text-sm text-muted-foreground">{t(u.repliesNote)}</div>
        {r && (
          <label className={`flex items-center gap-2 rounded-xl p-2 font-bold ${r.open_all ? "bg-red-100 text-red-900" : "bg-muted"}`}>
            <input type="checkbox" className="h-5 w-5" checked={r.open_all} disabled={openAll.isPending}
              onChange={(e) => { const on = e.target.checked; if (!on || window.confirm(t(u.openAllAsk))) openAll.mutate(on); }} />
            {t(u.openAll)}: {t(r.open_all ? u.openAllOn : u.openAllOff)}
          </label>
        )}
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setReply.mutate({ phone: extra, name: eName, on: true }); }}>
          <Input className="w-36" placeholder={t(u.name)} value={eName} onChange={(e) => setEName(e.target.value)} />
          <Input className="w-40" placeholder={t(u.phone)} inputMode="tel" value={extra} onChange={(e) => setExtra(e.target.value)} />
          <Button type="submit" variant="outline" disabled={setReply.isPending}>{t(u.add)}</Button>
        </form>
        {setReply.error && <div className="text-red-800">{t(addError(errText(setReply.error)))}</div>}
        {r?.numbers.map((x) => (
          <div key={x.number} className="flex items-center justify-between gap-2 border-t pt-2">
            <span>
              <b>{x.name ?? "—"}</b> · {phoneShow(x.number)}
              <span className="text-sm text-muted-foreground"> · {x.last_message_at ? `${t(u.lastMsg)} ${ago(x.last_message_at, now)}` : t(u.never)}</span>
            </span>
            <Button size="sm" variant="outline" onClick={() => setReply.mutate({ phone: x.number, name: "", on: false })}>{t(u.remove)}</Button>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Buttons on a driver / app passenger card: show the join code (or a new one for a new phone), remove / bring back. */
export function PersonActions({ role, phone, name, active }: { role: "driver" | "passenger"; phone: string; name: string; active: boolean }) {
  const { t } = useLang();
  const refresh = useRefresh();
  const code = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("auto_admin_code", { p_role: role, p_phone: phone });
      if (error) throw error;
      return data as unknown as Added;
    },
  });
  const act = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase.rpc("auto_admin_active", { p_role: role, p_phone: phone, p_on: on });
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => code.mutate()} disabled={code.isPending}>🔑 {t(u.newCode)}</Button>
        <Button size="sm" variant="outline" onClick={() => act.mutate(!active)} disabled={act.isPending}>{t(active ? u.remove : u.back)}</Button>
      </div>
      {code.data && <Ready added={code.data} text={role === "driver" ? driverInvite(name, phone, code.data.code) : `${customerInvite(name)}\n\nFingertip ఆటో యాప్ కోడ్: *${code.data.code}*`} />}
    </div>
  );
}
