import { createFileRoute } from "@tanstack/react-router";
// Bharose screens hub: the page behind the bot's "Fingertip screen" button. Every kept screen, Telugu first, one tap each.
import { useEffect } from "react";
import { SCREENS } from "@/lib/screens-hub";

export const Route = createFileRoute("/screens")({
  head: () => ({ meta: [{ title: "భరోసే AI స్క్రీన్లు" }, { name: "robots", content: "noindex" }, { name: "referrer", content: "no-referrer" }] }),
  component: ScreensPage,
});
function ScreensPage() {
  useEffect(() => { document.documentElement.lang = "te"; }, []);
  return (
    <main className="mx-auto max-w-md space-y-3 p-4">
      <h1 className="text-2xl font-bold">భరోసే AI స్క్రీన్లు</h1>
      {SCREENS.map((s) => (
        <a key={s.href} href={s.href} className="flex items-center gap-3 rounded-2xl border p-4 text-lg font-semibold">
          <span className="text-2xl" aria-hidden>{s.icon}</span><span>{s.te}</span>
        </a>))}
      <p className="text-xs">ఆటో బుకింగ్, డ్రైవర్, సర్కిల్స్ పోస్టింగ్ WhatsApp చాట్ నుంచి వచ్చే బటన్ ద్వారా తెరుచుకుంటాయి.</p>
    </main>
  );
}
