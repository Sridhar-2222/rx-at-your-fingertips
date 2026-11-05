"use client";
import { useEffect, useRef, useState } from "react";
import { resources, isResource, money, roles } from "@/lib/domain";
type Row = Record<string, unknown>;
const labels: Record<string, string> = {
  price_paise: "Unit price (₹)",
  total_paise: "Draft total (₹)",
  amount_paise: "Amount (₹)",
  contact_id: "Customer / supplier",
  product_id: "Product",
  warehouse_id: "Warehouse",
  user_id: "BON account ID",
  department_id: "Department (optional)",
  incurred_on: "Expense date",
  sku: "SKU",
  quantity: "Quantity (+ received / − issued)",
};
function label(key: string) {
  return (
    labels[key] ||
    key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())
  );
}
const options: Record<string, string[]> = {
  kind: ["customer", "supplier", "both"],
  role: roles.filter((r) => r !== "owner"),
};
function fields(resource: string) {
  if (isResource(resource))
    return resources[resource].columns.filter((c) => c !== "status");
  if (resource === "members") return ["user_id", "role", "department_id"];
  if (resource === "movements")
    return ["product_id", "warehouse_id", "quantity", "reason"];
  return [];
}
export function Records({
  id,
  resource,
  writable,
}: {
  id: string;
  resource: string;
  writable: boolean;
}) {
  const [rows, setRows] = useState<Row[]>([]),
    [page, setPage] = useState(0),
    [count, setCount] = useState(0),
    [revision, setRevision] = useState(0);
  const [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const pending = useRef<Row | null>(null);
  const endpoint = `/api/businesses/${id}/${resource}`;
  const columns = isResource(resource)
    ? [...resources[resource].columns, "id"]
    : resource === "members"
      ? ["user_id", "role", "department_id"]
      : resource === "balances"
        ? ["product_id", "warehouse_id", "quantity"]
        : resource === "documents"
          ? ["name", "kind", "contact_id", "created_at"]
          : ["product_id", "warehouse_id", "quantity", "reason", "created_at"];
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`${endpoint}?page=${page}`, { signal: controller.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        return d;
      })
      .then((d) => {
        setRows(d.rows);
        setCount(d.count);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const refreshed = () => {
      if (resource === "balances") setRevision((v) => v + 1);
    };
    window.addEventListener("bon-stock-updated", refreshed);
    return () => {
      controller.abort();
      window.removeEventListener("bon-stock-updated", refreshed);
    };
  }, [endpoint, page, revision]);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setSuccess("");
    const data: Row = Object.fromEntries(new FormData(form));
    try {
      for (const key of Object.keys(data)) {
        if (key.endsWith("_paise")) {
          const v = String(data[key]);
          if (!/^\d+(\.\d{1,2})?$/.test(v))
            throw new Error(
              "Enter a positive amount with at most two decimal places.",
            );
          const [whole, part = ""] = v.split(".");
          data[key] = Number(whole) * 100 + Number(part.padEnd(2, "0"));
        }
        if (key === "quantity") data[key] = Number(data[key]);
        if (key === "department_id" && !data[key]) data[key] = null;
      }
      if (resource === "movements") {
        if (!pending.current)
          pending.current = { ...data, request_id: crypto.randomUUID() };
        Object.assign(data, pending.current);
      }
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await r.json();
      if (!r.ok) {
        if (r.status < 500) pending.current = null;
        throw new Error(result.error);
      }
      pending.current = null;
      form.reset();
      setSuccess("Saved.");
      setRevision((x) => x + 1);
      if (resource === "movements")
        window.dispatchEvent(new Event("bon-stock-updated"));
    } catch (e) {
      setError(
        (e instanceof Error ? e.message : "Could not confirm save.") +
          (pending.current
            ? " Retry the same stock movement to confirm it safely."
            : ""),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      {writable && fields(resource).length > 0 && (
        <details className="card">
          <summary>
            {resource === "members"
              ? "Add staff / change role"
              : "Add a record"}
          </summary>
          {resource === "members" && (
            <p className="muted">
              Ask the person to create a BON account first, then share their
              account ID from “Choose your workspace”. Adding them grants access
              to this business. Ownership changes are unavailable.
            </p>
          )}
          {resource === "orders" && (
            <p className="notice warning">
              Draft record only. Total is entered manually. This does not create
              an invoice, update stock or post accounting entries.
            </p>
          )}
          {resource === "movements" && (
            <p className="muted">
              Choose a product and warehouse. Up to three decimal places are
              supported. Reductions cannot exceed available stock.
            </p>
          )}
          <form onSubmit={save}>
            <fieldset
              disabled={busy || !!pending.current}
              style={{ border: 0, padding: 0, margin: 0 }}
            >
              <div className="form-grid">
                {fields(resource).map((key) => {
                  const choices =
                    key === "kind" && resource === "orders"
                      ? ["quotation", "sale", "purchase"]
                      : options[key];
                  return (
                    <label key={key}>
                      {label(key)}
                      {[
                        "contact_id",
                        "product_id",
                        "warehouse_id",
                        "department_id",
                      ].includes(key) ? (
                        <Lookup
                          id={id}
                          field={key}
                          required={key !== "department_id"}
                        />
                      ) : choices ? (
                        <select name={key}>
                          {choices.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          name={key}
                          required={
                            ![
                              "email",
                              "phone",
                              "notes",
                              "address",
                              "department_id",
                            ].includes(key)
                          }
                          type={
                            key === "email"
                              ? "email"
                              : key === "incurred_on"
                                ? "date"
                                : key.endsWith("_paise") || key === "quantity"
                                  ? "number"
                                  : "text"
                          }
                          step={key === "quantity" ? "0.001" : "0.01"}
                          min={key.endsWith("_paise") ? "0" : undefined}
                          maxLength={
                            key.endsWith("_id")
                              ? 36
                              : key === "notes" ||
                                  key === "address" ||
                                  key === "reason"
                                ? 300
                                : 120
                          }
                          defaultValue={key === "unit" ? "unit" : undefined}
                        />
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <button disabled={busy}>
              {busy
                ? "Saving…"
                : pending.current
                  ? "Retry same stock movement"
                  : "Save record"}
            </button>
          </form>
        </details>
      )}
      {error && (
        <div className="error" role="alert">
          {error}{" "}
          <button
            className="secondary"
            onClick={() => setRevision((x) => x + 1)}
          >
            Reload records
          </button>
        </div>
      )}
      {success && (
        <p role="status" className="success">
          {success}
        </p>
      )}
      <div className="card">
        <div className="row">
          <h2>
            {resource === "balances"
              ? "Current stock"
              : resource === "documents"
                ? "Saved documents"
                : "Records"}
          </h2>
          <span className="pill">{count} total</span>
        </div>
        {loading ? (
          <p role="status">Loading records…</p>
        ) : !rows.length ? (
          <div className="empty">
            <h2>No records yet</h2>
            <p className="muted">
              {writable
                ? "Use the form above to add your first record."
                : "Records will appear here when your team adds them."}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c}>{label(c)}</th>
                  ))}
                  {resource === "documents" && <th>File</th>}
                  {resource === "members" && writable && <th>Access</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={String(row.id || row.user_id || i)}>
                    {columns.map((c) => (
                      <td key={c} title={String(row[c] ?? "")}>
                        {c.endsWith("_paise")
                          ? money(Number(row[c]))
                          : String(row[c] ?? "—")}
                      </td>
                    ))}
                    {resource === "documents" && (
                      <td>
                        <a
                          href={`/api/businesses/${id}/vault?document=${row.id}`}
                        >
                          Download
                        </a>
                      </td>
                    )}
                    {resource === "members" && writable && (
                      <td>
                        {row.role !== "owner" && (
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  "Remove this person’s access to this business?",
                                )
                              )
                                return;
                              setBusy(true);
                              setError("");
                              try {
                                const r = await fetch(endpoint, {
                                  method: "DELETE",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    user_id: row.user_id,
                                  }),
                                });
                                if (!r.ok)
                                  throw new Error((await r.json()).error);
                                setRevision((v) => v + 1);
                              } catch (e) {
                                setError(
                                  e instanceof Error
                                    ? e.message
                                    : "Please retry.",
                                );
                              } finally {
                                setBusy(false);
                              }
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="row">
          <button
            className="secondary"
            disabled={page === 0 || loading}
            onClick={() => setPage((v) => v - 1)}
          >
            Previous
          </button>
          <span className="muted">Page {page + 1} · 50 records per page</span>
          <button
            className="secondary"
            disabled={(page + 1) * 50 >= count || loading}
            onClick={() => setPage((v) => v + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
export function VaultUpload({ id }: { id: string }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="card">
      <h2>Add a private document</h2>
      <p className="muted">
        PDF, JPEG or PNG, up to 10 MB. Only this business’s members can access
        these documents. Customer self-service sharing is pending.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          setBusy(true);
          setMessage("");
          try {
            const r = await fetch(`/api/businesses/${id}/vault`, {
              method: "POST",
              body: new FormData(form),
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error);
            window.location.reload();
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : "Upload failed. Please retry.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <label>
            File
            <input
              name="file"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              required
            />
          </label>
          <label>
            Type
            <select name="kind">
              {["invoice", "receipt", "warranty", "other"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Customer ID (optional)
            <Lookup id={id} field="contact_id" required={false} />
          </label>
        </div>
        <button disabled={busy}>
          {busy ? "Uploading…" : "Upload document"}
        </button>
        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}

function Lookup({
  id,
  field,
  required,
}: {
  id: string;
  field: string;
  required: boolean;
}) {
  const [search, setSearch] = useState(""),
    [items, setItems] = useState<{ id: string; name: string }[]>([]),
    [error, setError] = useState("");
  const source = (
    {
      contact_id: "contacts",
      product_id: "products",
      warehouse_id: "warehouses",
      department_id: "departments",
    } as Record<string, string>
  )[field];
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setError("");
      fetch(`/api/businesses/${id}/${source}?q=${encodeURIComponent(search)}`, {
        signal: controller.signal,
      })
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw new Error(d.error);
          return d;
        })
        .then((d) => setItems(d.rows))
        .catch((e) => {
          if (e.name !== "AbortError")
            setError("Could not load choices. Change the search to retry.");
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, source, search]);
  return (
    <span className="stack" style={{ gap: 6 }}>
      <input
        aria-label={`Search ${source}`}
        placeholder="Search by name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select name={field} required={required} defaultValue="">
        <option value="">
          Choose{" "}
          {source === "contacts"
            ? "a contact"
            : source === "products"
              ? "a product"
              : source === "warehouses"
                ? "a warehouse"
                : "a department"}
        </option>
        {items.map((item) => (
          <option value={item.id} key={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <small className="muted">
        {error || "Up to 50 matches. Search to narrow the list."}
      </small>
    </span>
  );
}
