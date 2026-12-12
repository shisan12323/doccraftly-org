"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import type { CreditPack } from "@/lib/credit-packs";
import { getAttribution, trackFunnelEvent } from "@/lib/tracking";

export function PricingClient({ packs }: { packs: CreditPack[] }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "err" | "warn"; text: string } | null>(null);

  const handleCheckout = async (packId: string) => {
    setLoadingId(packId);
    setMessage(null);
    const chosen = packs.find((p) => p.id === packId);
    trackFunnelEvent("begin_checkout", { pack_id: packId, value: chosen?.priceUsd ?? 19, currency: "USD" });
    try {
      const doCheckout = () =>
        fetch("/api/credits/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            packId,
            returnTo: window.location.pathname || "/pricing",
            attribution: getAttribution(),
          }),
        });
      let res = await doCheckout();
      if (res.status === 401) {
        const guestRes = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
        if (guestRes.ok) {
          const gData = (await guestRes.json().catch(() => ({}))) as {
            user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean };
          };
          if (gData.user) {
            window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: gData.user } }));
          }
          res = await doCheckout();
        }
      }
      const data = (await res.json().catch(() => ({}))) as {
        checkoutUrl?: string;
        user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean };
        error?: string;
      };
      if (data.user) {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: data.user } }));
      }
      if (!res.ok || !data.checkoutUrl) {
        setMessage({ kind: "err", text: data.error || "Checkout could not be started right now. Please retry." });
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setMessage({ kind: "err", text: "Network error while initializing checkout." });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div>
      {message && (
        <div className={`dc-status-banner dc-status-${message.kind}`} style={{ marginBottom: 16 }}>
          {message.text}{" "}
          {message.kind === "warn" && (
            <Link href="/auth" style={{ textDecoration: "underline", marginLeft: 6 }}>
              Go to Sign In / Guest →
            </Link>
          )}
        </div>
      )}

      <div className="dc-card-grid dc-card-grid-3">
        {packs.map((pack) => {
          const isPopular = pack.id === "business";
          return (
            <article
              key={pack.id}
              className="dc-card"
              style={{
                borderColor: isPopular ? "var(--dc-primary)" : undefined,
                borderWidth: isPopular ? 2 : 1,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="dc-badge dc-badge-cobalt">{pack.badge}</span>
                <span style={{ fontSize: "0.84rem", fontWeight: 700, color: "var(--dc-teal)" }}>
                  {pack.credits} Credits
                </span>
              </div>

              <h2 style={{ margin: "6px 0 0", fontSize: "1.25rem" }}>{pack.name}</h2>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: "2.1rem", fontWeight: 800, color: "var(--dc-ink)" }}>${pack.priceUsd}</span>
                <span style={{ fontSize: "0.86rem", color: "var(--dc-ink-muted)" }}>USD one-time</span>
              </div>
              <p style={{ margin: "4px 0 10px", fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
                {pack.description}
              </p>

              <ul className="dc-checklist" style={{ marginBottom: 14 }}>
                {pack.features.map((feat) => (
                  <li key={feat} style={{ padding: "8px 10px", fontSize: "0.86rem" }}>
                    <Check size={16} color="#0d9488" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className={`dc-btn ${isPopular ? "dc-btn-primary" : "dc-btn-outline"}`}
                style={{ width: "100%", marginTop: "auto" }}
                disabled={loadingId !== null}
                onClick={() => handleCheckout(pack.id)}
              >
                <Sparkles size={16} />
                <span>{loadingId === pack.id ? "Opening Checkout..." : `Buy ${pack.credits} Credits — $${pack.priceUsd}`}</span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function DirectCheckoutButton({
  packId,
  priceUsd,
  label,
  primary = true,
}: {
  packId: string;
  priceUsd: number;
  label: string;
  primary?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleClick = async () => {
    setBusy(true);
    setErr(null);
    trackFunnelEvent("begin_checkout", { pack_id: packId, value: priceUsd, currency: "USD" });
    try {
      const doCheckout = () =>
        fetch("/api/credits/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            packId,
            returnTo: window.location.pathname || "/pricing",
            attribution: getAttribution(),
          }),
        });
      let res = await doCheckout();
      if (res.status === 401) {
        const guestRes = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
        if (guestRes.ok) {
          const gData = (await guestRes.json().catch(() => ({}))) as { user?: unknown };
          if (gData.user) window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: gData.user } }));
          res = await doCheckout();
        }
      }
      const data = (await res.json().catch(() => ({}))) as { checkoutUrl?: string; error?: string };
      if (!res.ok || !data.checkoutUrl) {
        setErr(data.error || "Unable to open checkout. Please retry.");
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setErr("Network error while opening checkout.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginTop: "auto", width: "100%" }}>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={busy}
        style={{
          width: "100%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 44,
          borderRadius: 10,
          border: primary ? "none" : "1px solid #cbd5e1",
          background: primary ? "#1d4ed8" : "#f8fafc",
          color: primary ? "#fff" : "#0f172a",
          fontWeight: 700,
          fontSize: "0.92rem",
          cursor: "pointer",
        }}
      >
        <span>{busy ? "Opening Checkout..." : label}</span>
      </button>
      {err && <div style={{ fontSize: 12, color: "#b91c1c", marginTop: 6 }}>{err}</div>}
    </div>
  );
}
