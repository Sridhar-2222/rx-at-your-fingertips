import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { moduleDefinitions, visibleModules } from "@/lib/workspace-home";
import type { Role } from "@/lib/domain";
export const modules = moduleDefinitions;
export function Header({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="top">
      <Link className="brand" href="/">
        <span className="mark">bon</span>
        <span>
          Business Operating Network
          <small>Your business. One connected workspace.</small>
        </span>
      </Link>
      {signedIn ? (
        <div className="links">
          <Link href="/app">Switch business</Link>
          <form action={signOut}>
            <button className="secondary">Sign out</button>
          </form>
        </div>
      ) : (
        <Link href="/auth">Sign in →</Link>
      )}
    </header>
  );
}
export function Shell({
  id,
  current,
  role,
  children,
}: {
  id: string;
  current: string;
  role: Role;
  children: React.ReactNode;
}) {
  return (
    <>
      <Header signedIn />
      <div className="layout">
        <aside>
          {visibleModules(role).map(([path, label]) => (
            <Link
              key={path}
              className={current === path ? "active" : ""}
              href={`/app/${id}/${path}`}
            >
              {label}
            </Link>
          ))}
        </aside>
        <main>
          {children}
          <footer>BON · Independent business workspace</footer>
        </main>
      </div>
    </>
  );
}
