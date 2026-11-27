// Join a Match page or change my card: pick a side, then say one sentence (name, work, area, phone) or type.
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { mx, type MxMember } from "@/lib/mx-data";
import { mxError, parseProfileSpeech, sideLabel, validPhone, type MxPage, type Side } from "@/lib/mx";
import { bigBtn, card, Field, input, Note, RoleInput, SpeakButton } from "./ui";

export function JoinCard({ page, me, initialSide, onDone }: { page: MxPage; me: MxMember | null; initialSide?: Side | undefined; onDone: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const [side, setSide] = useState<Side | null>(me?.side ?? initialSide ?? null);
  const [f, setF] = useState({ name: me?.name ?? "", about: me?.about ?? "", category: me?.category ?? "", area: me?.area ?? page.area ?? "", phone: me?.phone ?? "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));

  function heard(s: string) {
    const r = parseProfileSpeech(s, page.categories, page.area ? [page.area] : []);
    setF((o) => ({ name: r.name || o.name, about: r.about || o.about, category: r.category || o.category, area: r.area || o.area, phone: r.phone || o.phone }));
  }
  async function save() {
    if (!side) return;
    if (f.name.trim().length < 2) return setMsg({ text: t({ en: "Please give your name.", te: "మీ పేరు ఇవ్వండి." }), bad: true });
    if (!validPhone(f.phone)) return setMsg({ text: t({ en: "Please give a phone number.", te: "ఫోన్ నంబర్ ఇవ్వండి." }), bad: true });
    setBusy(true); setMsg(null);
    try {
      const r = await mx.join(page.word, side, f);
      setMsg({ text: r.status === "waiting"
        ? t({ en: "Saved. The page operator will approve you soon.", te: "సేవ్ అయింది. నిర్వాహకులు త్వరలో అనుమతిస్తారు." })
        : t({ en: "Saved. You are on the page.", te: "సేవ్ అయింది. మీరు పేజీలో ఉన్నారు." }), bad: false });
      onDone();
    } catch (e) { setMsg({ text: mxError(String((e as Error).message), te), bad: true }); }
    setBusy(false);
  }

  if (!side) return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t({ en: "Who are you?", te: "మీరు ఎవరు?" })}</h2>
      <div className="grid grid-cols-2 gap-3">
        {(["b", "a"] as Side[]).map((s) => (
          <button key={s} type="button" onClick={() => setSide(s)} className="min-h-24 rounded-2xl border-2 border-primary p-3 text-lg font-bold">
            {s === "b" ? "🙋 " : "🏢 "}{sideLabel(page, s, te)}
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <section className={card}>
      <h2 className="text-xl font-bold">{me ? t({ en: "My card", te: "నా కార్డ్" }) : t({ en: "Join as", te: "ఇలా చేరండి:" })} {sideLabel(page, side, te)}</h2>
      {me?.status === "waiting" && <Note>{t({ en: "Waiting for the operator to approve.", te: "నిర్వాహకుల అనుమతి కోసం వేచి ఉంది." })}</Note>}
      <SpeakButton long label={side === "b"
        ? t({ en: "🎤 Say: name, work, experience, area, phone", te: "🎤 చెప్పండి: పేరు, పని, అనుభవం, ఊరు, ఫోన్" })
        : t({ en: "🎤 Say: hospital/clinic name, area, phone", te: "🎤 చెప్పండి: ఆసుపత్రి పేరు, ఊరు, ఫోన్" })} onHeard={heard} />
      <Field label={t({ en: "Name", te: "పేరు" })}><input className={input} value={f.name} maxLength={60} onChange={(e) => set("name", e.target.value)} /></Field>
      <Field label={side === "b" ? t({ en: "My work / role", te: "నా పని / పాత్ర" }) : t({ en: "Type (optional)", te: "రకం (ఐచ్ఛికం)" })}>
        <RoleInput value={f.category} roles={page.categories} onChange={(v) => set("category", v)} />
      </Field>
      <Field label={side === "b" ? t({ en: "About me (experience, shifts, languages)", te: "నా గురించి (అనుభవం, షిఫ్టులు, భాషలు)" }) : t({ en: "About (address, what you do)", te: "వివరాలు (చిరునామా, ఏం చేస్తారు)" })}>
        <textarea className={`${input} min-h-20 py-2`} value={f.about} maxLength={500} onChange={(e) => set("about", e.target.value)} />
      </Field>
      <Field label={t({ en: "Area / town", te: "ప్రాంతం / ఊరు" })}><input className={input} value={f.area} maxLength={60} onChange={(e) => set("area", e.target.value)} /></Field>
      <Field label={t({ en: "Phone", te: "ఫోన్" })}><input className={input} value={f.phone} inputMode="tel" maxLength={20} onChange={(e) => set("phone", e.target.value)} /></Field>
      <p className="text-sm text-muted-foreground">{side === "b"
        ? t({ en: "Your phone is shown only to employers you apply to.", te: "మీరు దరఖాస్తు చేసిన యజమానులకే మీ ఫోన్ కనిపిస్తుంది." })
        : t({ en: "Your phone is shown only to people you shortlist.", te: "మీరు ఎంపిక చేసినవారికే మీ ఫోన్ కనిపిస్తుంది." })}</p>
      <button type="button" className={bigBtn} disabled={busy} onClick={save}>{busy ? "…" : t({ en: "Save", te: "సేవ్ చేయండి" })}</button>
      {!me && <button type="button" className="w-full text-sm underline" onClick={() => setSide(null)}>{t({ en: "← Change", te: "← మార్చండి" })}</button>}
      {msg && <Note bad={msg.bad}>{msg.text}</Note>}
    </section>
  );
}
