// v36 — chat only (owner, 30 Nov 2026: "keep those features which can be performed only on BOT and remove everything
// else"). The bot's own replies were changed one by one to stop pointing at pages; this is the safety net in the sender:
// any link to OUR pages that is still left in a message is cut out (with the words leading up to it), so no reply can
// send someone to a hidden page. The link page for joining an email account to this number stays (/whatsapp-link).
// Other sites (wa.me, maps, signed file links) are untouched.

export const OWN_HOSTS = ["rx-fingertip.lovable.app", "fingertip-vault.lovable.app", "project--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app"];
// v46: the Temple Doorway screen is kept open in bot-only mode (its one-time sign-in link comes from the bot).
// v56: the Circles page (/circle) is kept too (one-time link from the typed word SCREEN CIRCLE in Circles).
// v54: the driver page is kept too (its one-time sign-in link comes from the driver menu button "స్క్రీన్").
export const KEPT_PATHS = ["/whatsapp-link", "/temple", "/driver", "/circle", "/ananda"];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The hosts to cut: the fixed ones plus the configured app address. */
export function hostsFrom(appUrl?: string | null): string[] {
  const out = new Set(OWN_HOSTS);
  try { if (appUrl) out.add(new URL(appUrl).host); } catch { /* not a URL: fixed list only */ }
  return [...out];
}

/** Text with links to our pages removed. Returns the cleaned text and how many links were cut. */
export function stripPageLinks(text: string, hosts: string[]): { text: string; cut: number } {
  const re = new RegExp(`https?://(?:${hosts.map(esc).join("|")})(/[^\\s)]*)?`, "gi");
  let cut = 0;
  const orig = text.split("\n");
  const lines = orig.map((line) => {
    let out = line;
    for (const m of [...line.matchAll(re)]) {
      const path = m[1] ?? "/";
      if (KEPT_PATHS.some((k) => path === k || path.startsWith(`${k}?`) || path.startsWith(`${k}/`))) continue;
      cut++;
      const at = out.indexOf(m[0]);
      if (at < 0) continue;
      // Cut back to the start of the sentence that leads to the link ("Shop page: <link>", "For now join here: <link>").
      const before = out.slice(0, at);
      const b = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "), before.lastIndexOf("? "), before.lastIndexOf("। "));
      const keep = b >= 0 ? before.slice(0, b + 1) : "";
      out = (keep + out.slice(at + m[0].length)).replace(/^\s*[:\-–—,]\s*/, "");
    }
    return out;
  });
  if (!cut) return { text, cut };
  // A line that held a cut link and has nothing left but marks is dropped; lines that were blank to begin with stay.
  const kept = lines.filter((l, i) => l === orig[i] || !/^[\s:\-–—🔗🔐👉•]*$/u.test(l));
  const joined = kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text: joined || "0 = Menu", cut };
}

/** Applies stripPageLinks to every text a WhatsApp message body can carry (text, interactive body, captions). */
export function cleanBody(body: unknown, hosts: string[]): { body: unknown; cut: number } {
  let cut = 0;
  const fix = (s: unknown) => { if (typeof s !== "string") return s; const r = stripPageLinks(s, hosts); cut += r.cut; return r.text; };
  const b = structuredClone(body) as Record<string, any>;
  if (b?.text?.body !== undefined) b.text.body = fix(b.text.body);
  if (b?.interactive?.body?.text !== undefined) b.interactive.body.text = fix(b.interactive.body.text);
  if (b?.interactive?.footer?.text !== undefined) b.interactive.footer.text = fix(b.interactive.footer.text);
  for (const k of ["image", "document", "video"]) if (b?.[k]?.caption !== undefined) b[k].caption = fix(b[k].caption);
  return { body: b, cut };
}
