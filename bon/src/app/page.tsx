import Link from "next/link";
import { Header } from "@/components/shell";
import { getConfig } from "@/lib/config";
export const dynamic = "force-dynamic";
export default function Home() {
  const configured = !!getConfig();
  return (
    <>
      <Header />
      <div className="welcome">
        <section className="hero">
          <p className="eyebrow">Business Operating Network</p>
          <h1>Bring your everyday business together.</h1>
          <p>
            Customers, teams, orders, stock and documents. A common workspace
            built to grow across industries.
          </p>
          <div className="links">
            <Link className="button" href={configured ? "/app" : "/demo"}>
              {configured
                ? "Open your workspace"
                : "Explore the sample workspace"}{" "}
              →
            </Link>
            <Link className="button secondary" href="/auth">
              Create an account
            </Link>
          </div>
        </section>
        {!configured && (
          <div className="notice warning">
            Private workspace setup is pending. The sample uses made-up data; no
            business records are connected.
          </div>
        )}
        <div className="cards">
          {[
            [
              "One business, one boundary",
              "Separate teams and records for every business.",
            ],
            [
              "A practical daily workspace",
              "Register customers, draft orders and track stock movements.",
            ],
            [
              "Room for your industry",
              "A common core with industry modules added in stages.",
            ],
          ].map(([title, text]) => (
            <div key={title} className="card">
              <h2>{title}</h2>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
        <footer>
          BON is separate from Rx Fingertip. Existing healthcare services
          continue independently.
        </footer>
      </div>
    </>
  );
}
