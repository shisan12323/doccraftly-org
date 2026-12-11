"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, LogIn, Zap } from "lucide-react";

export function AuthClient() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = tab === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password, displayName }),
      });
      const data = (await res.json().catch(() => ({}))) as { user?: unknown; error?: string };
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: data.user } }));
      router.push("/library");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
      const data = (await res.json().catch(() => ({}))) as { user?: unknown; error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to start guest session.");
        return;
      }
      window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: data.user } }));
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 460, margin: "24px auto 48px" }}>
      <div className="dc-card" style={{ padding: 24 }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className={`dc-btn ${tab === "register" ? "dc-btn-primary" : "dc-btn-outline"}`}
            style={{ flex: 1 }}
            onClick={() => setTab("register")}
          >
            <UserPlus size={16} />
            <span>Create Account</span>
          </button>
          <button
            type="button"
            className={`dc-btn ${tab === "login" ? "dc-btn-primary" : "dc-btn-outline"}`}
            style={{ flex: 1 }}
            onClick={() => setTab("login")}
          >
            <LogIn size={16} />
            <span>Sign In</span>
          </button>
        </div>

        <p style={{ margin: "0 0 14px", fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
          {tab === "register"
            ? "Create a free account to sync permanent one-time export credits (from $19) across devices and save documents to your private vault."
            : "Sign in to access your saved compliance documents and permanent credit balance."}
        </p>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
          {tab === "register" && (
            <div className="dc-field">
              <label className="dc-label" htmlFor="auth-name">Display Name</label>
              <input
                id="auth-name"
                className="dc-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Lindholm"
              />
            </div>
          )}

          <div className="dc-field">
            <label className="dc-label" htmlFor="auth-email">Work Email</label>
            <input
              id="auth-email"
              type="email"
              required
              className="dc-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
            />
          </div>

          <div className="dc-field">
            <label className="dc-label" htmlFor="auth-password">Password (min 8 chars)</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              className="dc-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && <div className="dc-status-banner dc-status-err">{error}</div>}

          <button type="submit" className="dc-btn dc-btn-primary" disabled={busy}>
            <span>{busy ? "Processing..." : tab === "register" ? "Create Free Account" : "Sign In"}</span>
          </button>
        </form>

        <div style={{ margin: "16px 0", textAlign: "center", fontSize: "0.82rem", color: "var(--dc-ink-subtle)" }}>
          — OR —
        </div>

        <button type="button" className="dc-btn dc-btn-teal" style={{ width: "100%" }} disabled={busy} onClick={handleGuest}>
          <Zap size={16} />
          <span>Continue with Instant Guest Session</span>
        </button>
      </div>
    </div>
  );
}
