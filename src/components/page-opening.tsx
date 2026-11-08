import { Link } from "@tanstack/react-router";

/** Shown while a page opens (slow connection). Plain words in both languages and a way out: Back or Home. */
export function PageOpening() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-5 px-4 py-10 text-center"
    >
      <div
        aria-hidden
        className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"
      />
      <p className="text-lg font-semibold">Opening… · తెరుస్తోంది…</p>
      <div className="grid w-full grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="min-h-12 rounded-xl border-2 border-primary font-bold text-primary"
        >
          ← Back · వెనక్కి
        </button>
        <Link
          to="/"
          className="flex min-h-12 items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground"
        >
          Home · హోమ్
        </Link>
      </div>
    </div>
  );
}
