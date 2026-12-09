// v108 entry fix, R1 (supervisor 9 Dec 2026: "public-page-first ... Hi -> service selection -> ONE native Open App CTA pointing to
// the canonical public Temple home, no signed claim or registration prerequisite for public browsing, no subsequent bot
// questions/AI/menu"). PREPARATION ONLY: not deployed, not merged.
// Problem (v106 source trace): handleTemple answers a number that has not finished chat registration with the language
// question BEFORE it reaches the page-button branches, so a new number never gets the button.
// Fix: for such a number, ONLY an exact Temple word (the devotee words: Sanatana, temple, గుడి, దేవాలయం/దేవాలయాలు … — not the Pujari word) gets the existing
// plain page button (roleScreen, public /temple/space, no code, no claim). Everything else is left to the old code.
// Registered numbers are untouched (their SANATANA / TEMPLE SCREEN words keep the signed-in button).
import type { Inbound, Lang, Out } from "./bot.ts";
import { roleScreen } from "./homemenu.ts";
import { ENTRY, SPACE, type TempleOps } from "./temple.ts";

const norm = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();
/** True for the plain words that open the Temple page (no media, no codes, no menu ids). */
// WEB words (TEMPLE SCREEN, గుడి స్క్రీన్…) are deliberately NOT included: the Pujari row uses TEMPLE SCREEN, and the Pujari path must keep its
// existing strong sign-in (device key + per-action database check), so it is unchanged by this patch.
export const isTempleWord = (text: string) => SPACE.test(text) || ENTRY.test(text);

export async function newcomerTempleButton(m: Pick<Inbound, "from" | "text" | "media" | "flow">, lang: Lang, ops: Pick<TempleOps, "user" | "saveUser">): Promise<Out[] | undefined> {
  if (m.media || m.flow) return undefined;
  const text = norm(m.text ?? "");
  if (!isTempleWord(text)) return undefined;
  const u = await ops.user(m.from);
  if (u?.registered_at) return undefined; // existing signed-in behaviour unchanged
  const page = roleScreen("hm.r.devotee", lang);
  if (!page) return undefined; // never swallow the message without answering
  // Only the temple's own waiting step of this number is cleared (never profile, events, invites or other hooks' state).
  if (u && typeof u.state === "string" && u.state.startsWith("reg_")) await ops.saveUser(m.from, { state: null, state_data: {} });
  return page;
}
