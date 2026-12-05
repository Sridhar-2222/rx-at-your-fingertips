// Join a private circle from an invite link: shows the name box, then joins with the code (nothing else is shared).
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RoleNav } from "@/components/role/role-shell";
import { useLang } from "@/lib/i18n";
import { codeOf, errText, goodCode, joinByCode, keepName, savedName, textProblem } from "@/lib/groups";

export const Route = createFileRoute("/_authenticated/circles_/join/$code")({
  head: () => ({ meta: [{ title: "Circle invitation" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const { code } = Route.useParams();
  const { t } = useLang();
  const nav = useNavigate();
  const [name, setName] = useState("");
  useEffect(() => setName(savedName()), []);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bad = name.trim().length < 2 ? "bad_display" : textProblem(name);
  const go = async () => {
    setBusy(true); setErr(null);
    try { const id = await joinByCode(code, name.trim()); keepName(name.trim()); await nav({ to: "/vault/groups/$id", params: { id } }); }
    catch (e) { setErr(codeOf(e)); } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen bg-[#f5f0ff]">
      <RoleNav role="youth" />
      <main className="mx-auto max-w-md space-y-4 p-4">
        <h1 className="text-3xl font-extrabold">{t({ te: "ప్రైవేట్ సర్కిల్ ఆహ్వానం", en: "Private circle invitation" })}</h1>
        {!goodCode(code) ? <p role="alert" className="rounded-2xl bg-rose-100 p-4 font-semibold">{t(errText("not_found"))}</p> : (
          <form className="space-y-3 rounded-3xl bg-white p-4" onSubmit={(e) => { e.preventDefault(); void go(); }}>
            <label className="block space-y-1 font-semibold">{t({ te: "ఈ సర్కిల్‌లో మీ పేరు (ఫోన్ నంబర్ కాదు)", en: "Your name in this circle (no phone number)" })}
              <input className="min-h-12 w-full rounded-2xl border-2 border-violet-200 px-3" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
            </label>
            <button type="submit" disabled={!!bad || busy} className="min-h-14 w-full rounded-2xl bg-violet-600 text-lg font-bold text-white disabled:opacity-50">{t({ te: "చేరండి", en: "Join" })}</button>
            {err && <p role="alert" className="font-semibold text-rose-700">{t(errText(err))}</p>}
          </form>
        )}
      </main>
    </div>
  );
}
