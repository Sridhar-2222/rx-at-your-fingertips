"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="welcome card">
      <h1>We couldn’t open this page</h1>
      <p>
        Check your connection and business access, then try again. Your saved
        records have not been changed.
      </p>
      <div className="links">
        <button onClick={reset}>Try again</button>
        <Link className="button secondary" href="/app">
          Choose business
        </Link>
      </div>
    </main>
  );
}
