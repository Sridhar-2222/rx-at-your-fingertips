import { describe, expect, test } from "bun:test";
import { AiRunGuard, photoSnapshot, type AiScope } from "./ai-run-guard";

const scope = (o: Partial<AiScope> = {}): AiScope => ({ draft: "d1", biz: "b1", user: "u1", photos: photoSnapshot([{ path: "b1/d1/a.jpg" }]), step: "details", recorded: false, ...o });

/** Simulates the screen: an AI request whose answer arrives after something else happened. */
async function lateAnswer(guard: AiRunGuard, between: (g: AiRunGuard) => AiScope) {
  const run = guard.start(scope());
  let fields: Record<string, string> = { batch: "TYPED" };
  const answer = new Promise<void>((r) => setTimeout(r, 5));
  const now = between(guard);
  await answer;
  if (guard.accept(run.token, now)) fields = { batch: "AI" };
  return { fields, aborted: run.signal.aborted };
}

describe("Gemma late answers", () => {
  test("applied when nothing changed", async () => {
    expect((await lateAnswer(new AiRunGuard(), () => scope())).fields.batch).toBe("AI");
  });
  test("late answer after Save to stock never changes recorded fields", async () => {
    const r = await lateAnswer(new AiRunGuard(), (g) => { g.cancel(); return scope({ recorded: true }); });
    expect(r.fields.batch).toBe("TYPED"); expect(r.aborted).toBe(true);
  });
  test("recorded state alone blocks the answer even without cancel", async () => {
    expect((await lateAnswer(new AiRunGuard(), () => scope({ recorded: true }))).fields.batch).toBe("TYPED");
  });
  test("late answer after changing photos is dropped", async () => {
    const r = await lateAnswer(new AiRunGuard(), (g) => { g.cancel(); return scope({ photos: photoSnapshot([{ path: "b1/d1/b.jpg" }]) }); });
    expect(r.fields.batch).toBe("TYPED"); expect(r.aborted).toBe(true);
    // Even if cancel were missed, a different photo snapshot is refused.
    expect((await lateAnswer(new AiRunGuard(), () => scope({ photos: "other" }))).fields.batch).toBe("TYPED");
  });
  test("other draft, shop, user or leaving details step is dropped", async () => {
    for (const o of [{ draft: "d2" }, { biz: "b2" }, { user: "u2" }, { step: "photos" }]) {
      expect((await lateAnswer(new AiRunGuard(), () => scope(o))).fields.batch).toBe("TYPED");
    }
  });
  test("a newer run makes the older answer stale", async () => {
    const g = new AiRunGuard();
    const old = g.start(scope());
    const fresh = g.start(scope());
    expect(old.signal.aborted).toBe(true);
    expect(g.accept(old.token, scope())).toBe(false);
    expect(g.accept(fresh.token, scope())).toBe(true);
  });
});
