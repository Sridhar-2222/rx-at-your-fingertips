import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";

// Resume edit (owner, 5 Dec 2026: "make the resume editable in the app"). Opened from the WhatsApp bot (EDIT RESUME): the
// link carries a 20-character secret that lasts 30 minutes. The page shows the saved resume (never the phone number or proofs)
// and saves the ten text fields through hj_edit_get / hj_edit_save (migration 20261205200000_resume_edit).
export const Route = createFileRoute("/resume-edit")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    c: typeof s["c"] === "string" ? s["c"].slice(0, 40) : "",
  }),
  head: () => ({
    meta: [
      { title: "Edit my resume" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: Page,
});

type P = {
  name: string;
  title: string;
  qualification: string;
  experience_years: number | null;
  past_work: string;
  skills: string;
  town: string;
  expected_salary: string;
  shift: string;
  languages: string;
};
const TEXT: {
  k: Exclude<keyof P, "experience_years">;
  te: string;
  en: string;
  max: number;
  area?: boolean;
}[] = [
  { k: "name", te: "పేరు", en: "Name", max: 60 },
  { k: "title", te: "పని / పదవి", en: "Work / role", max: 80 },
  { k: "qualification", te: "చదువు", en: "Education", max: 120 },
  { k: "past_work", te: "గతంలో చేసిన పని", en: "Past work", max: 600, area: true },
  { k: "skills", te: "నైపుణ్యాలు", en: "Skills", max: 300, area: true },
  { k: "town", te: "ఊరు", en: "Town", max: 60 },
  { k: "expected_salary", te: "కావాల్సిన జీతం", en: "Expected pay", max: 60 },
  { k: "shift", te: "సమయం", en: "Shift", max: 60 },
  { k: "languages", te: "భాషలు", en: "Languages", max: 100 },
];
const ERR: Record<string, { te: string; en: string }> = {
  link_expired: {
    te: "లింక్ గడువు ముగిసింది. WhatsApp లో EDIT RESUME మళ్లీ పంపండి.",
    en: "This link has expired. Send EDIT RESUME in WhatsApp again.",
  },
  no_links_or_numbers: {
    te: "లింకులు లేదా ఫోన్ నంబర్లు రాయకండి.",
    en: "Please do not write links or phone numbers.",
  },
  too_long: { te: "ఒక భాగం చాలా పొడవుగా ఉంది.", en: "One field is too long." },
  bad_years: { te: "అనుభవం 0 నుండి 60 సంవత్సరాలు.", en: "Experience must be 0 to 60 years." },
};
const rpc = (fn: string, args: Record<string, unknown>) =>
  (
    supabase as unknown as {
      rpc: (
        f: string,
        a: Record<string, unknown>,
      ) => Promise<{ data: unknown; error: { message: string } | null }>;
    }
  ).rpc(fn, args);

function Page() {
  const { t } = useLang();
  const { c } = Route.useSearch();
  const [state, setState] = useState<"loading" | "gone" | "ready" | "saved">("loading");
  const [code, setCode] = useState("");
  const [p, setP] = useState<P | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      if (!c) {
        setState("gone");
        return;
      }
      const r = await rpc("hj_edit_get", { p_code: c });
      if (!live) return;
      const d = r.data as { code?: string; profile?: P } | null;
      if (r.error || !d?.profile) {
        setState("gone");
        return;
      }
      setCode(String(d.code ?? ""));
      setP({ ...d.profile });
      setState("ready");
    })();
    return () => {
      live = false;
    };
  }, [c]);

  async function save() {
    if (!p || busy) return;
    setBusy(true);
    setErr(null);
    const r = await rpc("hj_edit_save", { p_code: c, p_profile: p });
    setBusy(false);
    if (r.error) {
      const key = Object.keys(ERR).find((k) => r.error!.message.includes(k));
      setErr(
        key
          ? t(ERR[key]!)
          : t({ te: "సేవ్ కాలేదు. మళ్లీ ప్రయత్నించండి.", en: "Could not save. Please try again." }),
      );
      if (key === "link_expired") setState("gone");
      return;
    }
    setState("saved");
  }

  return (
    <>
      <main className="mx-auto w-full max-w-xl space-y-4 px-4 py-6">
        <h1 className="text-2xl font-bold print:hidden">
          {t({ te: "నా రెజ్యూమె", en: "My resume" })}
          {code ? ` · ${code}` : ""}
        </h1>
        {state === "loading" && <p>…</p>}
        {state === "gone" && <p className="rounded-xl border p-4">{t(ERR["link_expired"]!)}</p>}
        {state === "saved" && (
          <p className="rounded-xl border border-green-600 p-4 text-lg print:hidden">
            {t({
              te: "✅ సేవ్ అయింది. కింద మీ రెజ్యూమె సిద్ధం.",
              en: "✅ Saved. Your resume is ready below.",
            })}
          </p>
        )}
        {state === "ready" && p && (
          <form
            className="space-y-3 print:hidden"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            {TEXT.map((f) => (
              <label key={f.k} className="block">
                <span className="text-sm font-semibold">{t({ te: f.te, en: f.en })}</span>
                {f.area ? (
                  <textarea
                    className="mt-1 w-full rounded-lg border p-2"
                    rows={3}
                    maxLength={f.max}
                    value={String(p[f.k] ?? "")}
                    onChange={(e) => setP({ ...p, [f.k]: e.target.value })}
                  />
                ) : (
                  <input
                    className="mt-1 w-full rounded-lg border p-2"
                    maxLength={f.max}
                    value={String(p[f.k] ?? "")}
                    onChange={(e) => setP({ ...p, [f.k]: e.target.value })}
                  />
                )}
              </label>
            ))}
            <label className="block">
              <span className="text-sm font-semibold">
                {t({ te: "అనుభవం (సంవత్సరాలు)", en: "Experience (years)" })}
              </span>
              <input
                className="mt-1 w-full rounded-lg border p-2"
                inputMode="numeric"
                value={p.experience_years ?? ""}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 2);
                  setP({ ...p, experience_years: v === "" ? null : Number(v) });
                }}
              />
            </label>
            {err && <p className="text-red-600">{err}</p>}
            <button
              type="submit"
              disabled={busy}
              className="min-h-12 w-full rounded-xl bg-green-700 px-4 py-3 text-lg font-bold text-white disabled:opacity-60"
            >
              {t({ te: "సేవ్ చేయండి", en: "Save" })}
            </button>
            <p className="text-xs opacity-70">
              {t({
                te: "ఫోన్ నంబర్, లింకులు రాయకండి. ప్రూఫ్ ఫైళ్లు ఇక్కడ మారవు.",
                en: "Do not write phone numbers or links. Proof files are not changed here.",
              })}
            </p>
          </form>
        )}
        {(state === "ready" || state === "saved") && p && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold print:hidden">
              {t({ te: "మీ రెజ్యూమె", en: "Your resume" })}
            </h2>
            <article className="rounded-xl border p-5 print:border-0 print:p-0">
              <h3 className="text-2xl font-bold">{p.name || "—"}</h3>
              <p className="text-lg">{p.title}</p>
              <dl className="mt-3 space-y-2">
                {[
                  ["చదువు", "Education", p.qualification],
                  [
                    "అనుభవం",
                    "Experience",
                    p.experience_years == null
                      ? ""
                      : `${p.experience_years} ${t({ te: "సంవత్సరాలు", en: "years" })}`,
                  ],
                  ["గతంలో చేసిన పని", "Past work", p.past_work],
                  ["నైపుణ్యాలు", "Skills", p.skills],
                  ["ఊరు", "Town", p.town],
                  ["కావాల్సిన జీతం", "Expected pay", p.expected_salary],
                  ["సమయం", "Shift", p.shift],
                  ["భాషలు", "Languages", p.languages],
                ]
                  .filter((r) => r[2])
                  .map((r) => (
                    <div key={r[1]}>
                      <dt className="text-sm font-semibold opacity-70">
                        {t({ te: r[0]!, en: r[1]! })}
                      </dt>
                      <dd className="whitespace-pre-wrap">{r[2]}</dd>
                    </div>
                  ))}
              </dl>
              {code && <p className="mt-4 text-sm opacity-70">ID: {code}</p>}
            </article>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-12 w-full rounded-xl border-2 border-green-700 px-4 py-3 text-lg font-bold text-green-800 print:hidden"
            >
              {t({ te: "PDF గా సేవ్ / ప్రింట్", en: "Save as PDF / Print" })}
            </button>
          </section>
        )}
      </main>
    </>
  );
}
