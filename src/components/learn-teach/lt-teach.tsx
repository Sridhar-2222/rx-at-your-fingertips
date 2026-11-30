// Teacher / sharer door: one card, announce, requests to me, learners looking, my announcements.
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mic, Phone, Trash2, X } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { compressImage, PHOTO } from "@/lib/image-compress";
import { OnlineAsk, useListen } from "@/components/speech-input";
import {
  AGE_BANDS,
  KIDS_PLEDGE,
  type AgeBand,
  announce,
  answer,
  asKind,
  cancel,
  codeOf,
  KINDS,
  kindInfo,
  linkOk,
  ltUi as u,
  mediaInfo,
  MODES,
  modeName,
  offer,
  phoneOk,
  POST_KINDS,
  postKindInfo,
  removePost,
  saveTeacher,
  splitSubjects,
  uploadMedia,
  waLink,
  wantsList,
  type Kind,
  type Mode,
  type My,
  type PostKind,
  type TeacherForm,
} from "@/lib/learn-teach";
import { area, Err, field, ghost, Panel, primary, problemOf } from "./lt-ui";

const chip = (on: boolean) =>
  `min-h-11 rounded-full border px-4 text-sm font-semibold transition ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700"}`;

export function TeachDoor({ my, uid }: { my: My; uid: string }) {
  const { t } = useLang();
  const [editing, setEditing] = useState(!my.teacher);
  useEffect(() => {
    if (!my.teacher) setEditing(true);
  }, [my.teacher]);
  return (
    <div className="space-y-4">
      {editing || !my.teacher ? (
        <CardForm my={my} uid={uid} onSaved={() => setEditing(false)} />
      ) : (
        <Panel tone="bg-gradient-to-br from-indigo-50 to-white">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="grid h-14 w-14 place-items-center rounded-full bg-white text-3xl shadow-sm"
            >
              {kindInfo[asKind(my.teacher.kind)].icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-semibold">{my.teacher.display_name}</p>
              <p className="truncate text-sm text-slate-600">
                {my.teacher.subjects.join(" · ") || t(kindInfo[asKind(my.teacher.kind)].name)}
              </p>
            </div>
            <button type="button" onClick={() => setEditing(true)} className={ghost}>
              {t(u.editCard)}
            </button>
          </div>
        </Panel>
      )}
      {my.teacher && (
        <>
          <Requests my={my} />
          <Announce
            uid={uid}
            town={my.teacher.town ?? ""}
            kind={asKind(my.teacher.kind)}
            kidsOk={!!my.teacher.kids_ok}
          />
          <Looking />
          <MyPosts my={my} />
        </>
      )}
    </div>
  );
}

function CardForm({ my, uid, onSaved }: { my: My; uid: string; onSaved: () => void }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const c = my.teacher;
  const [f, setF] = useState<TeacherForm>({
    name: c?.display_name ?? "",
    kind: asKind(c?.kind ?? "music"),
    subjects: c?.subjects ?? [],
    town: c?.town ?? "",
    modes: (c?.modes ?? ["my_place"]) as Mode[],
    about: c?.about ?? "",
    phone: c?.phone ?? "",
    photo_path: c?.photo_path ?? null,
    kids_ok: c?.kids_ok ?? false,
  });
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const v = useListen(
    lang === "te" ? "te" : "en",
    (s) => {
      if (s) setF((x) => ({ ...x, subjects: splitSubjects(s, x.subjects) }));
    },
    true,
  );
  const save = useMutation({
    mutationFn: () => saveTeacher({ ...f, subjects: splitSubjects(typed, f.subjects) }),
    onSuccess: () => {
      setTyped("");
      void qc.invalidateQueries({ queryKey: ["lt"] });
      onSaved();
    },
    onError: (e) => setErr(codeOf(e)),
  });
  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const small = await compressImage(file, PHOTO);
      const info = mediaInfo(small);
      if ("error" in info || info.kind !== "photo") {
        setErr("type");
        return;
      }
      const path = await uploadMedia(uid, small, info.ext, info.type);
      setF((x) => ({ ...x, photo_path: path }));
    } catch (e) {
      setErr(codeOf(e));
    } finally {
      setBusy(false);
    }
  }
  const local =
    f.name.trim().length < 2
      ? "bad_name"
      : !phoneOk(f.phone)
        ? "bad_phone"
        : problemOf(f.name, f.about, f.town, typed, f.subjects.join(" "));
  return (
    <Panel
      title={c ? t(u.editCard) : t(u.makeCard)}
      icon="🪪"
      tone="bg-gradient-to-br from-indigo-50 via-white to-amber-50"
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (local) setErr(local);
          else save.mutate();
        }}
      >
        <input
          className={field}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          placeholder={t(u.yourName)}
          aria-label={t(u.yourName)}
          maxLength={40}
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setF({ ...f, kind: k })}
              className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border text-sm font-semibold ${f.kind === k ? "border-indigo-600 bg-indigo-50 text-indigo-800" : "border-slate-200 bg-white text-slate-700"}`}
            >
              <span aria-hidden className="text-2xl">
                {kindInfo[k].icon}
              </span>
              {t(kindInfo[k].name)}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-700">{t(u.whatITeach)}</p>
          {f.subjects.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {f.subjects.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-100 py-1 pl-3 pr-1 text-sm font-medium text-indigo-800"
                >
                  {s}
                  <button
                    type="button"
                    aria-label={`${t(u.remove)} ${s}`}
                    onClick={() => setF({ ...f, subjects: f.subjects.filter((x) => x !== s) })}
                    className="grid h-7 w-7 place-items-center rounded-full hover:bg-indigo-200"
                  >
                    <X aria-hidden className="h-4 w-4" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input
              className={field}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={t(kindInfo[f.kind].hint)}
              aria-label={t(u.whatITeach)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setF((x) => ({ ...x, subjects: splitSubjects(typed, x.subjects) }));
                  setTyped("");
                }
              }}
            />
            <button
              type="button"
              className={ghost}
              onClick={() => {
                setF((x) => ({ ...x, subjects: splitSubjects(typed, x.subjects) }));
                setTyped("");
              }}
            >
              {t(u.addSubject)}
            </button>
            <button
              type="button"
              aria-label="🎤"
              onClick={() => (v.listening ? v.stop() : v.listen())}
              className={`${ghost} ${v.listening ? "border-rose-400 bg-rose-50" : ""}`}
            >
              <Mic aria-hidden className="h-5 w-5" />
            </button>
          </div>
          <OnlineAsk v={v} />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-700">{t(u.howITeach)}</p>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                className={chip(f.modes.includes(m))}
                onClick={() =>
                  setF({
                    ...f,
                    modes: f.modes.includes(m) ? f.modes.filter((x) => x !== m) : [...f.modes, m],
                  })
                }
              >
                {t(modeName[m])}
              </button>
            ))}
          </div>
        </div>
        <input
          className={field}
          value={f.town}
          onChange={(e) => setF({ ...f, town: e.target.value })}
          placeholder={t(u.town)}
          aria-label={t(u.town)}
          maxLength={40}
        />
        <textarea
          className={area}
          value={f.about}
          onChange={(e) => setF({ ...f, about: e.target.value })}
          placeholder={t(u.about)}
          aria-label={t(u.about)}
          maxLength={400}
        />
        <input
          className={field}
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
          placeholder={t(u.myPhoneT)}
          aria-label={t(u.myPhoneT)}
          inputMode="tel"
          maxLength={20}
        />
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const x = e.target.files?.[0];
              e.target.value = "";
              void pickPhoto(x);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className={ghost}
          >
            📷 {t(u.photo)}
          </button>
          {f.photo_path && <span className="text-sm text-emerald-700">✓</span>}
        </div>
        <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
          <label className="flex min-h-12 items-center gap-3 font-semibold text-amber-900">
            <input
              type="checkbox"
              className="h-6 w-6"
              checked={f.kids_ok}
              onChange={(e) => setF({ ...f, kids_ok: e.target.checked })}
            />
            🎈 {t(u.teachKids)}
          </label>
          {f.kids_ok && (
            <div className="space-y-1 text-sm text-amber-950">
              <p className="font-semibold">{t(u.pledgeTitle)}</p>
              <p>{t(KIDS_PLEDGE)}</p>
            </div>
          )}
        </div>
        <Err code={err} />
        <button type="submit" disabled={save.isPending || busy} className={`${primary} w-full`}>
          {t(u.save)}
        </button>
      </form>
    </Panel>
  );
}

function Announce({
  uid,
  town,
  kind,
  kidsOk,
}: {
  uid: string;
  town: string;
  kind: Kind;
  kidsOk: boolean;
}) {
  const { t } = useLang();
  const qc = useQueryClient();
  const blank = {
    kind: "class" as PostKind,
    title: "",
    body: "",
    subject: "",
    town,
    when: "",
    link: "",
    media_path: null as string | null,
    media_type: null as string | null,
    seats: "",
    free: false,
    days: 30,
    for_kids: false,
    ages: null as AgeBand | null,
  };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const send = useMutation({
    mutationFn: () => announce(f),
    onSuccess: () => {
      setF(blank);
      setDone(true);
      setErr(null);
      void qc.invalidateQueries({ queryKey: ["lt"] });
    },
    onError: (e) => setErr(codeOf(e)),
  });
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setErr(null);
    setDone(false);
    try {
      const ready = file.type.startsWith("image/") ? await compressImage(file, PHOTO) : file;
      const info = mediaInfo(ready);
      if ("error" in info) {
        setErr(info.error === "too_big" ? "too_big" : "type");
        return;
      }
      const path = await uploadMedia(uid, ready, info.ext, info.type);
      setF((x) => ({ ...x, media_path: path, media_type: info.type }));
    } catch (e) {
      setErr(codeOf(e));
    } finally {
      setBusy(false);
    }
  }
  const local =
    f.title.trim().length < 3
      ? "bad_title"
      : f.link.trim() && !linkOk(f.link)
        ? "link_not_allowed"
        : f.kind === "video" && !f.link.trim() && !f.media_path
          ? "video_needed"
          : f.for_kids && !f.ages
            ? "bad_ages"
            : problemOf(f.title, f.body, f.when, f.town, f.subject);
  return (
    <Panel
      title={t(u.announce)}
      icon="📣"
      tone="bg-gradient-to-br from-amber-50 via-white to-rose-50"
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setDone(false);
          if (local) setErr(local);
          else send.mutate();
        }}
      >
        <div className="flex flex-wrap gap-2">
          {POST_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={chip(f.kind === k)}
              onClick={() => setF({ ...f, kind: k, free: k === "free" ? true : f.free })}
            >
              {postKindInfo[k].icon} {t(postKindInfo[k].name)}
            </button>
          ))}
        </div>
        <input
          className={field}
          value={f.title}
          onChange={(e) => setF({ ...f, title: e.target.value })}
          placeholder={t(u.announceTitle)}
          aria-label={t(u.announceTitle)}
          maxLength={80}
        />
        <input
          className={field}
          value={f.when}
          onChange={(e) => setF({ ...f, when: e.target.value })}
          placeholder={t(u.when)}
          aria-label={t(u.when)}
          maxLength={60}
        />
        <textarea
          className={area}
          value={f.body}
          onChange={(e) => setF({ ...f, body: e.target.value })}
          placeholder={t(u.details)}
          aria-label={t(u.details)}
          maxLength={600}
        />
        <input
          className={field}
          value={f.link}
          onChange={(e) => setF({ ...f, link: e.target.value })}
          placeholder={t(u.videoLink)}
          aria-label={t(u.videoLink)}
          inputMode="url"
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            hidden
            onChange={(e) => {
              const x = e.target.files?.[0];
              e.target.value = "";
              void pick(x);
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className={ghost}
          >
            🎞 {t(u.addClip)}
          </button>
          {busy && <span className="text-sm text-slate-600">…</span>}
          {f.media_path && !busy && <span className="text-sm text-emerald-700">✓</span>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            className={field}
            value={f.town}
            onChange={(e) => setF({ ...f, town: e.target.value })}
            placeholder={t(u.town)}
            aria-label={t(u.town)}
            maxLength={40}
          />
          <input
            className={field}
            value={f.seats}
            onChange={(e) => setF({ ...f, seats: e.target.value.replace(/\D/g, "").slice(0, 3) })}
            placeholder={t(u.seats)}
            aria-label={t(u.seats)}
            inputMode="numeric"
          />
        </div>
        {kidsOk && (
          <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
            <button
              type="button"
              className={chip(f.for_kids)}
              onClick={() => setF({ ...f, for_kids: !f.for_kids })}
            >
              🎈 {t(u.forKids)}
            </button>
            {f.for_kids && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-slate-700">{t(u.ageGroup)}</span>
                {(Object.keys(AGE_BANDS) as AgeBand[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={chip(f.ages === b)}
                    onClick={() => setF({ ...f, ages: b })}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={chip(f.free)}
            onClick={() => setF({ ...f, free: !f.free })}
          >
            🎁 {t(u.free)}
          </button>
          <span className="ml-auto text-sm text-slate-600">{t(u.showFor)}</span>
          {[7, 30, 60].map((d) => (
            <button
              key={d}
              type="button"
              className={chip(f.days === d)}
              onClick={() => setF({ ...f, days: d })}
            >
              {d} {t(u.days)}
            </button>
          ))}
        </div>
        <Err code={err} />
        {done && (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
            {t(u.announced)}
          </p>
        )}
        <button type="submit" disabled={send.isPending || busy} className={`${primary} w-full`}>
          📣 {t(u.announce)}
        </button>
      </form>
      <p className="text-xs text-slate-500">
        {kindInfo[kind].icon} {t(u.safety)}
      </p>
    </Panel>
  );
}

export function Contact({ phone, about }: { phone: string; about: string | null }) {
  const { t } = useLang();
  return (
    <div className="flex gap-2">
      <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className={`${ghost} flex-1`}>
        <Phone aria-hidden className="h-4 w-4" />
        {t(u.call)} {phone}
      </a>
      <a
        href={waLink(phone, about)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${ghost} border-emerald-300 bg-emerald-50 text-emerald-800`}
      >
        {t(u.whatsapp)}
      </a>
    </div>
  );
}

