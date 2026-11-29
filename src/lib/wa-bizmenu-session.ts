// Prototype (test copy only, not wired into the live bot, not deployed).
// A tiny conversation state machine on top of wa-bizmenu.ts: login by
// "<business name> <4-digit code>", then the 1–9 menu for that person.
// Business and member data here are fake; the real one would come from the database.

import { parseLogin, routeChoice, menuText, memberName, type Member } from "./wa-bizmenu";

export type Business = {
  name: string;
  members: { code: string; member: Member }[];
};

export type State = { stage: "login" } | { stage: "menu"; business: string; member: Member };

export type Turn = { state: State; replies: string[] };

export function startState(): State {
  return { stage: "login" };
}

const LOGIN_HELP = "Send your business name and your 4-digit code, for example: Mega Pharmacy 1234";

export function findLogin(businesses: Business[], name: string, code: string): { business: string; member: Member } | null {
  const want = name.toLowerCase().replace(/\s+/g, " ");
  for (const b of businesses) {
    if (b.name.toLowerCase().replace(/\s+/g, " ") !== want) continue;
    const hit = b.members.find((m) => m.code === code);
    if (hit) return { business: b.name, member: hit.member };
  }
  return null;
}

export function handleMessage(state: State, text: string, businesses: Business[], appBase: string): Turn {
  if (state.stage === "login") {
    const login = parseLogin(text);
    if (!login) return { state, replies: [LOGIN_HELP] };
    const found = findLogin(businesses, login.name, login.code);
    if (!found) {
      return { state, replies: ["Name or code not found. Check both and try again."] };
    }
    return {
      state: { stage: "menu", business: found.business, member: found.member },
      replies: [`Signed in as ${memberName(found.member)}.`, menuText(found.business, found.member)],
    };
  }
  const r = routeChoice(state.business, state.member, text, appBase);
  if (r.kind === "menu" || r.kind === "unknown" || r.kind === "denied") return { state, replies: [r.text] };
  if (r.kind === "bot") return { state, replies: [`${r.item.label}: (answered in chat, demo)`, "Send 0 for the menu."] };
  return { state, replies: [r.text] };
}
