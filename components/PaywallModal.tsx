"use client";

import { useEffect, useState } from "react";
import { Check, Lock, ShieldCheck, Sparkles, X } from "lucide-react";
import { CREDIT_PACKS, type CreditPack } from "@/lib/credit-packs";
import { getAttribution, trackFunnelEvent } from "@/lib/tracking";

interface PaywallModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  deliverableLabel?: string;
  onFallbackDraft?: () => void;
  fallbackDraftLabel?: string;
}

export function PaywallModal({
  open,
  onClose,
  title = "Unlock Clean Unwatermarked Compliance Export",
  deliverableLabel = "Clean PDF/A-3 + EN 16931 / Regional XML & Scannable QR",
  onFallbackDraft,
  fallbackDraftLabel = "Download Free Watermarked Sample First",
}: PaywallModalProps) {
  const [loadingPack, setLoadingPack] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      trackFunnelEvent("paywall_open", { deliverable: deliverableLabel });
    }
  }, [open, deliverableLabel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const startCheckout = async (pack: CreditPack) => {
    setLoadingPack(pack.id);
    setError(null);
    trackFunnelEvent("begin_checkout", { pack_id: pack.id, value: pack.priceUsd, currency: "USD" });
    try {
      const res = await fetch("/api/credits/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          packId: pack.id,
          returnTo: window.location.pathname,
          attribution: getAttribution(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        checkoutUrl?: string;
        error?: string;
        user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean };
      };
      if (data.user) {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: data.user } }));
      }
      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || "Unable to open checkout right now. Please retry.");
        return;
      }
      window.location.href = data.checkoutUrl;
    } catch {
      setError("Network error while opening checkout. Please check your connection.");
    } finally {
      setLoadingPack(null);
    }
  };

  return (
    <div
      className="dc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dc-modal-panel">
        <div className="dc-modal-header">
          <div>
            <span className="dc-modal-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>ONE-TIME BUYOUT · ZERO SUBSCRIPTION · YOUR DRAFT IS AUTO-SAVED</span>
            </span>
            <h2 className="dc-modal-title">{title}</h2>
            <p className="dc-modal-sub">
              Ready to download: <strong>{deliverableLabel}</strong>. Pick a permanent one-time pack — return right back
              to this exact page with your document restored automatically.
            </p>
          </div>
          <button type="button" className="dc-modal-close" aria-label="Close upgrade dialog" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="dc-status-banner dc-status-err" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <div className="dc-modal-pack-grid">
          {CREDIT_PACKS.map((pack) => {
            const popular = pack.id === "business";
            return (
              <div key={pack.id} className={`dc-modal-pack ${popular ? "dc-modal-pack-popular" : ""}`}>
                <div className="dc-modal-pack-top">
                  <span className="dc-modal-pack-badge">{pack.badge}</span>
                  <span className="dc-modal-pack-credits">{pack.credits} Exports</span>
                </div>
                <div className="dc-modal-pack-name">{pack.name}</div>
                <div className="dc-modal-pack-price">
                  <strong>${pack.priceUsd}</strong>
                  <span>USD one-time</span>
                </div>
                <ul className="dc-modal-pack-list">
                  {pack.features.slice(0, 3).map((f) => (
                    <li key={f}>
                      <Check size={14} color="#0f766e" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`dc-btn ${popular ? "dc-btn-primary" : "dc-btn-outline"}`}
                  style={{ width: "100%", marginTop: "auto" }}
                  disabled={loadingPack !== null}
                  onClick={() => void startCheckout(pack)}
                >
                  <Lock size={14} aria-hidden="true" />
                  <span>{loadingPack === pack.id ? "Opening Secure Checkout..." : `Unlock Now — $${pack.priceUsd}`}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="dc-modal-trust">
          <span>
            <ShieldCheck size={14} color="#0f766e" aria-hidden="true" /> 7-Day 100% Money-Back Guarantee
          </span>
          <span>· Encrypted Card Checkout (Anyway MoR)</span>
          <span>· Zero Auto-Renewal</span>
          <span>· 0 Bytes Document Upload</span>
        </div>

        {onFallbackDraft && (
          <div className="dc-modal-footer-alt">
            <button
              type="button"
              className="dc-modal-link-btn"
              onClick={() => {
                onClose();
                onFallbackDraft();
              }}
            >
              <span>{fallbackDraftLabel}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
