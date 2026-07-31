"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotSent, setForgotSent] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed.");
        return;
      }
      if (data.mustChangePassword) {
        router.push("/change-password");
      } else {
        router.push(`/${data.role.toLowerCase()}/dashboard`);
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier }),
    });
    const data = await res.json();
    setForgotSent(data.message || "If an account matches, a new temporary password has been emailed.");
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <p className="text-xs tracking-[0.2em] uppercase text-ink/50 mb-2">Grade Viewing System</p>
          <h1 className="font-display text-3xl">Sign in to view your grades</h1>
        </div>

        <div className="card p-6">
          {!showForgot ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm mb-1" htmlFor="identifier">
                  Student ID or Email
                </label>
                <input
                  id="identifier"
                  className="input"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="202310001 or you@cvsu.edu.ph"
                  required
                />
              </div>
              <div>
                <label className="block text-sm mb-1" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm status-failed">{error}</p>}
              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? "Signing in…" : "Sign in"}
              </button>
              <button
                type="button"
                className="text-sm text-ink/60 underline block mx-auto"
                onClick={() => setShowForgot(true)}
              >
                Forgot password?
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-sm text-ink/70">
                Enter your Student ID or email and we'll send a new temporary password.
              </p>
              <input
                className="input"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="202310001 or you@cvsu.edu.ph"
                required
              />
              {forgotSent ? (
                <p className="text-sm status-passed">{forgotSent}</p>
              ) : (
                <button type="submit" className="btn-primary w-full">
                  Send reset email
                </button>
              )}
              <button
                type="button"
                className="text-sm text-ink/60 underline block mx-auto"
                onClick={() => {
                  setShowForgot(false);
                  setForgotSent(null);
                }}
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
