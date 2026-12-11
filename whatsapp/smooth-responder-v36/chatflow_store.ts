// Chatflow Builder slice 2: how the bot reads the published Hi menu without ever slowing or breaking "Hi".
// The read is cached for CACHE_MS, bounded by TIMEOUT_MS, and ANY problem (no row, error, slow, invalid) yields null, so the
// built-in menu is used. Pure and injectable: the real reader is passed in, so this file has no database import.
import type { Lang, Out } from "./bot.ts";
import { checkChatflow, menuFrom, type Chatflow } from "./chatflow.ts";

export const CACHE_MS = 60_000;
export const TIMEOUT_MS = 800;

export interface ChatflowStore { get(): Promise<Chatflow | null> }

/** Wrap a raw reader (returns the stored JSON or null) into a cached, time-bounded, validated store. */
export function cachedChatflow(read: () => Promise<unknown>, now: () => number = Date.now): ChatflowStore {
  let value: Chatflow | null = null;
  let at = -Infinity;
  let inflight: Promise<void> | null = null;
  const refresh = () => {
    if (inflight) return inflight;
    inflight = (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const raw = await Promise.race([
          Promise.resolve().then(read),
          new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error("timeout")), TIMEOUT_MS); }),
        ]);
        const c = raw == null ? null : checkChatflow(raw);
        value = c && c.ok ? c.flow : null;
      } catch { /* keep the last good value; a failed refresh never changes the menu */ }
      finally { if (timer) clearTimeout(timer); at = now(); inflight = null; }
    })();
    return inflight;
  };
  return {
    async get() {
      if (now() - at >= CACHE_MS) {
        if (at === -Infinity) await refresh(); // first call waits (bounded); later refreshes happen behind the answer
        else void refresh();
      }
      return value;
    },
  };
}

/** The Hi menu to send: the published one if there is one, else today's built-in menu. Never throws. */
export async function hiMenu(store: ChatflowStore | undefined, lang: Lang): Promise<Out[]> {
  let flow: Chatflow | null = null;
  try { flow = store ? await store.get() : null; } catch { flow = null; }
  return menuFrom(flow, lang);
}
