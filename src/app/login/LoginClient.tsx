"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Layers, LoaderCircle, LockKeyhole } from "lucide-react";

export function LoginClient({
  authDisabled,
  authMisconfigured,
}: {
  authDisabled: boolean;
  authMisconfigured: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Unable to sign in.");
      }
      router.replace("/");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-mark"><Layers className="h-6 w-6" /></div>
        <p className="login-kicker">Shopify Lander Hub</p>
        <h1 id="login-title">Welcome back.</h1>
        <p className="login-description">
          {authDisabled
            ? "Authentication is disabled in local development. Continue to your visual commerce workspace."
            : "Sign in to continue to your visual commerce workspace."}
        </p>

        {authMisconfigured ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
            Production editor access is disabled because the authentication environment variables are missing or invalid. Configure <code>EDITOR_ACCESS_PASSWORD</code> (16+ characters) and <code>EDITOR_SESSION_SECRET</code> (32+ characters), then restart the application.
          </div>
        ) : authDisabled ? (
          <Link href="/" className="login-submit mt-6">
            Continue to workspace <LockKeyhole className="h-4 w-4" />
          </Link>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="login-label" htmlFor="password">Workspace access password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="login-input"
                placeholder="Enter your password"
              />
            </div>
            {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
            <button type="submit" disabled={isSubmitting || password.length === 0} className="login-submit">
              {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {isSubmitting ? "Signing in…" : "Sign in to workspace"}
              {!isSubmitting && <LockKeyhole className="h-4 w-4" />}
            </button>
          </form>
        )}
        <p className="mt-6 border-t border-slate-100 pt-4 text-[10px] leading-5 text-slate-400">
          Sessions expire after 8 hours. Use a unique password and a strong session secret in production.
        </p>
      </section>
    </main>
  );
}
