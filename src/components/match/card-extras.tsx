// After joining: photo (or firm logo), resume lines, "my words" and an optional experience certificate.
// Files go to the private bucket mx-files in the member's own folder; who may see them is decided by the database.
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { compressImage, PHOTO, DOCUMENT } from "@/lib/image-compress";
import { mx, type MxMember } from "@/lib/mx-data";
import { mxError, type MxPage } from "@/lib/mx";
import { UploadChoices } from "@/components/upload-choices";
import { bigBtn, card, Field, input, MxFileLink, MxPhoto, Note, SpeakButton } from "./ui";

export function CardExtras({ page, me, onDone }: { page: MxPage; me: MxMember; onDone: () => void }) {
  const { t, lang } = useLang();
  const te = lang === "te";
  const worker = me.side === "b";
  const [f, setF] = useState({ experience: me.experience ?? "", qualification: me.qualification ?? "", languages: me.languages ?? "", words: me.words ?? "" });
  const [busy, setBusy] = useState<"" | "photo" | "cert" | "save">("");
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));

  async function upload(kind: "photo" | "cert", files: File[]) {
    const file = files[0];
    if (!file) return;
    const okType = file.type.startsWith("image/") || (kind === "cert" && file.type === "application/pdf");
    if (!okType) return setMsg({ text: t({ en: "Use a photo (or a PDF for the certificate).", te: "ఫోటో వాడండి (సర్టిఫికెట్ కోసం PDF కూడా)." }), bad: true });
    setBusy(kind); setMsg(null);
    try {
      const ready = file.type.startsWith("image/") ? await compressImage(file, kind === "photo" ? PHOTO : DOCUMENT) : file;
      if (ready.size > 10 * 1024 * 1024) throw new Error(t({ en: "File is over 10 MB.", te: "ఫైల్ 10 MB కంటే పెద్దది." }));
      const path = await mx.uploadFile(page.id, me.id, kind, ready);
      await mx.updateCard(page.id, kind === "photo" ? { photo_path: path } : { cert_path: path });
      setMsg({ text: t({ en: "Saved.", te: "సేవ్ అయింది." }), bad: false });
      onDone();
    } catch (e) { setMsg({ text: mxError((e as Error).message, te) === mxError("", te) ? (e as Error).message : mxError((e as Error).message, te), bad: true }); }
    setBusy("");
  }
  async function save() {
    setBusy("save"); setMsg(null);
    try {
      await mx.updateCard(page.id, worker ? f : { words: f.words });
      setMsg({ text: t({ en: "Saved.", te: "సేవ్ అయింది." }), bad: false });
      onDone();
    } catch (e) { setMsg({ text: mxError((e as Error).message, te), bad: true }); }
    setBusy("");
  }

  return (
    <section className={card}>
      <div className="flex items-center gap-3">
        <MxPhoto path={me.photo_path} name={me.name} size={72} />
        <div>
          <p className="text-lg font-bold">{me.name}</p>
          {me.code && <p className="text-sm text-muted-foreground">{t({ en: "Your code", te: "మీ కోడ్" })}: <b>{me.code}</b></p>}
        </div>
      </div>
      <Field label={worker ? t({ en: "My photo", te: "నా ఫోటో" }) : t({ en: "Firm logo or photo", te: "సంస్థ లోగో లేదా ఫోటో" })}>
        <UploadChoices showHint={false} disabled={busy !== ""} onFiles={(fs) => void upload("photo", fs)} />
      </Field>
      {worker && <>
        <Field label={t({ en: "Experience", te: "అనుభవం" })}><input className={input} value={f.experience} maxLength={200} placeholder={t({ en: "3 years, ICU", te: "3 సంవత్సరాలు, ICU" })} onChange={(e) => set("experience", e.target.value)} /></Field>
        <Field label={t({ en: "Qualification", te: "అర్హత" })}><input className={input} value={f.qualification} maxLength={120} placeholder="B.Pharm" onChange={(e) => set("qualification", e.target.value)} /></Field>
        <Field label={t({ en: "Languages", te: "భాషలు" })}><input className={input} value={f.languages} maxLength={80} placeholder={t({ en: "Telugu, English", te: "తెలుగు, ఇంగ్లీష్" })} onChange={(e) => set("languages", e.target.value)} /></Field>
      </>}
      <Field label={worker ? t({ en: "My words (about me, in my own words)", te: "నా మాటలు (నా గురించి, నా మాటల్లో)" }) : t({ en: "About the firm (optional)", te: "సంస్థ గురించి (ఐచ్ఛికం)" })}>
        <textarea className={`${input} min-h-24 py-2`} value={f.words} maxLength={1000} onChange={(e) => set("words", e.target.value)} />
      </Field>
      <SpeakButton long label={t({ en: "🎤 Say it in your own words", te: "🎤 మీ మాటల్లో చెప్పండి" })} onHeard={(h) => set("words", `${f.words} ${h}`.trim().slice(0, 1000))} />
      <button type="button" className={bigBtn} disabled={busy !== ""} onClick={save}>{busy === "save" ? "…" : t({ en: "Save", te: "సేవ్ చేయండి" })}</button>
      {worker && (
        <Field label={t({ en: "Experience certificate (optional, photo or PDF)", te: "అనుభవ సర్టిఫికెట్ (ఐచ్ఛికం, ఫోటో లేదా PDF)" })}>
          {me.cert_path && <MxFileLink path={me.cert_path} label={t({ en: "View my certificate", te: "నా సర్టిఫికెట్ చూడండి" })} />}
          <UploadChoices showHint={false} disabled={busy !== ""} onFiles={(fs) => void upload("cert", fs)} />
        </Field>
      )}
      {busy && busy !== "save" && <p className="text-sm">{t({ en: "Uploading…", te: "అప్‌లోడ్ అవుతోంది…" })}</p>}
      {msg && <Note bad={msg.bad}>{msg.text}</Note>}
    </section>
  );
}
