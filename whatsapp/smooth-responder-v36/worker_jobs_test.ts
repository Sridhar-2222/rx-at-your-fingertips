import { assert, assertEquals } from "jsr:@std/assert@1";
import type { Inbound, Lang, Out } from "./bot.ts";
import { handlePani, type PnMe, type PnOps, type PnSave, type Work } from "./pani.ts";
import { boardOut, handleNeed, type BoardRow, type NeedOps, type NeedSaved, type Urgency } from "./need.ts";
import { supabaseDeps } from "./handler.ts";

// v131-r2 (supervisor #7673948713): synthetic TWO-PARTY test. One in-memory store plays the database:
// poster A asks for a worker (పనివారు కావాలి), worker B says "నాకు పని కావాలి", picks the work, sees A's request,
// taps ✋, A is told and taps 📞, then both get each other's number. Worker C (other work) does not see it.
// The database rules themselves (open + not expired, not own, urgency order, 9 rows) live in pn_board_svc and are
// mirrored here only as far as the bot depends on them.
const A = "919000000001", B = "919000000002", C = "919000000003";
type Req = { id: string; phone: string; skill?: string; urgency?: Urgency; village?: string; status: "draft" | "open" | "filled"; expires: number; name?: string };
function world() {
  const workers = new Map<string, PnMe & { phone: string }>();
  const reqs: Req[] = [];
  const offers: { id: string; request: string; worker: string; shared: boolean }[] = [];
  let seq = 0;
  const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
  const board = (n: string): BoardRow[] => {
    const w = workers.get(n);
    if (!w?.village) return [];
    const rank = { now: 0, today: 1, enquiry: 2 } as const;
    return reqs.filter((r) => r.status === "open" && r.expires > Date.now() && r.phone !== n && r.village === w.village)
      .sort((a, b) => Number(b.skill === w.work || b.skill === "any") - Number(a.skill === w.work || a.skill === "any") || rank[a.urgency!] - rank[b.urgency!])
      .slice(0, 9).map((r) => ({ id: r.id, skill: r.skill!, urgency: r.urgency!, village: r.village }));
  };
  const pani: PnOps = {
    me: (n) => {
      const w = workers.get(n);
      return Promise.resolve(w ? { ...w, known: true, registered: !!w.work && !!w.village && !!w.avail } : { known: false });
    },
    save: (n, p: PnSave) => { workers.set(n, { ...(workers.get(n) ?? { phone: n, known: true }), ...p } as PnMe & { phone: string }); return Promise.resolve({ ok: true }); },
    // same filter as handler.ts (v131): chosen work or "any labour"
    board: (n: string, l: Lang, head?: string, work?: Work) => {
      const rows = board(n);
      return Promise.resolve(boardOut(l, work ? rows.filter((r) => r.skill === work || r.skill === "any") : rows, head ?? ""));
    },
  };
  const need: NeedOps = {
    draft: (n) => { const r = reqs.find((x) => x.phone === n && x.status === "draft"); return Promise.resolve(r ? { id: r.id, skill: r.skill, urgency: r.urgency, has_place: !!r.village } : { id: null }); },
    save: (n, p) => {
      let r = reqs.find((x) => x.phone === n && x.status === "draft");
      if (!r) { r = { id: id(), phone: n, status: "draft", expires: Date.now() + 86_400_000 }; reqs.push(r); }
      Object.assign(r, p.skill ? { skill: p.skill } : {}, p.urgency ? { urgency: p.urgency } : {}, p.village ? { village: p.village } : {}, p.name ? { name: p.name } : {});
      const out: NeedSaved = { ok: true, id: r.id, skill: r.skill, urgency: r.urgency, has_place: !!r.village };
      if (r.skill && r.urgency && r.village) {
        r.status = "open";
        // alerts: workers of that work, same village (the real function also requires activity in the last 24 h)
        const ws = [...workers.values()].filter((w) => w.village === r!.village && (w.work === r!.skill || r!.skill === "any") && w.phone !== n).map((w) => w.phone);
        Object.assign(out, { opened: true, place: r.village, name: r.name ?? null, workers: ws });
      }
      return Promise.resolve(out);
    },
    offer: (request, worker) => {
      const r = reqs.find((x) => x.id === request);
      if (!r || r.status !== "open" || r.expires <= Date.now()) return Promise.resolve({ ok: false, reason: "closed" });
      if (r.phone === worker) return Promise.resolve({ ok: false, reason: "own" });
      let o = offers.find((x) => x.request === request && x.worker === worker); // on conflict: same offer
      if (!o) { o = { id: id(), request, worker, shared: false }; offers.push(o); }
      const w = workers.get(worker);
      return Promise.resolve({ ok: true, offer: o.id, asker: r.phone, skill: r.skill, name: w?.name ?? null, village: w?.village ?? null });
    },
    board: (n) => Promise.resolve(board(n)),
    view: (rid) => { const r = reqs.find((x) => x.id === rid && x.status === "open"); return Promise.resolve(r ? { ok: true, id: r.id, skill: r.skill, urgency: r.urgency, village: r.village, name: r.name ?? null } : { ok: false }); },
    share: (oid, asker) => {
      const o = offers.find((x) => x.id === oid); const r = o && reqs.find((x) => x.id === o.request);
      if (!o || !r) return Promise.resolve({ ok: false, reason: "unknown" });
      if (r.phone !== asker) return Promise.resolve({ ok: false, reason: "not_yours" });
      o.shared = true;
      return Promise.resolve({ ok: true, worker: o.worker, asker: r.phone, skill: r.skill, name: workers.get(o.worker)?.name ?? null });
    },
    skills: () => Promise.resolve({ ok: true }),
  };
  return { pani, need, reqs, offers, workers };
}
const msg = (from: string, text: string, extra: Partial<Inbound> = {}): Inbound => ({ id: "m", from, text, kind: "text", phoneNumberId: null, ...extra });
const ids = (o: Out[]) => o.flatMap((x) => [...(x.buttons ?? []), ...(x.list?.rows ?? [])].map((b) => b.id));
const text = (o: Out[]) => o.map((x) => x.text ?? "").join("\n");
const id0 = (o: Out[], re: RegExp) => ids(o).find((i) => re.test(i))!;

