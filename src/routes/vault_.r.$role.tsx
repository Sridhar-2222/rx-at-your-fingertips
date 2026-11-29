import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  Bell, CalendarDays, Car, ChevronRight, FileText, Hospital, MapPin, MessageCircle, Receipt, Save, Stethoscope, Store, Users,
} from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { VAULT_BRAND } from "@/lib/vault-hub";
import { botLink, isRole, rememberRole, ROLES, roleUi as u, type RoleIcon } from "@/lib/role-vault";

const ICON: Record<RoleIcon, typeof Store> = {
  shop: Store, papers: FileText, save: Save, people: Users, bell: Bell, calendar: CalendarDays,
  auto: Car, map: MapPin, bill: Receipt, doctor: Stethoscope, hospital: Hospital,
};

// One role's Vault (owner, 28 Nov 2026): a few big buttons to existing screens + the green WhatsApp card (the bot is
// the interface between the two roles of a pair). Public page; the private screens ask for sign-in themselves.
export const Route = createFileRoute("/vault_/r/$role")({
  head: () => ({ meta: [{ title: "Bharose AI Store" }, { name: "robots", content: "noindex" }] }),
  component: RolePage,
});

function RolePage() {
  const { role: id } = Route.useParams();
  const { t } = useLang();
  const ok = isRole(id);
  useEffect(() => { if (ok) rememberRole(id); }, [ok, id]);
  if (!ok) {
    return (
      <SiteShell brand={VAULT_BRAND}>
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
          <p className="text-lg">{t(u.unknown)}</p>
          <Link to="/vault" className="inline-flex min-h-12 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">{t(u.who)}</Link>
        </div>
      </SiteShell>
    );
  }
  const role = ROLES[id];
  return (
    <SiteShell brand={VAULT_BRAND}>
      <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold leading-tight">{t(role.label)}</h1>
          <Link to="/vault" className="shrink-0 rounded-full border px-3 py-2 text-sm font-semibold">{t(u.switch)}</Link>
        </div>
        <a href={botLink(role.botWord)} target="_blank" rel="noreferrer"
          className="flex items-center gap-4 rounded-3xl border border-[#25D366]/40 bg-[#25D366]/10 p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#25D366] text-white"><MessageCircle aria-hidden className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold">{t(u.whatsapp)}</span>
            <span className="block text-sm text-muted-foreground">{t(role.botNote)}</span>
            {role.botWord !== "hi" && <span className="mt-1 inline-block rounded-md bg-card px-2 py-0.5 font-mono text-sm font-bold">{t(u.send)}: {role.botWord}</span>}
          </span>
          <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
        </a>
        <ul className="grid grid-cols-2 gap-3">
          {role.buttons.map((b) => {
            const Icon = ICON[b.icon];
            return (
              <li key={b.to}>
                <Link to={b.to} className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-3xl border bg-card p-4 text-center shadow-sm">
                  <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon aria-hidden className="h-6 w-6" /></span>
                  <span className="text-base font-semibold leading-tight">{t(b.label)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </SiteShell>
  );
}
