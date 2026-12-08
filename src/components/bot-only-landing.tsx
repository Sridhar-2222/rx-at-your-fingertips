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

        <header className="rounded-3xl bg-gradient-to-br from-[#0f766e] to-[#1d4ed8] p-5 text-white shadow-lg">
          <h1 className="text-3xl font-bold leading-tight">{t(x.title)}</h1>
          <a
            href={botChatWith("Hi")}
            className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-5 font-bold text-[#0f766e]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {t(x.chat)}
          </a>
        </header>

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

        <ul className="grid grid-cols-1 gap-4">
          {x.groups.map((g) => (
            <li
              key={g.name.en}
              className="overflow-hidden rounded-3xl text-white shadow-md"
              style={{ background: `linear-gradient(135deg, ${g.tone[0]}, ${g.tone[1]})` }}
            >
              <a href={g.to} className="flex items-center gap-4 p-5">
                <span
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-4xl"
                  aria-hidden="true"
                >
                  {g.icon}
                </span>
                <span className="text-2xl font-bold leading-tight">{t(g.name)}</span>
              </a>
              <span className="flex gap-2 bg-black/15 p-3">
                <a
                  href={g.to}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-white/95 px-3 font-bold"
                  style={{ color: g.tone[0] }}
                >
                  {t({ en: "Open", te: "తెరవండి" })}
                </a>
                <a
                  href={botChatWith(g.word)}
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-white/80 px-3 font-bold text-white"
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
