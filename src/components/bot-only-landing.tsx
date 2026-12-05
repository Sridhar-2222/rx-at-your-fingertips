// The one screen every hidden page shows in bot-only mode (src/lib/bot-only.ts): chat with Bharose AI on WhatsApp.
import { Link } from "@tanstack/react-router";
import { MessageCircle, Phone } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { FROM_WA_KEY } from "@/lib/wa-go";
import { botChatWith, botOnlyText as x } from "@/lib/bot-only";

export function BotOnlyLanding({ hiddenPage }: { hiddenPage: boolean }) {
  const { t, toggle } = useLang();
  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground">
      <div className="mx-auto flex max-w-md flex-col gap-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-muted-foreground">Fingertip</span>
          <button
            type="button"
            onClick={toggle}
            className="min-h-10 rounded-full border border-input px-4 text-sm font-semibold"
          >
            {t(x.lang)}
          </button>
        </div>

        <h1 className="text-3xl font-bold leading-tight">{t(x.title)}</h1>

        {hiddenPage && (
          <p
            role="status"
            className="rounded-xl border-l-4 border-primary bg-muted p-3 text-sm font-semibold"
          >
            {t(x.hidden)}
          </p>
        )}

        <a
          href="tel:108"
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-destructive px-5 font-bold text-destructive"
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
          {t(x.emergency)}
        </a>

        <ul className="flex flex-col gap-3">
          {x.groups.map((g) => (
            <li
              key={g.name.en}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
            >
              <span className="flex gap-3">
                <span className="text-2xl" aria-hidden="true">
                  {g.icon}
                </span>
                <span>
                  <span className="block text-lg font-semibold">{t(g.name)}</span>
                  <span className="block text-sm text-muted-foreground">{t(g.does)}</span>
                </span>
              </span>
              <span className="flex gap-2">
                <a
                  href={g.to}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-xl border-2 border-[#1f9d55] px-3 font-bold"
                >
                  {t({ en: "Open", te: "తెరవండి" })}
                </a>
                <a
                  href={botChatWith(g.word)}
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1f9d55] px-3 font-bold text-white"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  WhatsApp
                </a>
              </span>
            </li>
          ))}
        </ul>

        <Link
          to="/whatsapp-link"
          className="text-center text-sm font-semibold text-primary underline underline-offset-4"
        >
          {t(x.linkEmail)}
        </Link>

        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
          <Link to="/privacy" className="underline underline-offset-4">
            {t(x.privacy)}
          </Link>
          <Link to="/delete-account" className="underline underline-offset-4">
            {t(x.deleteAccount)}
          </Link>
          <Link to="/terms" className="underline underline-offset-4">
            {t(x.terms)}
          </Link>
          <Link to="/contact" className="underline underline-offset-4">
            {t(x.contact)}
          </Link>
        </nav>
      </div>
    </main>
  );
}
