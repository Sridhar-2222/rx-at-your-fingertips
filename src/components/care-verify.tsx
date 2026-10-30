import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { cvDate, cvNoteOk, cvUi } from "@/lib/care-verify";

type Row = {
  id: string;
  kind: string;
  name: string;
  specialty: string | null;
  town: string;
  district: string;
  phone: string | null;
  updated_at: string;
  verified_at: string | null;
  note: string | null;
  current: boolean;
};

/** Directory editors: review published doctor/hospital profiles and verify them with a note. */
export function ProfileReview() {
  const { t } = useLang();
  const q = useQuery({
    queryKey: ["care-review"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_care_profiles_for_review");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4" aria-labelledby="cv-h">
      <h2 id="cv-h" className="text-xl font-bold text-primary">
        {t(cvUi.title)}
      </h2>
      <p className="text-sm">{t(cvUi.intro)}</p>
      {q.error && (
        <p role="alert" className="text-destructive">
          {t(cvUi.failed)}
        </p>
      )}
      {q.data?.length === 0 && <p>{t(cvUi.none)}</p>}
      <ul className="space-y-3">
        {(q.data ?? []).map((r) => (
          <ReviewRow key={r.id} r={r} />
        ))}
      </ul>
    </section>
  );
}

function ReviewRow({ r }: { r: Row }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: async (verified: boolean) => {
      const { error } = await supabase.rpc("set_care_profile_verified", {
        p_profile: r.id,
        p_verified: verified,
        p_note: (verified ? note.trim() : null) as string,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["care-review"] });
    },
    onError: () => setErr(t(cvUi.failed)),
  });
  const state = r.current
    ? `✓ ${t(cvUi.verified)} ${cvDate(r.verified_at!)}`
    : r.verified_at
      ? t(cvUi.recheck)
      : t(cvUi.notVerified);
  return (
    <li className="space-y-2 rounded-lg border p-3" data-testid="cv-row">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 break-words">
          <b>{r.name}</b>
          <br />
          <span className="text-sm text-muted-foreground">
            {[r.kind, r.specialty, r.town, r.district, r.phone].filter(Boolean).join(" · ")}
          </span>
        </p>
        <span
          className={`shrink-0 rounded-full px-2 text-xs font-bold ${r.current ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}
        >
          {state}
        </span>
      </div>
      {r.note && <p className="text-sm italic">{r.note}</p>}
      <label className="block space-y-1">
        <span className="text-sm font-semibold">{t(cvUi.howChecked)}</span>
        <input
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          className="min-h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-3"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-11 rounded-lg bg-primary px-3 font-bold text-primary-foreground disabled:opacity-60"
          disabled={!cvNoteOk(note) || m.isPending}
          onClick={() => {
            setErr(null);
            m.mutate(true);
          }}
        >
          {t(cvUi.verify)}
        </button>
        {r.verified_at && (
          <button
            type="button"
            className="min-h-11 rounded-lg border-2 border-input px-3 font-bold"
            disabled={m.isPending}
            onClick={() => {
              setErr(null);
              m.mutate(false);
            }}
          >
            {t(cvUi.unverify)}
          </button>
        )}
      </div>
      {note.length > 0 && !cvNoteOk(note) && (
        <p className="text-sm text-destructive">{t(cvUi.noteShort)}</p>
      )}
      {err && (
        <p role="alert" className="font-semibold text-destructive">
          {err}
        </p>
      )}
    </li>
  );
}
