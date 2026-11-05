"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { industries } from "@/lib/domain";
export function BusinessForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage("");
        const value = Object.fromEntries(new FormData(e.currentTarget));
        try {
          const r = await fetch("/api/businesses", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(value),
          });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error);
          router.push(`/app/${d.id}/dashboard`);
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "Please retry.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="form-grid">
        <label>
          Business name
          <input name="name" required minLength={2} maxLength={120} />
        </label>
        <label>
          Industry
          <select name="industry">
            {industries.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <label>
          GSTIN (optional)
          <input name="gstin" maxLength={15} />
        </label>
      </div>
      <p className="muted">
        GSTIN is stored as provided after a format check; government
        verification is not connected.
      </p>
      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}
      <button disabled={busy}>
        {busy ? "Registering…" : "Register business"}
      </button>
    </form>
  );
}