Deno.test("v131 two-party: poster asks → worker picks the work → sees it → ✋ → poster shares → both get numbers", async () => {
  const w = world();
  // B and C are registered workers in Karimnagar (B: cook, C: farm).
  w.workers.set(B, { phone: B, known: true, name: "Ramesh", work: "farm", village: "Karimnagar", avail: "daily" });
  w.workers.set(C, { phone: C, known: true, name: "Suresh", work: "farm", village: "Karimnagar", avail: "daily" });
  // A: పనివారు కావాలి → cook → right now → Karimnagar.
  await handleNeed(msg(A, "ND_START", { name: "Lakshmi" }), "te", w.need);
  await handleNeed(msg(A, "ND_S:cook"), "te", w.need);
  await handleNeed(msg(A, "ND_U:now"), "te", w.need);
  const posted = (await handleNeed(msg(A, "Karimnagar"), "te", w.need))!;
  assert(text(posted).includes("వంట"), text(posted));
  assertEquals(w.reqs.filter((r) => r.status === "open").length, 1);

  // B: నాకు పని కావాలి → the work types (no ready/today/change buttons) → says "వంట పని" by voice.
  let o = (await handlePani(msg(B, "నాకు పని కావాలి"), "te", w.pani))!;
  assert(!ids(o).some((i) => ["PN_READY", "PN_JOBS", "PN_CHANGE"].includes(i)));
  assert(ids(o).includes("PN_W:cook"));
  o = (await handlePani(msg(B, "వంట పని", { viaVoice: true }), "te", w.pani))!;
  const view = id0(o, /^ND_V:/);
  assert(view, "B sees A's request");
  assertEquals(w.workers.get(B)?.work, "cook");

  // C (farm) picks farm work: A's cook request is not shown, and nothing is promised.
  await handlePani(msg(C, "పని"), "te", w.pani);
  const oc = (await handlePani(msg(C, "PN_W:farm"), "te", w.pani))!;
  assert(!ids(oc).some((i) => i.startsWith("ND_V:")));
  assert(text(oc).includes("తర్వాత మళ్లీ") && !text(oc).includes("message వస్తుంది"));

  // B opens the job, taps ✋ → B is told "if they agree"; A gets ✋ with 📞 — no number anywhere yet.
  o = (await handleNeed(msg(B, view), "te", w.need))!;
  const offer = id0(o, /^ND_O:/);
  o = (await handleNeed(msg(B, offer), "te", w.need))!;
  assertEquals(o.find((x) => !x.to)?.text?.includes("ఒప్పుకుంటే"), true);
  const toA = o.find((x) => x.to === A)!;
  assert(toA, "A is told");
  assert(!/\+?91900/.test(text(o)), "no number before the poster agrees");

  // Same tap again: still ONE offer row (DB "on conflict"), but A is told a second time (known issue, reported).
  const again = (await handleNeed(msg(B, offer), "te", w.need))!;
  assertEquals(w.offers.length, 1);
  assertEquals(again.filter((x) => x.to === A).length, 1);

  // Only A can share. B trying A's share button is refused.
  const share = id0([toA], /^ND_G:/);
  const wrong = (await handleNeed(msg(B, share), "te", w.need))!;
  assert(text(wrong).includes("కుదరదు"));
  o = (await handleNeed(msg(A, share), "te", w.need))!;
  assert(text(o.filter((x) => !x.to)).includes(`+${B}`));
  assert(text(o.filter((x) => x.to === B)).includes(`+${A}`));

  // A request that is filled or expired is not offered any more.
  w.reqs[0].status = "filled";
  o = (await handleNeed(msg(B, view), "te", w.need))!;
  assert(text(o).includes("ఈ పని ఇప్పుడు లేదు"));
});

Deno.test("v131 board filter in handler: chosen work or 'any labour' only; 'all work nearby' shows everything", async () => {
  const rows: BoardRow[] = [
    { id: "1", skill: "cook", urgency: "today" }, { id: "2", skill: "farm", urgency: "now" }, { id: "3", skill: "any", urgency: "enquiry" }];
  // deno-lint-ignore no-explicit-any
  const db: any = { from: () => ({}), rpc: (name: string) => Promise.resolve({ data: name === "pn_board_svc" ? rows : null, error: null }) };
  const deps = supabaseDeps(db, () => {}, () => undefined);
  const only = await deps.pani!.board!(B, "te", "", "cook");
  assertEquals(only?.list?.rows.filter((r) => r.id.startsWith("ND_V:")).map((r) => r.id), ["ND_V:1", "ND_V:3"]);
  const all = await deps.pani!.board!(B, "te", "");
  assertEquals(all?.list?.rows.filter((r) => r.id.startsWith("ND_V:")).length, 3);
  // plumb: only the "any labour" row matches
  assertEquals((await deps.pani!.board!(B, "te", "", "plumb"))?.list?.rows.filter((r) => r.id.startsWith("ND_V:")).map((r) => r.id), ["ND_V:3"]);
});
