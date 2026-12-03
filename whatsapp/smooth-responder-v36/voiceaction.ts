// Workstream 8 + 3 (#576): typed allowlisted actions with permission, confirmation, idempotency, audit, cancel/recover and
// read-after-write; resumable tasks with corrections. Pure: all effects go through injected ports, so tests need no database.
import type { Audience } from "./voicecore.ts";

export type ActionDef<A = Record<string, string>> = {
  id: string;
  audiences: Audience[];
  write: boolean;
  slots: string[];                                  // required arguments, asked one at a time
  validate?: (args: A) => string | null;            // null = ok, else a short reason
  run: (tenantId: string, args: A) => Promise<{ id: string }>;      // performs the write, returns the created record id
  read: (tenantId: string, id: string) => Promise<A | null>;        // read-after-write
};
export type AuditRow = { at: number; tenantId: string; actor: string; action: string; outcome: string; key?: string };
export type Task = { key: string; tenantId: string; actor: string; action: string; args: Record<string, string>; state: "collecting" | "confirming" | "done" | "cancelled"; at: number; resultId?: string };

const RANK: Record<Audience, number> = { customer: 0, staff: 1, owner: 2 };
const TASK_TTL = 30 * 60_000;

export class ActionEngine {
  private defs = new Map<string, ActionDef>();
  private tasks = new Map<string, Task>();          // one open task per tenant+actor (resumable)
  private done = new Map<string, string>();         // idempotency: key -> result id
  audit: AuditRow[] = [];
  register(d: ActionDef) { if (this.defs.has(d.id)) throw new Error("action_exists"); this.defs.set(d.id, d); }
  private tk(t: string, a: string) { return `${t}\u0000${a}`; }
  private log(now: number, t: Task, outcome: string) { this.audit.push({ at: now, tenantId: t.tenantId, actor: t.actor, action: t.action, outcome, key: t.key }); }

  /** Start (or resume) a task. A different tenant's actor can never see or resume it. */
  start(tenantId: string, actor: string, audience: Audience, action: string, now: number): { ok: true; task: Task; resumed: boolean } | { ok: false; why: "unknown_action" | "not_allowed" } {
    const d = this.defs.get(action);
    if (!d) return { ok: false, why: "unknown_action" };
    if (!d.audiences.some((a) => RANK[audience] >= RANK[a])) { this.audit.push({ at: now, tenantId, actor, action, outcome: "denied" }); return { ok: false, why: "not_allowed" }; }
    const open = this.tasks.get(this.tk(tenantId, actor));
    if (open && open.action === action && open.state !== "done" && open.state !== "cancelled" && now - open.at < TASK_TTL) return { ok: true, task: open, resumed: true };
    const task: Task = { key: `${tenantId}:${actor}:${action}:${now}`, tenantId, actor, action, args: {}, state: "collecting", at: now };
    this.tasks.set(this.tk(tenantId, actor), task);
    return { ok: true, task, resumed: false };
  }
  /** Fill or CORRECT a slot ("no, 3 strips not 2" simply sets qty again). Returns the next missing slot, or "confirm" when complete. */
  fill(tenantId: string, actor: string, slot: string, value: string, now: number): { next: string } | { error: string } {
    const t = this.tasks.get(this.tk(tenantId, actor));
    if (!t || t.state === "done" || t.state === "cancelled") return { error: "no_task" };
    const d = this.defs.get(t.action)!;
    if (!d.slots.includes(slot)) return { error: "unknown_slot" };
    t.args[slot] = value.slice(0, 200); t.at = now; t.state = "collecting";
    const missing = d.slots.find((s) => !t.args[s]);
    if (missing) return { next: missing };
    const bad = d.validate?.(t.args); if (bad) { delete t.args[slot]; return { error: bad }; }
    t.state = "confirming"; return { next: "confirm" };
  }
  task(tenantId: string, actor: string) { return this.tasks.get(this.tk(tenantId, actor)) ?? null; }
  cancel(tenantId: string, actor: string, now: number) { const t = this.tasks.get(this.tk(tenantId, actor)); if (!t) return false; t.state = "cancelled"; this.log(now, t, "cancelled"); return true; }
  /** Execute only from "confirming", once per task key (a repeated "yes" or a duplicate delivery returns the same record). */
  async confirm(tenantId: string, actor: string, now: number): Promise<{ ok: true; id: string; verified: boolean; repeat: boolean } | { ok: false; why: "no_task" | "not_ready" | "failed" }> {
    const t = this.tasks.get(this.tk(tenantId, actor));
    if (!t || t.tenantId !== tenantId) return { ok: false, why: "no_task" };
    const prior = this.done.get(t.key);
    if (prior) return { ok: true, id: prior, verified: true, repeat: true };
    if (t.state !== "confirming" || now - t.at > TASK_TTL) return { ok: false, why: "not_ready" };
    const d = this.defs.get(t.action)!;
    try {
      const r = await d.run(tenantId, { ...t.args });
      this.done.set(t.key, r.id); t.state = "done"; t.resultId = r.id;
      const back = await d.read(tenantId, r.id);
      const verified = !!back && Object.entries(t.args).every(([k, v]) => (back as Record<string, string>)[k] === v);
      this.log(now, t, verified ? "done" : "done_unverified");
      return { ok: true, id: r.id, verified, repeat: false };
    } catch { this.log(now, t, "failed"); return { ok: false, why: "failed" }; }
  }
}
