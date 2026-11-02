import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MessageSquare, Phone, Star } from "lucide-react";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import {
  ciUi as ui, INQUIRY_TOPICS, inquiryErrText, inquiryPayload, inquiryServerErr, topicText, validateInquiry,
  type InquiryErr, type InquiryForm, type InquiryTopic,
} from "@/lib/care-inquiries";

type Inquiry = {
  id: string; profile_id: string; sender_id: string; kind: string; topic: string; message: string; contact: string | null;
  rating: number | null; status: string; reply: string | null; replied_at: string | null; created_at: string;
};
const COLS = "id, profile_id, sender_id, kind, topic, message, contact, rating, status, reply, replied_at, created_at";
const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
const btn = "min-h-12 rounded-lg bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60";
const outline = "min-h-11 rounded-lg border-2 border-primary px-3 font-bold text-primary disabled:opacity-60";
const topicLabel = (t: (x: { en: string; te: string }) => string, topic: string) =>
  t(topicText[topic as InquiryTopic] ?? topicText.other);

/** Button + form on a profile card. Signed-out visitors get a sign-in link that returns here. */
export function AskProfile({ profileId, signedIn, own }: { profileId: string; signedIn: boolean; own: boolean }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<InquiryForm>({ kind: "question", topic: "appointment", message: "", contact: "", rating: null });
  const [bad, setBad] = useState<InquiryErr | null>(null);
  const [err, setErr] = useState<{ en: string; te: string } | null>(null);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [sent, setSent] = useState(false);
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("send_care_inquiry", { p_id: requestId, p_profile: profileId, ...inquiryPayload(f) });
      if (error) throw error;
    },
    onSuccess: () => {
      setSent(true); setOpen(false); setRequestId(crypto.randomUUID());
      setF({ kind: "question", topic: "appointment", message: "", contact: "", rating: null });
      void qc.invalidateQueries({ queryKey: ["care-inquiries-mine"] });
    },
    onError: (e) => setErr(inquiryServerErr((e as { message?: string })?.message ?? "")),
  });
  if (own) return null;
  if (!signedIn) {
    return (
      <Link to="/auth" search={{ next: "/doctors" }} className={`mt-3 inline-flex items-center gap-2 ${outline}`}>
        <MessageSquare aria-hidden size={18} />{t(ui.signIn)}
      </Link>
    );
  }
  const submit = (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    const v = validateInquiry(f); setBad(v);
    if (!v) send.mutate();
  };
  if (!open) {
    return (
      <div className="mt-3 space-y-1">
        <button type="button" onClick={() => { setOpen(true); setSent(false); }} className={`inline-flex items-center gap-2 ${outline}`}>
          <MessageSquare aria-hidden size={18} />{t(ui.ask)}
        </button>
        {sent && <p role="status" className="text-sm font-semibold text-primary">✓ {t(ui.sent)}</p>}
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-2 rounded-lg border-2 border-accent p-3">
      <div className="grid grid-cols-2 gap-2">
        {(["question", "feedback"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k, rating: k === "feedback" ? f.rating : null, topic: k === "feedback" ? "service" : f.topic })}
            className={`min-h-12 rounded-lg border-2 border-primary font-bold ${f.kind === k ? "bg-primary text-primary-foreground" : "text-primary"}`}>{t(ui[k])}</button>
        ))}
      </div>
      <label className="block space-y-1"><span className="text-sm font-semibold">{t(ui.topic)}</span>
        <select className={input} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value as InquiryTopic })}>
          {INQUIRY_TOPICS.map((k) => <option key={k} value={k}>{t(topicText[k])}</option>)}
        </select>
      </label>
      {f.kind === "feedback" && (
        <fieldset className="space-y-1">
          <legend className="text-sm font-semibold">{t(ui.rating)}</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} ${t(ui.stars)}`} aria-pressed={f.rating === n} onClick={() => setF({ ...f, rating: n })}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-input">
                <Star aria-hidden size={22} className={f.rating && n <= f.rating ? "fill-accent text-accent-foreground" : "text-muted-foreground"} />
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <label className="block space-y-1"><span className="text-sm font-semibold">{t(ui.message)}</span>
        <textarea rows={3} maxLength={1000} className={`${input} py-2`} value={f.message} aria-invalid={bad === "message"} onChange={(e) => setF({ ...f, message: e.target.value })} />
      </label>
      <label className="block space-y-1"><span className="text-sm font-semibold">{t(ui.contact)}</span>
        <input inputMode="tel" maxLength={20} className={input} value={f.contact} aria-invalid={bad === "contact"} onChange={(e) => setF({ ...f, contact: e.target.value })} />
      </label>
      <p className="text-xs text-muted-foreground">{t(ui.contactNote)} {t(ui.privacy)}</p>
      {bad && <p role="alert" className="text-sm font-semibold text-destructive">{t(inquiryErrText[bad])}</p>}
      {err && <p role="alert" className="text-sm font-semibold text-destructive">{t(err)}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={send.isPending}>{t(send.isPending ? ui.sending : ui.send)}</button>
        <button type="button" className={outline} onClick={() => setOpen(false)}>{t(ui.cancel)}</button>
      </div>
    </form>
  );
}

function Status({ i }: { i: Inquiry }) {
  const { t } = useLang();
  const label = i.status === "closed" ? ui.closed : i.reply ? ui.replied : ui.waiting;
  return <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold">{t(label)}</span>;
}
function Stars({ n }: { n: number }) {
  const { t } = useLang();
  return <span className="text-sm font-bold" aria-label={`${n} ${t(ui.stars)}`}>{"★".repeat(n)}{"☆".repeat(5 - n)}</span>;
}

/** The signed-in person's own questions/feedback with any replies. */
export function MyInquiries({ userId, names }: { userId: string; names: Record<string, string> }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["care-inquiries-mine", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("care_inquiries").select(COLS).eq("sender_id", userId).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as Inquiry[];
    },
  });
  const close = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("close_care_inquiry", { p_id: id }); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["care-inquiries-mine", userId] }),
  });
  if (!q.data?.length) return null;
  return (
    <section className="space-y-2 rounded-2xl border-2 bg-card p-4">
      <h2 className="text-xl font-bold">{t(ui.mine)}</h2>
      <ul className="space-y-3">
        {q.data.map((i) => (
          <li key={i.id} className="space-y-1 rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="min-w-0 break-words">{t(ui.to)}: {names[i.profile_id] ?? "—"}</b><Status i={i} />
            </div>
            <p className="text-xs text-muted-foreground">{topicLabel(t, i.topic)} · {new Date(i.created_at).toLocaleString()}</p>
            {i.rating && <Stars n={i.rating} />}
            <p className="whitespace-pre-line break-words">{i.message}</p>
            {i.reply && <p className="whitespace-pre-line break-words rounded-lg bg-muted p-2"><b>{t(ui.replied)}:</b> {i.reply}</p>}
            {i.status !== "closed" && (
              <button type="button" disabled={close.isPending} onClick={() => close.mutate(i.id)} className={outline}>{t(ui.close)}</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Inbox for the owner of one or more doctor/hospital profiles. */
export function ProfileInbox({ profileIds, names }: { profileIds: string[]; names: Record<string, string> }) {
  const { t } = useLang();
  const q = useQuery({
    queryKey: ["care-inquiries-inbox", profileIds],
    enabled: profileIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("care_inquiries").select(COLS).in("profile_id", profileIds).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as Inquiry[];
    },
  });
  if (!profileIds.length) return null;
  return (
    <section className="space-y-2 rounded-2xl border-2 border-primary bg-card p-4">
      <h2 className="text-xl font-bold">{t(ui.inbox)}</h2>
      {q.data?.length === 0 && <p className="text-sm">{t(ui.inboxEmpty)}</p>}
      <ul className="space-y-3">{q.data?.map((i) => <InboxItem key={i.id} i={i} profileName={names[i.profile_id] ?? ""} />)}</ul>
    </section>
  );
}

function InboxItem({ i, profileName }: { i: Inquiry; profileName: string }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [err, setErr] = useState(false);
  const reply = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc("reply_care_inquiry", { p_id: i.id, p_reply: text.trim() }); if (error) throw error; },
    onSuccess: () => { setText(""); void qc.invalidateQueries({ queryKey: ["care-inquiries-inbox"] }); },
    onError: () => setErr(true),
  });
  const close = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc("close_care_inquiry", { p_id: i.id }); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["care-inquiries-inbox"] }),
  });
  const tel = telHref(i.contact);
  return (
    <li className="space-y-1 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>{t(i.kind === "feedback" ? ui.feedback : ui.question)} · {topicLabel(t, i.topic)}</b><Status i={i} />
      </div>
      <p className="text-xs text-muted-foreground">{profileName} · {new Date(i.created_at).toLocaleString()}</p>
      {i.rating && <Stars n={i.rating} />}
      <p className="whitespace-pre-line break-words">{i.message}</p>
      {tel && <a href={tel} className="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline"><Phone aria-hidden size={16} />{t(ui.callBack)} {i.contact}</a>}
      {i.reply && <p className="whitespace-pre-line break-words rounded-lg bg-muted p-2"><b>{t(ui.replied)}:</b> {i.reply}</p>}
      {i.status !== "closed" && (
        <form onSubmit={(e) => { e.preventDefault(); setErr(false); if (text.trim()) reply.mutate(); }} className="space-y-2">
          <label className="block space-y-1"><span className="font-semibold">{t(ui.reply)}</span>
            <textarea rows={2} maxLength={1000} className={`${input} py-2`} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          {err && <p role="alert" className="font-semibold text-destructive">{t(ui.failed)}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={reply.isPending || !text.trim()}>{t(ui.sendReply)}</button>
            <button type="button" className={outline} disabled={close.isPending} onClick={() => close.mutate()}>{t(ui.close)}</button>
          </div>
        </form>
      )}
    </li>
  );
}

/** Average rating badge, shown only for profiles with at least 3 ratings (server enforced). */
export function useFeedbackSummary(profileIds: string[], enabled: boolean) {
  return useQuery({
    queryKey: ["care-feedback-summary", profileIds],
    enabled: enabled && profileIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("care_feedback_summary", { p_profiles: profileIds.slice(0, 500) });
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.profile_id, r])) as Record<string, { average: number; ratings: number }>;
    },
  });
}
