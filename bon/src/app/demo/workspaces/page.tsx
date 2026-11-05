"use client";
import Link from "next/link";
import { useState } from "react";
import { Header } from "@/components/shell";
import { WorkspaceHome } from "@/components/workspace-home";
import { industries, roles, type Role } from "@/lib/domain";
export default function WorkspacePreview(){
  const [industry,setIndustry]=useState<string>("Trading");
  const [role,setRole]=useState<Role>("owner");
  return <><Header/><main className="welcome">
    <Link href="/demo">← Back to sample workspace</Link><h1>One app, your business</h1>
    <p className="notice warning">Sample layout only. Choosing a role here never changes real account permissions or loads business records.</p>
    <div className="form-grid">
      <label htmlFor="industry">Business type</label><select id="industry" value={industry} onChange={e=>setIndustry(e.target.value)}>{industries.map(i=><option key={i}>{i}</option>)}</select>
      <label htmlFor="role">Sample role</label><select id="role" value={role} onChange={e=>setRole(e.target.value as Role)}>{roles.map(r=><option key={r}>{r}</option>)}</select>
    </div>
    <WorkspaceHome industry={industry} role={role} sample/>
    <p className="muted">Auditor and customer portals, branch-level access and finer department permissions are still pending.</p>
  </main></>;
}
