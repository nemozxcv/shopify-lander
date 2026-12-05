"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, LoaderCircle } from "lucide-react";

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
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-5 py-10 text-white">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-7 shadow-2xl">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-400 text-zinc-950">
          <LockKeyhole className="h-6 w-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Shopify Lander</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Editor sign in</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          {authDisabled
            ? "Authentication is disabled in local development."
            : "Enter your workspace access password to open the editor."}
        </p>

        {authMisconfigured ? (
          <div className="mt-6 rounded-lg border border-amber-300/20 bg-amber-300/10 p-4 text-sm leading-6 text-amber-100">
            Production editor access is disabled because the authentication environment variables are missing or invalid. Configure <code>EDITOR_ACCESS_PASSWORD</code> (16+ characters) and <code>EDITOR_SESSION_SECRET</code> (32+ characters), then restart the application.
          </div>
        ) : authDisabled ? (
          <Link href="/" className="mt-6 block rounded-lg bg-emerald-400 px-4 py-3 text-center text-sm font-semibold text-zinc-950 hover:bg-emerald-300">
            Continue to editor
          </Link>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-zinc-200" htmlFor="password">Access password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-3 text-sm outline-none transition focus:border-emerald-400"
              placeholder="Enter access password"
            />
            {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
            <button
              type="submit"
              disabled={isSubmitting || password.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {isSubmitting ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
        <p className="mt-6 text-xs leading-5 text-zinc-500">
          Sessions expire after 8 hours. Use a unique password and a strong session secret in production.
        </p>
      </div>
    </main>
  );
}
