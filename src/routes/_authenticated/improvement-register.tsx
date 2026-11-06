import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { BackHome } from "@/components/task-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loading, LoadFailed } from "@/components/net-status";
import { usePlatformOwner } from "@/hooks/use-platform-owner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { loadImprovementObservations, saveImprovementObservation, IMPROVEMENT_PRIORITIES, IMPROVEMENT_STATUSES, type ImprovementObservation, type ImprovementPriority, type ImprovementStatus } from "@/lib/improvement-register";

export const Route = createFileRoute("/_authenticated/improvement-register")({ component: ImprovementRegisterPage });

function ImprovementRegisterPage() {
  const { isOwner, userId, checking } = usePlatformOwner();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ImprovementStatus | "">("");
  const [priority, setPriority] = useState<ImprovementPriority | "">("");
  const query = useQuery({ queryKey: ["owner-observations-register", userId], enabled: !!userId && !checking, queryFn: () => loadImprovementObservations() });
  const rows = useMemo(() => (userId && !checking ? query.data ?? [] : []).filter(row => (!status || row.status === status) && (!priority || row.priority === priority) && (!search.trim() || `${row.department} ${row.service}`.toLowerCase().includes(search.trim().toLowerCase()))), [query.data, search, status, priority, userId, checking]);
  return <SiteShell><main className="mx-auto max-w-4xl space-y-5 px-4 py-6"><BackHome /><header><h1 className="text-3xl font-bold text-primary">Improvement register</h1><p className="text-muted-foreground">Private observations and accountable follow-up. {isOwner ? "Platform-owner view: all rows." : "Your rows only."}</p></header><div className="grid gap-2 sm:grid-cols-3"><Input placeholder="Search department or service" value={search} onChange={e => setSearch(e.target.value)} /><select aria-label="Observation status" className="min-h-12 rounded-lg border-2 border-input bg-background px-3" value={status} onChange={e => setStatus(e.target.value as ImprovementStatus | "")}><option value="">All statuses</option>{IMPROVEMENT_STATUSES.map(value => <option key={value} value={value}>{value}</option>)}</select><select aria-label="Observation status" className="min-h-12 rounded-lg border-2 border-input bg-background px-3" value={priority} onChange={e => setPriority(e.target.value as ImprovementPriority | "")}><option value="">All priorities</option>{IMPROVEMENT_PRIORITIES.map(value => <option key={value} value={value}>{value}</option>)}</select></div>{query.isLoading && <Loading />}{query.error && <LoadFailed onRetry={() => void query.refetch()} />}{!query.isLoading && !query.error && !rows.length && <p className="rounded-xl border bg-card p-4">No observations match these filters.</p>}<ul className="space-y-4">{rows.map(row => <ObservationCard key={`${userId}:${row.id}:${row.updated_at}`} row={row} editable={isOwner} onSaved={async () => { await qc.invalidateQueries({ queryKey: ["owner-observations-register"] }); }} />)}</ul></main></SiteShell>;
}

function ObservationCard({ row, editable, onSaved }: { row: ImprovementObservation; editable: boolean; onSaved: () => Promise<void> }) {
  const [status, setStatus] = useState(row.status);
  const [response, setResponse] = useState(row.developer_response ?? "");
  const [resolution, setResolution] = useState(row.resolution_notes ?? "");
  const [working, setWorking] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState(false);
  async function save() { if (working) return; setWorking(true); setSaveMessage(""); setSaveError(false); try { await saveImprovementObservation({ route: row.route, department: row.department, service: row.service, observation: row.observation, priority: row.priority, status, responsibility: row.responsibility, external_dependency: row.external_dependency, developer_response: response || null, resolution_notes: resolution || null }, row.id); await onSaved(); setSaveMessage("Saved to the private register."); } catch { setSaveError(true); setSaveMessage("Could not save. Your changes are still here; try again."); } finally { setWorking(false); } }
  return <li className="space-y-3 rounded-2xl border-2 border-primary/15 bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="font-semibold text-primary">{row.department || "Unassigned department"} · {row.service || "Unassigned service"}</div><span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-bold">{row.priority} · {row.status}</span></div><p className="text-sm text-muted-foreground">{row.route} · {new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"}</p><p className="whitespace-pre-wrap break-words">{row.observation}</p><dl className="grid gap-2 text-sm sm:grid-cols-2"><div><dt className="font-semibold">Responsibility</dt><dd>{row.responsibility || "—"}</dd></div><div><dt className="font-semibold">External dependency</dt><dd>{row.external_dependency || "—"}</dd></div></dl>{editable && <div className="space-y-2 border-t pt-3"><select aria-label="Observation status" className="min-h-12 w-full rounded-lg border-2 border-input bg-background px-3" value={status} onChange={e => setStatus(e.target.value as ImprovementStatus)}>{IMPROVEMENT_STATUSES.map(value => <option key={value} value={value}>{value}</option>)}</select><Textarea aria-label="Developer response" placeholder="Developer response" value={response} onChange={e => setResponse(e.target.value)} /><Textarea aria-label="Resolution notes" placeholder="Resolution notes" value={resolution} onChange={e => setResolution(e.target.value)} /><Button disabled={working} onClick={() => void save()}>Save owner update</Button>{saveMessage && <p role={saveError ? "alert" : "status"}>{saveMessage}</p>}</div>}{!editable && (row.developer_response || row.resolution_notes) && <div className="space-y-1 border-t pt-3 text-sm"><p><strong>Developer response:</strong> {row.developer_response}</p><p><strong>Resolution notes:</strong> {row.resolution_notes}</p></div>}</li>;
}