function Requests({ my }: { my: My }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const act = useMutation({
    mutationFn: ({ id, ok, withdraw }: { id: string; ok: boolean; withdraw?: boolean }) =>
      withdraw ? cancel(id) : answer(id, ok),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lt"] }),
    onError: (e) => setErr(codeOf(e)),
  });
  const list = my.to_me.filter((r) => r.status !== "cancelled").slice(0, 30);
  return (
    <Panel title={t(u.requests)} icon="🙋">
      {list.length === 0 ? (
        <p className="text-slate-600">{t(u.noRequests)}</p>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id} className="space-y-2 rounded-2xl border border-slate-100 bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {r.learner_name}
                    {r.for_child && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                        {t(u.forChildTag)}
                      </span>
                    )}
                  </p>
                  {r.about && (
                    <p className="text-sm text-slate-600">
                      {r.direction === "offer" ? "↪ " : ""}
                      {r.about}
                    </p>
                  )}
                  {r.note && <p className="text-sm text-slate-700">“{r.note}”</p>}
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                  {t(u.status[r.status])}
                </span>
              </div>
              {r.status === "waiting" && r.direction === "ask" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={act.isPending}
                    onClick={() => act.mutate({ id: r.id, ok: true })}
                    className={`${primary} flex-1`}
                  >
                    {t(u.accept)}
                  </button>
                  <button
                    type="button"
                    disabled={act.isPending}
                    onClick={() => act.mutate({ id: r.id, ok: false })}
                    className={ghost}
                  >
                    {t(u.decline)}
                  </button>
                </div>
              )}
              {r.status === "waiting" && r.direction === "offer" && (
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ id: r.id, ok: false, withdraw: true })}
                  className={ghost}
                >
                  {t(u.withdraw)}
                </button>
              )}
              {r.status === "accepted" && r.phone && <Contact phone={r.phone} about={r.about} />}
            </li>
          ))}
        </ul>
      )}
      <Err code={err} />
    </Panel>
  );
}

