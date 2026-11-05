"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Header } from "@/components/shell";
import { BusinessProfileEditor } from "@/components/business-profile";
import { money } from "@/lib/domain";
export default function Demo() {
  const [tab, setTab] = useState("Overview");
  const [customers, setCustomers] = useState([
    {
      name: "Sample Northside Stores",
      kind: "Customer",
      phone: "Sample contact",
    },
    {
      name: "Sample Horizon Supply",
      kind: "Supplier",
      phone: "Sample contact",
    },
  ]);
  const [saved, setSaved] = useState(false);
  const [catalogue, setCatalogue] = useState([{ name: "Sample storage unit", kind: "product", description: "A sample item for your catalogue.", price: "1500" }]);
  const tabs = [
    "Overview",
    "Business page",
    "Catalogue",
    "Customers & suppliers",
    "Quotations & orders",
    "Inventory",
    "Customer Vault",
    "More modules",
  ];
  useEffect(() => {
    const section = new URLSearchParams(window.location.search).get("section");
    const map: Record<string,string> = {dashboard:"Overview",profile:"Business page",catalogue:"Catalogue",contacts:"Customers & suppliers",orders:"Quotations & orders",products:"Inventory",warehouses:"Inventory",inventory:"Inventory",vault:"Customer Vault",expenses:"More modules",members:"More modules",departments:"More modules"};
    if (section && map[section]) setTab(map[section]);
  }, []);
  return (
    <>
      <Header />
      <div className="welcome" style={{paddingBottom:0}}><Link href="/demo/workspaces">Explore business types and staff roles →</Link></div>
      <div className="layout">
        <aside>
          {tabs.map((t) => (
            <a
              key={t}
              className={tab === t ? "active" : ""}
              href={`#${t.toLowerCase().replaceAll(" ", "-")}`}
              onClick={() => {
                setTab(t);
                setSaved(false);
              }}
            >
              {t}
            </a>
          ))}
        </aside>
        <main>
          <div className="row">
            <div>
              <p className="eyebrow">Sample Horizon Trading / Trading</p>
              <h1>{tab}</h1>
            </div>
            <span className="pill">Sample workspace</span>
          </div>
          <p className="notice warning">
            Made-up data for exploration. Changes last only while this page is
            open. No private records, sign-in or database connection.
          </p>
          {tab === "Business page" ? (
            <BusinessProfileEditor sample writable initial={{name:"Sample Horizon Trading",description:"Everyday supplies for local businesses.",location:"Sample location, Karimnagar",phone:"",opening_hours:"Monday–Saturday, 9 am–7 pm"}} />
          ) : tab === "Catalogue" ? (
            <div className="stack">
              <form className="card" onSubmit={e => {
                e.preventDefault(); const form=e.currentTarget; const data=new FormData(form);
                setCatalogue(v => [...v, {name:String(data.get("name")).trim(),kind:String(data.get("kind")),description:String(data.get("description")),price:String(data.get("price"))}]);
                form.reset(); setSaved(true);
              }}>
                <h2>Add a sample product or service</h2>
                <div className="form-grid">
                  <label>Item name<input name="name" required minLength={2} maxLength={120}/></label>
                  <label>Item type<select name="kind"><option value="product">Product</option><option value="service">Service</option></select></label>
                  <label>Description<input name="description" maxLength={300}/></label>
                  <label>Price (₹)<input name="price" type="number" min="0" max="10000000" step="0.01" required/></label>
                </div><button>Add sample item</button>
                {saved && <p role="status" className="success">Added for this visit only. Nothing has been published.</p>}
              </form>
              <div className="cards">{catalogue.map((item,i) => <article className="card" key={i}>
                <span className="pill">{item.kind}</span><h2>{item.name}</h2><p>{item.description}</p><strong>{money(Math.round(Number(item.price)*100))}</strong>
              </article>)}</div>
            </div>
          ) : tab === "Overview" ? (
            <>
              <p className="muted">A calmer view of your daily business.</p>
              <div className="cards">
                {[
                  ["Customers & suppliers", customers.length],
                  ["Products", 3],
                  ["Draft orders", 2],
                  ["Recorded expenses", money(125000)],
                ].map(([k, v]) => (
                  <div className="card" key={k}>
                    <span className="muted">{k}</span>
                    <div className="stat">{v}</div>
                    <small>Sample records</small>
                  </div>
                ))}
              </div>
              <div className="cards">
                <div className="card">
                  <h2>Start with your customer</h2>
                  <p className="muted">
                    Try adding a sample customer, then explore draft orders and
                    inventory.
                  </p>
                  <button onClick={() => setTab("Customers & suppliers")}>
                    View customers →
                  </button>
                </div>
                <div className="card">
                  <h2>Built around your business</h2>
                  <p>
                    One workspace for your team. Separate access for each
                    business. Specialist industry workflows will be added in
                    stages.
                  </p>
                  <Link href="/auth">Open private workspace →</Link>
                </div>
              </div>
            </>
          ) : tab === "Customers & suppliers" ? (
            <>
              <div className="card">
                <h2>Add a sample contact</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const d = new FormData(form);
                    setCustomers((v) => [
                      ...v,
                      {
                        name: String(d.get("name")),
                        kind: String(d.get("kind")),
                        phone: String(d.get("phone")) || "—",
                      },
                    ]);
                    form.reset();
                    setSaved(true);
                  }}
                >
                  <div className="form-grid">
                    <label>
                      Name
                      <input
                        name="name"
                        required
                        minLength={2}
                        maxLength={120}
                      />
                    </label>
                    <label>
                      Type
                      <select name="kind">
                        <option>Customer</option>
                        <option>Supplier</option>
                      </select>
                    </label>
                    <label>
                      Sample phone
                      <input name="phone" maxLength={25} />
                    </label>
                  </div>
                  <button>Add sample contact</button>
                  {saved && (
                    <p role="status" className="success">
                      Sample contact added. This is not saved to a database.
                    </p>
                  )}
                </form>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c, i) => (
                      <tr key={i}>
                        <td>{c.name}</td>
                        <td>{c.kind}</td>
                        <td>{c.phone}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : tab === "Quotations & orders" ? (
            <div className="card">
              <h2>Draft orders</h2>
              <p className="muted">
                Sample drafts. No invoicing or accounting is posted.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Type</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>SAMPLE-Q-001</td>
                      <td>Quotation</td>
                      <td>{money(420000)}</td>
                      <td>Draft</td>
                    </tr>
                    <tr>
                      <td>SAMPLE-P-001</td>
                      <td>Purchase</td>
                      <td>{money(185000)}</td>
                      <td>Draft</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === "Inventory" ? (
            <div className="card">
              <h2>Sample warehouse balances</h2>
              <p className="muted">
                Real workspaces record every receipt and issue, with a history
                of changes.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Warehouse</th>
                      <th>Quantity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Packing cartons", "Main warehouse", 120],
                      ["Paper rolls", "Main warehouse", 32],
                      ["Storage bins", "Annexe", 18],
                    ].map(([p, w, q]) => (
                      <tr key={p}>
                        <td>{p}</td>
                        <td>{w}</td>
                        <td>{q}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === "Customer Vault" ? (
            <div className="card">
              <h2>A place for business documents</h2>
              <p>
                In a configured workspace, upload invoices, receipts and
                warranties to private storage, optionally linked to a customer.
                Files open through short-lived download links.
              </p>
              <p className="muted">
                No sample file uploads. Customer self-service sharing is
                pending.
              </p>
            </div>
          ) : (
            <div className="card">
              <h2>Next delivery stages</h2>
              <ul>
                <li>
                  Posted accounting, GST invoices and outstanding balances
                </li>
                <li>HR and payroll</li>
                <li>B2B trading and supplier links</li>
                <li>WhatsApp, AI/OCR and workflow automation</li>
                <li>Specialist industry operations</li>
              </ul>
              <p className="muted">
                These modules are pending, not active integrations.
              </p>
            </div>
          )}
          <footer>
            <Link href="/">← Back home</Link> · BON sample workspace
          </footer>
        </main>
      </div>
    </>
  );
}
