"use client";
import { useState } from "react";
import { profileSchema, type BusinessProfile } from "@/lib/business-page";
export function BusinessProfileEditor({ id, initial, writable, sample = false }: {
  id?: string; initial: BusinessProfile; writable: boolean; sample?: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  return <div className="stack">
    <p className="notice warning">Private draft preview. Public sharing, QR codes, photos, videos and customer enquiries are not connected yet.</p>
    {writable && <form className="card" onSubmit={async e => {
      e.preventDefault(); setMessage(""); setFailed(false);
      const parsed = profileSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
      if (!parsed.success) { setFailed(true); setMessage("Check the name, phone and field lengths."); return; }
      setBusy(true);
      try {
        if (!sample) {
          const r = await fetch(`/api/businesses/${id}/profile`, { method: "PUT", headers: {"Content-Type":"application/json"}, body: JSON.stringify(parsed.data) });
          const result = await r.json();
          if (!r.ok) throw new Error(result.error);
        }
        setSaved(parsed.data);
        setMessage(sample ? "Sample preview updated for this visit only." : "Private draft saved. It has not been published.");
      } catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : "Could not save. Please retry."); }
      finally { setBusy(false); }
    }}>
      <h2>Business details</h2>
      <fieldset disabled={busy} style={{border:0,padding:0}}><div className="form-grid">
        <label>Business name<input name="name" required minLength={2} maxLength={120} defaultValue={initial.name}/></label>
        <label>Location<input name="location" maxLength={300} defaultValue={initial.location}/></label>
        <label>Contact number<input name="phone" type="tel" maxLength={25} defaultValue={initial.phone}/></label>
        <label>Opening hours<input name="opening_hours" maxLength={200} defaultValue={initial.opening_hours}/></label>
        <label>About your business<textarea name="description" maxLength={600} defaultValue={initial.description}/></label>
      </div><button>{busy ? "Saving…" : sample ? "Update sample preview" : "Save private draft"}</button></fieldset>
    </form>}
    {message && <p role={failed ? "alert" : "status"} className={failed ? "error" : "success"}>{message}</p>}
    <section className="card" aria-label="Business page preview"><p className="eyebrow">Business page · private preview</p><h2>{saved.name}</h2>
      <p style={{whiteSpace:"pre-wrap"}}>{saved.description || "Add a short introduction to your business."}</p>
      <p><strong>Location:</strong> {saved.location || "Not added"}</p>
      <p><strong>Contact:</strong> {saved.phone || "Not added"}</p>
      <p><strong>Hours:</strong> {saved.opening_hours || "Not added"}</p>
    </section>
  </div>;
}
