import { useEffect, useState } from "react";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { ArrowLeft, LogIn } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { UploadChoices } from "@/components/upload-choices";
import { ReachGrid } from "@/components/reach-grid";
import { useLang } from "@/lib/i18n";
import { ROLE_IDS, roles } from "@/lib/content";
import { privateTask } from "@/lib/benefit-navigation";
import { guestAction, guestActionKind, guestHasPhoto, guestLinks, guestTitle, guestUi as u } from "@/lib/guest-browsing";

/** No Supabase reads/writes, cloud readers, persistent drafts or private child components in this view. */
export function GuestBrowse() {
  const location = useLocation();
  // Changing page/query drops local input and any open prompt before it could cross scopes.
  return <GuestPage key={location.href} path={location.pathname} />;
}

function GuestPage({ path }: { path: string }) {
  const { t } = useLang();
  const router = useRouter();
  const location = useLocation();
  const [prompt, setPrompt] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = photos.filter((photo) => /^image\/(jpeg|png|webp|gif|heic|heif)$/.test(photo.type)).map((photo) => URL.createObjectURL(photo));
    setUrls(next);
    return () => next.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);
  const action = guestActionKind(path);
  const request = () => { if (guestAction(action) === "sign-in") setPrompt(true); };
  const actionText = action === "order" ? u.order : action === "message" ? u.send : action === "mutation" ? u.change : action === "read" ? u.read : u.save;
  const links = guestLinks(path);
  const task = privateTask(path, (location.search as Record<string, unknown>)["task"]);
  return <SiteShell>
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <nav className="flex flex-wrap gap-2">
        <Button variant="ghost" className="min-h-14" onClick={() => window.history.length > 1 ? router.history.back() : void router.navigate({ to: "/apps" })}><ArrowLeft aria-hidden />{t(u.back)}</Button>
        <Button asChild variant="outline" className="min-h-14"><Link to="/apps">{t(u.apps)}</Link></Button>
      </nav>
      <h1 className="break-words text-3xl font-bold text-primary">{t(guestTitle(path))}</h1>
      <p className="text-sm font-semibold text-muted-foreground">{t(u.guest)}</p>
      <p className="text-muted-foreground">{t(u.private)}</p>
      {path === "/pharmacy" ? <div className="grid grid-cols-2 gap-3">{ROLE_IDS.map((role) => <Button key={role} asChild variant="outline" className="h-auto min-h-20 whitespace-normal text-lg"><Link to={`/${role}`}>{t(roles[role].name)}</Link></Button>)}</div> : null}
      {path === "/my-health" && <ReachGrid kind="patient" />}
      {links.length > 0 && <nav className="grid grid-cols-2 gap-3">{links.map((link) => <Button asChild key={link.to + link.label.en} variant="outline" className="h-auto min-h-20 whitespace-normal text-lg"><Link to={link.to} search={link.search}>{t(link.label)}</Link></Button>)}</nav>}
      {path !== "/pharmacy" && !path.startsWith("/reach/") && path !== "/biz" && <>
        {action === "read" ? <p>{t(u.reports)}</p> : <div className="space-y-3">
          <label className="block font-semibold">{t(u.details)}<textarea className="mt-2 min-h-28 w-full rounded-md border border-input bg-background p-3" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold">{t(u.quantity)}<input type="number" min="0" className="mt-2 min-h-14 w-full rounded-md border border-input bg-background p-3" /></label>
            <label className="block font-semibold">{t(u.amount)}<input type="number" min="0" step="0.01" className="mt-2 min-h-14 w-full rounded-md border border-input bg-background p-3" /></label>
          </div>
        </div>}
        {guestHasPhoto(path) && <div className="space-y-3">
          <h2 className="font-semibold">{t(u.photo)}</h2>
          <UploadChoices onFiles={(files) => setPhotos((previous) => [...previous, ...files].slice(0, 3))} disabled={photos.length >= 3} />
          <p className="text-sm text-muted-foreground">{t(u.localPhoto)}</p>
          <div className="grid grid-cols-2 gap-3">{urls.map((url) => <img key={url} src={url} alt={t(u.photo)} className="aspect-square w-full rounded-md object-contain" />)}</div>
          {photos.length > 0 && <><ul>{photos.map((photo, i) => <li key={i} className="break-all text-sm">{photo.name}</li>)}</ul><Button variant="outline" className="min-h-14" onClick={() => setPhotos([])}>{t(u.remove)}</Button></>}
        </div>}
        <Button className="h-auto min-h-14 w-full whitespace-normal text-lg" onClick={request}>{t(actionText)}</Button>
      </>}
      <Button asChild variant="link" className="min-h-14"><Link to="/features">{t({ en: "All features", te: "అన్ని ఫీచర్లు" })}</Link></Button>
    </div>
    <Dialog open={prompt} onOpenChange={setPrompt}>
      <DialogContent className="max-w-md">
        <DialogTitle>{t(u.signIn)}</DialogTitle>
        <DialogDescription>{t(u.prompt)}</DialogDescription>
        <Button asChild className="min-h-14"><Link to="/auth" search={{ next: path, ...(task ? { task } : {}) }}><LogIn aria-hidden />{t(u.signIn)}</Link></Button>
        <Button variant="outline" className="min-h-14" onClick={() => setPrompt(false)}>{t(u.continue)}</Button>
        <Button variant="ghost" className="min-h-14" onClick={() => setPrompt(false)}>{t(u.back)}</Button>
      </DialogContent>
    </Dialog>
  </SiteShell>;
}