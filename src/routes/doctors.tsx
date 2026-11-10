import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Phone } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Loading, LoadFailed } from "@/components/net-status";
import { BackHome } from "@/components/task-nav";
import { supabase } from "@/integrations/supabase/client";
import { useProfileVerifications } from "@/hooks/use-profile-verifications";
import { cvDate, cvUi } from "@/lib/care-verify";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { telHref } from "@/lib/modules";
import { c2, defaultProfileKind, doctorEmptyState, filterProfiles, showsProfileEditor, profileErrText, validateProfile, type ProfileErr, type ProfileForm } from "@/lib/core2";

export const Route = createFileRoute("/doctors")({
  validateSearch: (s: Record<string, unknown>): { edit?: "doctor" | "hospital" } =>
    s["edit"] === "doctor" || s["edit"] === "hospital" ? { edit: s["edit"] } : {},
  head: () => ({
    meta: [
      { title: "Doctors & hospital profiles — Rx Fingertip" },
      { name: "description", content: "Search self-managed doctor and hospital profiles by specialty and town. Profiles are not verified yet." },
      { property: "og:title", content: "Doctors & hospital profiles — Rx Fingertip" },
      { property: "og:description", content: "Doctor and hospital profiles in Telugu and English, marked Not verified." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DoctorsPage,
});

const input = "min-h-12 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3";
type Prof = { id: string; owner_id?: string; kind: "doctor" | "hospital"; name: string; specialty: string | null; town: string; district: string; phone: string | null; timings: string | null; about: string | null; emergency: boolean; insurance_desk: string | null; lab_pickup: string | null; published: boolean; verification_status: string; updated_at: string };
// Visitors cannot read owner_id (20261107030000), so the public list never asks for it; only "my profile" does.
const PUBLIC_COLS = "id, kind, name, specialty, town, district, phone, timings, about, emergency, insurance_desk, lab_pickup, published, verification_status, updated_at";
const COLS = "id, owner_id, kind, name, specialty, town, district, phone, timings, about, emergency, insurance_desk, lab_pickup, published, verification_status, updated_at";

function DoctorsPage() {
  const { t } = useLang();
  const { session } = useSession();
  const { edit } = Route.useSearch();
  const [q, setQ] = useState(""); const [district, setDistrict] = useState(""); const [kind, setKind] = useState("");
  const rows = useQuery({
    queryKey: ["care-profiles"],
    enabled: !edit,
    queryFn: async () => { const { data, error } = await supabase.from("care_profiles").select(PUBLIC_COLS).eq("published", true).order("name").limit(1000); if (error) throw error; return data as Prof[]; },
  });
  const all = rows.data ?? [];
  const districts = useMemo(() => [...new Set(all.map((r) => r.district))].sort(), [all]);
  const hits = filterProfiles(all, q, district).filter((r) => !kind || r.kind === kind);
  const ver = useProfileVerifications(all.map((r) => r.id));
  if (edit) return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(edit === "hospital"
          ? { en: "Let patients find my hospital", te: "మా ఆసుపత్రి వివరాలు చూపించండి" }
          : { en: "Let patients find me", te: "పేషెంట్లకు నా వివరాలు చూపించండి" })}</h1>
        {session ? <MyProfile key={session.user.id + edit} userId={session.user.id} fixedKind={edit} /> :
          <Link to="/auth" search={{ next: "/doctors" }} className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary">{t(c2.manage)}</Link>}
      </div>
    </SiteShell>
  );
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <BackHome />
        <h1 className="text-3xl font-bold text-primary">{t(c2.docTitle)}</h1>
        <p role="note" className="rounded-xl border-2 border-accent bg-accent/15 p-3 text-sm font-semibold">{t(c2.docIntro)}</p>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(c2.search)} aria-label={t(c2.search)} className={input} />
        <div className="grid grid-cols-2 gap-2">
          <select aria-label={t(c2.district)} className={input} value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">{t(c2.district)}: {t(c2.all)}</option>{districts.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select aria-label={t(c2.kindFilter)} className={input} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">{t(c2.all)}</option><option value="doctor">{t(c2.doctor)}</option><option value="hospital">{t(c2.hospital)}</option>
          </select>
        </div>
        {rows.isLoading && <Loading />}
        {rows.error && <LoadFailed onRetry={() => rows.refetch()} />}
        {rows.data && doctorEmptyState(all.length, hits.length) === "none_yet" && (
          <section role="status" className="space-y-3 rounded-xl border-2 border-primary/30 bg-card p-4">
            <h2 className="text-lg font-bold text-primary">{t(c2.noneYetTitle)}</h2>
            <p>{t(c2.noneYetBody)}</p>
            <Link to="/directory" className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground">{t(c2.openHospitals)}</Link>
          </section>
        )}
        {rows.data && doctorEmptyState(all.length, hits.length) === "no_match" && (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-muted p-4">
            <p>{t(c2.noMatch)}</p>
            <button type="button" onClick={() => { setQ(""); setDistrict(""); setKind(""); }} className="min-h-11 rounded-lg border-2 border-primary px-4 font-semibold text-primary">{t(c2.clearSearch)}</button>
          </div>
        )}
        <ul className="space-y-3">{hits.map((r) => <Card key={r.id} r={r} verifiedAt={ver.data?.[r.id] ?? null} />)}</ul>
        {doctorEmptyState(all.length, hits.length) !== "none_yet" && <p className="text-sm"><Link to="/directory" className="font-semibold text-primary underline">{t({ en: "Also see the Telangana hospital list", te: "తెలంగాణ ఆసుపత్రుల జాబితా కూడా చూడండి" })}</Link></p>}
        {session ? <MyProfile userId={session.user.id} /> : (
          <Link to="/auth" search={{ next: "/doctors" }} className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary">{t(c2.manage)}</Link>
        )}
      </div>
    </SiteShell>
  );
}

function Card({ r, verifiedAt }: { r: Prof; verifiedAt: string | null }) {
  const { t } = useLang();
  const tel = telHref(r.phone);
  return (
    <li className="rounded-2xl border-2 bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-lg font-bold">{r.name}</h2>
        {verifiedAt
          ? <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground" data-testid="verified-badge">✓ {t(cvUi.verified)} {cvDate(verifiedAt!)}</span>
          : <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold">{t(c2.unverified)}</span>}
      </div>
      <p className="text-sm text-muted-foreground">{[t(r.kind === "doctor" ? c2.doctor : c2.hospital), r.specialty, r.town, r.district].filter(Boolean).join(" · ")}</p>
      {r.emergency && <p className="mt-1 text-sm font-bold text-destructive">{t(c2.emergency)}</p>}
      {r.timings && <p className="mt-1 text-sm"><b>{t(c2.timings)}:</b> {r.timings}</p>}
      {r.insurance_desk && <p className="mt-1 text-sm break-words"><b>{t(c2.insurance)}:</b> {r.insurance_desk}</p>}
      {r.lab_pickup && <p className="mt-1 text-sm break-words"><b>{t(c2.lab)}:</b> {r.lab_pickup}</p>}
      {r.about && <p className="mt-1 whitespace-pre-line break-words text-sm">{r.about}</p>}
      {tel && <a href={tel} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 font-bold text-accent-foreground"><Phone className="h-4 w-4" aria-hidden /> {t(c2.call)} {r.phone}</a>}
    </li>
  );
}

const blank: ProfileForm = { kind: "doctor", name: "", specialty: "", town: "", district: "", phone: "", timings: "", about: "", emergency: false, insurance_desk: "", lab_pickup: "" };

function MyProfile({ userId, fixedKind }: { userId: string; fixedKind?: "doctor" | "hospital" | undefined }) {
  const { t } = useLang();
  const mine = useQuery({ queryKey: ["care-mine", userId], queryFn: async () => { const { data, error } = await supabase.from("care_profiles").select(COLS).eq("owner_id", userId); if (error) throw error; return data as Prof[]; } });
  const acct = useQuery({ queryKey: ["account-type", userId], queryFn: async () => { const { data, error } = await supabase.from("profiles").select("account_type").eq("user_id", userId).maybeSingle(); if (error) throw error; return (data?.account_type ?? null) as string | null; } });
  if (mine.isLoading || acct.isLoading) return <Loading />;
  if (mine.error || acct.error) return <LoadFailed onRetry={() => { void mine.refetch(); void acct.refetch(); }} />;
  if (!showsProfileEditor(acct.data, mine.data?.length ?? 0)) return fixedKind
    ? <p role="status">{t({ en: "A doctor or hospital account is needed to manage a public profile.", te: "పబ్లిక్ వివరాలను మార్చడానికి డాక్టర్ లేదా ఆసుపత్రి ఖాతా అవసరం." })}</p> : null;
  return <ProfileEditor userId={userId} mine={mine.data ?? []} startKind={fixedKind ?? defaultProfileKind(acct.data)} fixedKind={fixedKind} />;
}

function ProfileEditor({ userId, mine, startKind, fixedKind }: { userId: string; mine: Prof[]; startKind: "doctor" | "hospital"; fixedKind?: "doctor" | "hospital" | undefined }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [kind, setKind] = useState<"doctor" | "hospital">(startKind);
  const existing = mine.find((p) => p.kind === kind);
  const [f, setF] = useState<ProfileForm>(blank); const [pub, setPub] = useState(false);
  const [preview, setPreview] = useState(false);
  const [err, setErr] = useState<ProfileErr | "server" | null>(null); const [ok, setOk] = useState(false);
  useEffect(() => {
    const e = existing;
    setF(e ? { kind, name: e.name, specialty: e.specialty ?? "", town: e.town, district: e.district, phone: e.phone ?? "", timings: e.timings ?? "", about: e.about ?? "", emergency: e.emergency, insurance_desk: e.insurance_desk ?? "", lab_pickup: e.lab_pickup ?? "" } : { ...blank, kind });
    setPub(e?.published ?? false);
  }, [existing, kind]);
  const save = useMutation({
    mutationFn: async () => {
      const n = (s: string) => s.trim() || null;
      const row = { name: f.name.trim(), specialty: n(f.specialty), town: f.town.trim(), district: f.district.trim(), phone: n(f.phone), timings: n(f.timings), about: n(f.about), emergency: f.emergency, insurance_desk: n(f.insurance_desk), lab_pickup: n(f.lab_pickup), published: pub };
      const r = existing ? await supabase.from("care_profiles").update(row).eq("id", existing.id).select(COLS).single() : await supabase.from("care_profiles").insert({ ...row, kind, owner_id: userId }).select(COLS).single();
      if (r.error) throw r.error;
      if (!r.data) throw new Error("Profile was not saved");
    },
    onSuccess: () => { setOk(true); setPreview(true); qc.invalidateQueries({ queryKey: ["care-mine"] }); qc.invalidateQueries({ queryKey: ["care-profiles"] }); },
    onError: () => setErr("server"),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); setOk(false); const v = validateProfile(f); setErr(v); if (!v) save.mutate(); };
  const field = (k: keyof ProfileForm, label: { en: string; te: string }, area = false) => (
    <label className="block">{t(label)}
      {area ? <textarea rows={3} className={`${input} py-2`} value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        : <input className={input} value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}
    </label>
  );
  if (preview && ok) return (
    <section className="space-y-3 rounded-2xl border-2 bg-card p-4">
      <p role="status" className="font-bold text-primary">{t(c2.profileSaved)}</p>
      <p>{t(pub ? { en: "Visible to patients", te: "పేషెంట్లకు కనిపిస్తుంది" } : { en: "Private draft — only you can see it", te: "ప్రైవేట్ ముసాయిదా — మీకు మాత్రమే కనిపిస్తుంది" })}</p>
      <ul><Card r={{ ...f, id: existing?.id ?? "", published: pub, verification_status: "unverified", updated_at: "" }} verifiedAt={null} /></ul>
      <button type="button" onClick={() => { setPreview(false); setOk(false); }} className="min-h-12 w-full rounded-xl border-2 border-primary px-4 font-bold text-primary">{t({ en: "Change details", te: "వివరాలు మార్చండి" })}</button>
      <Link to="/doctors" search={{}} className="inline-flex min-h-12 items-center font-bold text-primary">{t({ en: "See public profiles", te: "పబ్లిక్ వివరాలు చూడండి" })}</Link>
    </section>
  );
  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border-2 bg-card p-4">
      <fieldset disabled={save.isPending} className="space-y-2">
      <h2 className="text-xl font-bold">{t(c2.myProfile)}</h2>
      <p className="text-sm">{t(c2.ownNote)}</p>
      {!fixedKind && <div className="grid grid-cols-2 gap-2">
        {(["doctor", "hospital"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-12 rounded-lg border-2 border-primary font-bold ${kind === k ? "bg-primary text-primary-foreground" : "text-primary"}`}>{t(c2[k])}</button>
        ))}
      </div>}
      {field("name", c2.name)}
      {!fixedKind && field("specialty", c2.specialty)}
      <div className="grid grid-cols-2 gap-2"><div className="min-w-0">{field("town", c2.town)}</div><div className="min-w-0">{field("district", c2.district)}</div></div>
      {field("phone", c2.phone)}{field("timings", c2.timings)}
      {!fixedKind && kind === "hospital" && <>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={f.emergency} onChange={(e) => setF({ ...f, emergency: e.target.checked })} />{t(c2.emergency)}</label>
        {field("insurance_desk", c2.insurance)}{field("lab_pickup", c2.lab)}
      </>}
      {!fixedKind && field("about", c2.about, true)}
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={pub} onChange={(e) => setPub(e.target.checked)} />{t(c2.published)}</label>
      {err && <p role="alert" className="text-destructive">{err === "server" ? t(c2.profileSaveFailed) : t(profileErrText[err])}</p>}
      {ok && <p role="status" className="font-bold text-primary">✓ {t(c2.profileSaved)}</p>}
      <button type="submit" disabled={save.isPending} className="min-h-12 w-full rounded-xl bg-accent font-bold text-accent-foreground disabled:opacity-60">{t(fixedKind ? { en: "Save and see my card", te: "సేవ్ చేసి నా కార్డు చూడండి" } : c2.saveProfile)}</button>
      </fieldset>
    </form>
  );
}
