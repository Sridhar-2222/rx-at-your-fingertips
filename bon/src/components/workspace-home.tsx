import Link from "next/link";
import { workspaceHome } from "@/lib/workspace-home";
import type { Role } from "@/lib/domain";
export function WorkspaceHome({industry,role,id,sample=false}:{industry:string;role:Role;id?:string;sample?:boolean}) {
  const home=workspaceHome(industry,role);
  return <section className="stack" aria-label="Your workspace">
    <div><p className="eyebrow">{home.industryTitle}</p><h2>{home.title}</h2><p>{home.description}</p></div>
    <div className="cards">{home.tasks.map(task=><Link className="card" key={task.key} href={sample ? `/demo?section=${task.key}` : `/app/${id}/${task.key}`}>
      <h3>{task.label} →</h3><p className="muted">{sample ? "Open sample workspace" : "Open business records"}</p>
    </Link>)}</div>
    <details className="card"><summary>Industry features still to build</summary>
      <p className="muted">These workflows are planned. They are not connected or available yet.</p>
      <ul>{home.planned.map(item=><li key={item}>{item} — Pending</li>)}</ul>
      <p>Automatic exception checks and evening summaries are also pending.</p>
    </details>
  </section>;
}
