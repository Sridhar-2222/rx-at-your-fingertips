// Teachers for kids (owner, 30 Nov 2026: "teachers for sake of kids app so that they can log in and provide themselves
// for various kids activities"). A parents' screen inside Kids' Corner: children's classes announced on Learn & Teach
// (lt_browse with p_kids = true; only teachers who made the child-safety promise can post them). The parent signs in
// to ask; the request is always for a child, and phone numbers appear only after the teacher accepts. Nothing about
// the child is sent: the parent writes a name (their own or the child's first name) and an optional note.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/hooks/use-session";
import { useLang } from "@/lib/i18n";
import { Loading, LoadFailed } from "@/components/net-status";
import { browse, KIDS_PLEDGE, KINDS, kindInfo, type Kind } from "@/lib/learn-teach";
import { AnnouncementCard } from "@/components/learn-teach/lt-ui";

type Two = { en: string; te: string };
const p = (en: string, te: string): Two => ({ en, te });
export const kidsTeachUi = {
  open: p("Classes & teachers for kids", "పిల్లల తరగతులు & టీచర్లు"),
  forParents: p(
    "For parents: real teachers near you — music, dance, drawing, sports, tuition, stories.",
    "తల్లిదండ్రుల కోసం: మీ దగ్గరి టీచర్లు — సంగీతం, నృత్యం, బొమ్మలు, ఆటలు, ట్యూషన్, కథలు.",
  ),
  promise: p("Every teacher here has promised:", "ఇక్కడ ప్రతి టీచర్ ఇచ్చిన మాట:"),
  all: p("All", "అన్నీ"),
  none: p(
    "No classes for kids yet. Know a good teacher? Send them this page.",
    "ఇంకా పిల్లల తరగతులు లేవు. మంచి టీచర్ తెలుసా? వారికి ఈ పేజీ పంపండి.",
  ),
  teacher: p("Are you a teacher? Offer a class for kids", "మీరు టీచరా? పిల్లలకు తరగతి ఇవ్వండి"),
};
export const KIDS_OPEN_KEY = "rxf-kids-open";

export function KidsTeachers() {
  const { t } = useLang();
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  const [kind, setKind] = useState<Kind | "">("");
  const list = useQuery({
    queryKey: ["lt", "kids", kind, uid],
    queryFn: () => browse(kind, "", true),
  });
  const remember = () => {
    try {
      window.sessionStorage.setItem(KIDS_OPEN_KEY, "teachers");
    } catch {
      /* storage blocked */
    }
  };
  const teach = () => {
    try {
      window.localStorage.setItem("rxf-lt-door", "teach");
    } catch {
      /* storage blocked */
    }
    window.location.assign("/learn-teach");
  };
  return (
    <div className="space-y-4" onClickCapture={remember}>
      <div className="rounded-3xl bg-white p-4 shadow-md">
        <h2 className="text-2xl font-extrabold text-sky-900">🧑‍🏫 {t(kidsTeachUi.open)}</h2>
        <p className="mt-1 text-slate-700">{t(kidsTeachUi.forParents)}</p>
        <details className="mt-3 rounded-2xl bg-fuchsia-50 p-3 text-sm text-fuchsia-950">
          <summary className="cursor-pointer font-bold">🤝 {t(kidsTeachUi.promise)}</summary>
          <p className="mt-2">{t(KIDS_PLEDGE)}</p>
        </details>
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          type="button"
          onClick={() => setKind("")}
          className={`min-h-12 shrink-0 rounded-full px-4 text-base font-bold shadow-sm ${kind === "" ? "bg-sky-700 text-white" : "bg-white text-slate-800"}`}
        >
          {t(kidsTeachUi.all)}
        </button>
        {KINDS.filter((k) => k !== "video").map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`min-h-12 shrink-0 rounded-full px-4 text-base font-bold shadow-sm ${kind === k ? "bg-sky-700 text-white" : "bg-white text-slate-800"}`}
          >
            {kindInfo[k].icon} {t(kindInfo[k].name)}
          </button>
        ))}
      </div>
      {list.isLoading ? (
        <Loading />
      ) : list.error ? (
        <LoadFailed onRetry={() => void list.refetch()} />
      ) : (list.data ?? []).length === 0 ? (
        <p className="rounded-3xl bg-white p-5 text-center text-lg font-semibold text-slate-700">
          🌱 {t(kidsTeachUi.none)}
        </p>
      ) : (
        <div className="space-y-4">
          {(list.data ?? []).map((a) => (
            <AnnouncementCard key={a.id} a={a} signedIn={!!uid} uid={uid} next="/kids" />
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={teach}
        className="mx-auto block min-h-12 rounded-full bg-white px-5 text-base font-bold text-indigo-800 shadow-sm"
      >
        🎤 {t(kidsTeachUi.teacher)}
      </button>
    </div>
  );
}