function Looking() {
  const { t } = useLang();
  const qc = useQueryClient();
  const wants = useQuery({ queryKey: ["lt", "wants"], queryFn: () => wantsList("", "") });
  const [err, setErr] = useState<string | null>(null);
  const go = useMutation({
    mutationFn: (id: string) => offer(id, ""),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lt"] }),
    onError: (e) => setErr(codeOf(e)),
  });
  const list = (wants.data ?? []).filter((w) => !w.mine);
  if (!list.length) return null;
  return (
    <Panel title={t(u.looking)} icon="🔎">
      <ul className="space-y-2">
        {list.slice(0, 20).map((w) => (
          <li
            key={w.id}
            className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3"
          >
            <span aria-hidden className="text-2xl">
              {kindInfo[asKind(w.kind)].icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{w.subject}</p>
              <p className="truncate text-sm text-slate-600">
                {w.name}
                {w.town ? ` · ${w.town}` : ""}
                {w.for_child ? ` · ${t(u.forChildTag)}` : ""}
              </p>
              {w.note && <p className="text-sm text-slate-700">“{w.note}”</p>}
            </div>
            <button
              type="button"
              disabled={w.offered || go.isPending}
              onClick={() => go.mutate(w.id)}
              className={w.offered ? ghost : primary}
            >
              {w.offered ? t(u.offered) : t(u.offerTeach)}
            </button>
          </li>
        ))}
      </ul>
      <Err code={err} />
    </Panel>
  );
}

function MyPosts({ my }: { my: My }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const rm = useMutation({
    mutationFn: (id: string) => removePost(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["lt"] }),
  });
  if (!my.posts.length) return null;
  return (
    <Panel title={t(u.myPosts)} icon="🗂">
      <ul className="space-y-2">
        {my.posts.map((x) => (
          <li
            key={x.id}
            className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3"
          >
            <span aria-hidden className="text-xl">
              {postKindInfo[x.kind]?.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{x.title}</p>
              <p className="text-sm text-slate-600">
                {x.when_text}
                {x.hidden ? ` · ${t(u.hiddenTag)}` : ""}
              </p>
            </div>
            <button
              type="button"
              aria-label={t(u.remove)}
              disabled={rm.isPending}
              onClick={() => rm.mutate(x.id)}
              className={ghost}
            >
              <Trash2 aria-hidden className="h-5 w-5" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
