import Link from "next/link";
import { Header } from "@/components/shell";
import { authenticate } from "./actions";
import { getConfig } from "@/lib/config";
const messages: Record<string, string> = {
  setup:
    "Private workspace setup is pending. You can explore the sample workspace.",
  fields: "Enter a valid email and a password with at least 12 characters.",
  failed: "Sign-in or registration failed. Check your details and try again.",
  confirm:
    "Check your email to confirm your account, then return here to sign in.",
};
export default async function Auth({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { message } = await searchParams;
  const configured = !!getConfig();
  return (
    <>
      <Header />
      <main className="auth card">
        <p className="eyebrow">Your private workspace</p>
        <h1>Welcome to BON</h1>
        <p className="muted">
          Sign in or create your account to register a business.
        </p>
        {message && messages[message] && (
          <p role="status" className="notice">
            {messages[message]}
          </p>
        )}
        {!configured && (
          <p className="notice warning">
            BON database setup is pending. Account actions are unavailable.
          </p>
        )}
        <form action={authenticate}>
          <label>
            Email
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="current-password"
            />
          </label>
          <small>
            Use at least 12 characters. New accounts may require email
            confirmation.
          </small>
          <button name="mode" value="login" disabled={!configured}>
            Sign in
          </button>
          <button
            name="mode"
            value="signup"
            className="secondary"
            disabled={!configured}
          >
            Create account
          </button>
        </form>
        <p style={{ marginTop: 24 }}>
          <Link href="/demo">Explore sample workspace</Link> ·{" "}
          <Link href="/">Back home</Link>
        </p>
      </main>
    </>
  );
}
