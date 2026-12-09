// v108 entry fix (owner approval 9 Dec 2026 via supervisor #7555133146: "implement actual service button ID interception before
// stale state/AI for new and returning users, terminal return"; "registered devotees' temple words including దేవాలయాలు open the
// existing secure signed-in page CTA, new devotees public page CTA; no subsequent questions"). DEVELOPMENT BRANCH ONLY: not
// deployed, not merged, bundle not rebuilt.
// The Temple row id (hm.r.devotee) and the devotee words (Sanatana, temple, గుడి, దేవాలయం, దేవాలయాలు, దర్శనం …) are answered HERE,
// at the top of the hook chain, before bizbot / temple registration / waiting steps / AI:
//   * number without finished chat registration -> the plain public page button (no code, no claim) - never the language question;
//   * registered number -> the EXISTING signed-in button (the td:space path, one-time link bound to the number);
//     if that link cannot be made -> the public page button (never the chat services list, never an error loop).
// The reply is returned as-is (terminal): no menu, buttons, list, AI or question follows.
// Unchanged on purpose: Pujari (word TEMPLE SCREEN / hm.r.pujari), invite codes TD-…, media, Flow replies, td: ids already in a
// chat menu, STOP/START/ENGLISH/TELUGU (they never reach the hook chain), other roles. A registered number that is in the middle of
// a temple step (e.g. typing a blessing) and TYPES a word keeps that step (the word may be its answer); tapping the row always wins.
import type { Inbound, Lang, Out } from "./bot.ts";
import { roleScreen } from "./homemenu.ts";
import { ENTRY, SPACE, handleTemple, type TempleOps } from "./temple.ts";

export const TEMPLE_ROW_ID = "hm.r.devotee";
const norm = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();
// WEB words (TEMPLE SCREEN, గుడి స్క్రీన్…) are NOT included: the Pujari row uses TEMPLE SCREEN and keeps its strong sign-in.
export const isTempleWord = (text: string) => SPACE.test(text) || ENTRY.test(text);

export async function templeEntryButton(m: Pick<Inbound, "from" | "text" | "media" | "flow" | "id" | "kind" | "phoneNumberId">, lang: Lang, ops: TempleOps): Promise<Out[] | undefined> {
  if (m.media || m.flow) return undefined;
  const text = norm(m.text ?? "");
  const isRow = text === TEMPLE_ROW_ID;
  if (!isRow && !isTempleWord(text)) return undefined;
  const publicPage = (): Out[] | undefined => roleScreen(TEMPLE_ROW_ID, lang) ?? undefined; // plain cta_url to /temple/space
  const u = await ops.user(m.from);
  if (!u?.registered_at) {
    // Only this number's half-finished chat sign-up step is dropped (state only; name, invite code, counters, events stay).
    if (u && typeof u.state === "string" && u.state.startsWith("reg_")) await ops.saveUser(m.from, { state: null });
    return publicPage();
  }
  if (!isRow && u.state && u.state !== "menu") return undefined; // typed word during a temple step: leave to the old code
  const out = await handleTemple({ ...(m as Inbound), text: "SANATANA" }, lang, ops).catch(() => undefined);
  if (out && out.some((o) => o.cta)) return out; // the existing signed-in one-time button
  return publicPage(); // link could not be made: public page, not the chat list
}
