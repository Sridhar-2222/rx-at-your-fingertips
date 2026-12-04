// Privacy policy for the Fingertip Pages app (Play listing com.rxfingertip.pages). Text: src/lib/pages-legal.ts.
import { createFileRoute, Link } from "@tanstack/react-router";
import { DocPage } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { pagesLegal as L, PAGES_SUPPORT_EMAIL } from "@/lib/pages-legal";

export const Route = createFileRoute("/pages-privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy — Fingertip Pages" }, { name: "description", content: "What Fingertip Pages collects, who can see it, and how to delete your account." }] }),
  component: PagesPrivacy,
});

function PagesPrivacy() {
  const { t } = useLang();
  const h2 = "pt-2 text-xl font-bold text-primary";
  return (
    <DocPage title={t(L.title)}>
      <p className="rounded-xl border-l-4 border-accent bg-muted p-4 text-sm font-semibold">{t(L.updated)}</p>
      {L.sections.map((s) => (
        <section key={s.h.en} className="space-y-1">
          <h2 className={h2}>{t(s.h)}</h2>
          {s.body.length === 1 ? (
            <p>{t(s.body[0]!)}{"email" in s && s.email && <a className="break-all font-semibold text-primary underline" href={`mailto:${PAGES_SUPPORT_EMAIL}`}>{PAGES_SUPPORT_EMAIL}</a>}</p>
          ) : (
            <ul className="list-disc space-y-1 pl-5">{s.body.map((b) => <li key={b.en}>{t(b)}</li>)}</ul>
          )}
        </section>
      ))}
      <Link to="/delete-account" className="inline-flex min-h-12 items-center rounded-xl border-2 border-primary px-4 font-bold text-primary">{t(L.deleteLink)}</Link>
    </DocPage>
  );
}
