import { assert, assertEquals } from "jsr:@std/assert@1";
import { handleTemple, type TempleOps, type TUser } from "./temple.ts";
import { newcomerTempleButton, isTempleWord } from "./newcomer.ts";
import { outBody, type Inbound } from "./bot.ts";
import { planEntry } from "./entry.ts";
import { homeTap, roleFromWords } from "./homemenu.ts";

const N = "919000000009";
const msg = (text: string, extra: Partial<Inbound> = {}): Inbound => ({ id: "m1", from: N, text, kind: "text", phoneNumberId: "p1", ...extra });
function ops(u: TUser | null) {
  const saved: Partial<TUser>[] = [];
  const o = { user: async () => u, saveUser: async (_n: string, p: Partial<TUser>) => { saved.push(p); } } as unknown as TempleOps;
  return { o, saved };
}
const user = (p: Partial<TUser>): TUser => ({ phone_e164: N, display_name: null, role: "watcher", language: "te", state: null, state_data: {}, registered_at: null, last_at: null, ...p });
const WORDS = ["SANATANA", "sanatana ai", "temple", "గుడి", "దేవాలయం", "దేవాలయాలు", "సనాతన"];

Deno.test("stage 1: a new number with a Temple word gets ONE plain public page button (exact payload)", async () => {
  for (const t of WORDS) {
    const { o, saved } = ops(null);
    const out = await newcomerTempleButton(msg(t), "te", o);
    assert(out && out.length === 1, `${t}: one message`);
    const cta = out![0]!.cta!;
    assertEquals(cta.url, "https://rx-fingertip.lovable.app/temple/space"); // public, no code/claim/phone/token
    assert(!/[?#]/.test(cta.url), "no query or fragment");
    assert(cta.button.length <= 20, "label limit");
    assert(!out![0]!.list && !out![0]!.buttons && !out![0]!.flow, "no menu, buttons or flow after the CTA");
    assertEquals(saved.length, 0, "no state written for a user with no row");
    const body = outBody(out![0]!, N)!;
    assertEquals((body as { interactive: { type: string; action: { name: string } } }).interactive.type, "cta_url");
    assertEquals((body as { interactive: { action: { name: string } } }).interactive.action.name, "cta_url");
  }
});

Deno.test("stage 2: stale registration state is bypassed, only the temple waiting step is cleared, handler terminates", async () => {
  const u = user({ state: "reg_name", state_data: { code: "TD-ABC123", keep: 1 }, display_name: "Asha" });
  const { o, saved } = ops(u);
  const out = await newcomerTempleButton(msg("దేవాలయాలు"), "te", o);
  assert(out && out[0]!.cta, "button wins over the stale prompt");
  assertEquals(saved, [{ state: null, state_data: {} }]); // nothing else: no name, role, language, registered_at, events
  // the old handler would have kept asking:
  const old = await handleTemple(msg("సనాతన"), "te", ops(user({ state: "reg_name" })).o);
  assert(old !== undefined && !old.some((x) => x.cta && /temple\/space$/.test(x.cta.url)), "control: old code does not give the plain button");
});

Deno.test("stage 3: registered numbers, the Pujari word (TEMPLE SCREEN), invite codes, media, menu ids and other words are NOT touched", async () => {
  const reg = ops(user({ registered_at: "2026-12-01T00:00:00Z" }));
  assertEquals(await newcomerTempleButton(msg("SANATANA"), "te", reg.o), undefined);
  for (const t of ["TEMPLE SCREEN", "గుడి స్క్రీన్", "PUJARI", "TD-ABC123", "td:w_temples", "hm.r.devotee", "Hi", "0", "STOP", "ENGLISH", "TELUGU", "my name is Ravi", "JOBS", "SHOP"]) {
    assertEquals(await newcomerTempleButton(msg(t), "te", ops(null).o), undefined, t);
  }
  assertEquals(await newcomerTempleButton(msg("temple", { media: { kind: "image", id: "x" } as never }), "te", ops(null).o), undefined);
  assertEquals(await newcomerTempleButton(msg("temple", { flow: { token: "td:reg", data: {} } }), "te", ops(null).o), undefined);
});

Deno.test("words: plural దేవాలయాలు is a temple word; chat words are not", () => {
  assert(isTempleWord("దేవాలయాలు") && isTempleWord("SANATANA"));
  assert(!isTempleWord("hi") && !isTempleWord("jobs") && !isTempleWord("stop"));
});

Deno.test("precedence: the steps that run BEFORE the temple step do not claim the Temple words (so the button is reached)", () => {
  for (const t of WORDS) {
    assertEquals(planEntry({ text: t, media: false, lang: "te", pref: null, rideOpen: false, jobsWaiting: false }), undefined, `entry plan claims ${t}`);
    assertEquals(homeTap({ text: t, media: undefined } as never, "te"), null, `homeTap claims ${t}`);
  }
  // the Temple row (hm.r.devotee) runs the word SANATANA through the hook chain, so the same word must be a Temple word
  assert(isTempleWord("SANATANA"));
  assertEquals(roleFromWords("Hi Sanatana AI"), "hm.r.devotee");
});
