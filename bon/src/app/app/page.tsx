import Link from "next/link";
import { Header } from "@/components/shell";
import { pageSession } from "@/lib/page-access";
import { BusinessForm } from "@/components/business-form";
export const dynamic = "force-dynamic";
export default async function Businesses() {
  const { client, user } = await pageSession();
  const { data, error } = await client
    .from("bon_businesses")
    .select("id,name,industry")
    .order("name");
  if (error) throw new Error("Could not load your businesses.");
  return (
    <>
      <Header signedIn />
      <main className="welcome">
        <p className="eyebrow">Your businesses</p>
        <h1>Choose your workspace</h1>
        <p className="muted">
          Each business has its own staff, permissions and records.
        </p>
        <div className="cards">
          {data?.map((b) => (
            <Link className="card" key={b.id} href={`/app/${b.id}/dashboard`}>
              <span className="pill">{b.industry}</span>
              <h2 style={{ marginTop: 16 }}>{b.name} →</h2>
            </Link>
          ))}
        </div>
        {!data?.length && (
          <p className="notice">
            No businesses yet. Register your first business below, or ask its
            owner to add your BON account.
          </p>
        )}
        <div className="card">
          <h2>Register a business</h2>
          <BusinessForm />
        </div>
        <details>
          <summary>Your BON account ID</summary>
          <p>Share this only with the business owner when asking to join.</p>
          <code>{user.id}</code>
        </details>
      </main>
    </>
  );
}
