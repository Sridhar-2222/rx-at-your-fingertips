import { backToWhatsApp } from "./wa-go";

// Exit button (owner, 8 Dec 2026: "Got to create an exit button, leave button within app"; the bot leads INTO pages,
// a page only needs a way OUT). One button replaces the "← Back to WhatsApp" strip. It never signs anyone out:
// the PIN / saved sign-in stays, so the next tap in WhatsApp opens the page again.
// A web page cannot always close itself, so Exit tries to close and, if the page is still there, leaves to the
// place the person came from: the WhatsApp chat for a visit that started from a bot link, else the front page.

export const exitText = { te: "బయటకు", en: "Exit" };
export const exitLabel = { te: "బయటకు వెళ్ళండి", en: "Leave this page" };

export type ExitWay = "whatsapp" | "home";

/** Where Exit leaves to when the page cannot close itself. */
export function exitWay(fromWhatsApp: boolean): ExitWay {
  return fromWhatsApp ? "whatsapp" : "home";
}

export function exitTarget(way: ExitWay): string {
  return way === "whatsapp" ? backToWhatsApp() : "/";
}

/** Shown to people who are "inside" (came from a bot link, or use the installed app); never on entry pages. */
export function showsExit(o: { fromWhatsApp: boolean; native: boolean; pathname: string }): boolean {
  if (!o.fromWhatsApp && !o.native) return false;
  const p = o.pathname;
  if (p === "/" || p === "/auth" || p.startsWith("/go/")) return false;
  return true;
}
