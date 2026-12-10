// Universal Voice Engine core (issue #576). Business-neutral: it knows HOW to route a spoken request, never WHAT a hospital,
// hotel or shop does. Each business type plugs in a BusinessModule (its intents, who may use them, what is a write).
// No network, no database, no paid service here. Tenant isolation is structural: every call carries one tenantId and can only
// see that tenant's module registration and that tenant's data accessor.
import { voiceCommand, looksSensitive } from "./voiceengine.ts";

export type Audience = "customer" | "staff" | "owner";
export type Actor = { tenantId: string; number: string; audience: Audience };

/** One thing a business lets people ask for by voice. `words` are the bot words it maps to; `write` = changes data (needs confirm). */
export type IntentDef = {
  id: string;                       // e.g. "stock.check", "room.enquiry"
  patterns: RegExp[];               // matched against the normalized spoken text
  audiences: Audience[];            // who may use it (customer enquiries vs internal operations)
  write: boolean;                   // true → engine returns a confirmation request, never executes directly
  slots?: string[];                 // details the flow still has to ask for
};
export type BusinessModule = {
  kind: string;                     // "pharmacy" | "hotel" | "hospital" | "restaurant" | "retail" | ...
  intents: IntentDef[];
};
/** A business that has joined: its tenant id, which module it uses, and its own vocabulary (product, room, menu names). */
export type Tenant = { id: string; name: string; module: string; vocabulary: string[]; voiceEnabled: boolean };

export class VoiceRegistry {
  private modules = new Map<string, BusinessModule>();
  private tenants = new Map<string, Tenant>();
  registerModule(m: BusinessModule) {
    if (this.modules.has(m.kind)) throw new Error("module_exists");
    this.modules.set(m.kind, m);
  }
  onboard(t: Tenant) {
    if (!this.modules.has(t.module)) throw new Error("unknown_module");
    this.tenants.set(t.id, t);
  }
  tenant(id: string) { return this.tenants.get(id) ?? null; }
  moduleOf(id: string) { const t = this.tenants.get(id); return t ? this.modules.get(t.module) ?? null : null; }
}

export type Routed =
  | { kind: "command"; word: string }                                        // role switch / navigation (common to all businesses)
  | { kind: "intent"; tenantId: string; intent: string; write: false }        // read / enquiry: may run now
  | { kind: "confirm"; tenantId: string; intent: string; read_back: string }  // write: read back + one tap before anything changes
  | { kind: "refused"; why: "no_tenant" | "voice_off" | "sensitive" | "not_allowed" | "no_match" };

const norm = (s: string) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();

/** Route one transcript for one actor. Only the actor's own tenant module is consulted. */
export function routeVoice(reg: VoiceRegistry, actor: Actor, heard: string): Routed {
  if (looksSensitive(heard)) return { kind: "refused", why: "sensitive" };
  const cmd = voiceCommand(heard);
  if (cmd) return { kind: "command", word: cmd };
  const t = reg.tenant(actor.tenantId);
  const mod = reg.moduleOf(actor.tenantId);
  if (!t || !mod) return { kind: "refused", why: "no_tenant" };
  if (!t.voiceEnabled) return { kind: "refused", why: "voice_off" };
  const text = norm(heard);
  const hit = mod.intents.find((i) => i.patterns.some((p) => p.test(text)));
  if (!hit) return { kind: "refused", why: "no_match" };
  // owner may do whatever staff may; staff may do whatever customers may; a customer never gets internal operations.
  const rank: Record<Audience, number> = { customer: 0, staff: 1, owner: 2 };
  const ok = hit.audiences.some((a) => rank[actor.audience] >= rank[a]);
  if (!ok) return { kind: "refused", why: "not_allowed" };
  if (hit.write) return { kind: "confirm", tenantId: t.id, intent: hit.id, read_back: `${hit.id}` };
  return { kind: "intent", tenantId: t.id, intent: hit.id, write: false };
}

/** A tenant-scoped data accessor: the only way a module handler reaches data. Constructing it for tenant A cannot read tenant B. */
export function scoped<T>(store: Map<string, T[]>, tenantId: string): { list(): T[]; add(x: T): void } {
  return {
    list: () => [...(store.get(tenantId) ?? [])],
    add: (x) => { store.set(tenantId, [...(store.get(tenantId) ?? []), x]); },
  };
}
