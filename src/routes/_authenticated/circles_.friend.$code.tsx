// Accept a friend invitation: shows who invited you (their chosen name only); the chat opens when you accept.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/circles/avatar";
import { Loading } from "@/components/net-status";
import { RoleNav } from "@/components/role/role-shell";
import { useLang } from "@/lib/i18n";
import { acceptFriendLink, codeOf, errText, friendLinkInfo, goodCode, keepName, savedName, textProblem } from "@/lib/groups";

export const Route = createFileRoute("/_authenticated/circles_/friend/$code")({
  head: () => ({ meta: [{ title: "Friend invitation" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: Page,
});
function Page() {
  const { code } = Route.useParams();
  const { t } = useLang();
  const nav = useNavigate();
  const info = useQuery({ queryKey: ["gr", "friend-info", code], queryFn: () => friendLinkInfo(code), enabled: goodCode(code), retry: false });
  const [name, setName] = useState("");
  useEffect(() => setName(savedName()), []);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bad = name.trim().length < 2 ? "bad_display" : textProblem(name);
  const accept = async () => {
    setBusy(true); setErr(null);
    try { const id = await acceptFriendLink(code, name.trim()); keepName(name.trim()); await nav({ to: "/vault/groups/$id", params: { id } }); }
    catch (e) { setErr(codeOf(e)); } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen bg-[#f5f0ff]">
      <RoleNav role="youth" />
      <main className="mx-auto max-w-md space-y-4 p-4">
        <h1 className="text-3xl font-extrabold">{t({ te: "స్నేహ ఆహ్వానం", en: "Friend invitation" })}</h1>
        {info.isLoading ? <Loading /> : !goodCode(code) || !info.data ? <p role="alert" className="rounded-2xl bg-rose-100 p-4 font-semibold">{t(errText("not_found"))}</p> : (
          <form className="space-y-3 rounded-3xl bg-white p-4" onSubmit={(e) => { e.preventDefault(); void accept(); }}>
            <div className="flex items-center gap-3"><Avatar name={info.data} size={56} /><p className="text-xl font-bold">{info.data} {t({ te: "మీతో చాట్ చేయాలనుకుంటున్నారు", en: "wants to chat with you" })}</p></div>
            <p className="text-sm text-slate-600">{t({ te: "ఒప్పుకుంటేనే ప్రైవేట్ చాట్ మొదలవుతుంది. ఫోన్ నంబర్ ఎవరికీ కనిపించదు. ఎప్పుడైనా బ్లాక్ చేయవచ్చు.", en: "The private chat starts only if you accept. No phone numbers are shown. You can block any time." })}</p>
            <label className="block space-y-1 font-semibold">{t({ te: "మీ పేరు (ఫోన్ నంబర్ కాదు)", en: "Your name (no phone number)" })}
              <input className="min-h-12 w-full rounded-2xl border-2 border-violet-200 px-3" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
            </label>
            <button type="submit" disabled={!!bad || busy} className="min-h-14 w-full rounded-2xl bg-emerald-600 text-lg font-bold text-white disabled:opacity-50">{t({ te: "ఒప్పుకుంటున్నాను", en: "Accept" })}</button>
            {err && <p role="alert" className="font-semibold text-rose-700">{t(errText(err))}</p>}
          </form>
        )}
      </main>
    </div>
  );
}
