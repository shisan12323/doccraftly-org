"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUp, CheckCircle2, Lock, Mail, Sparkles, X } from "lucide-react";
import { captureAttributionFromUrl, getAttribution, trackVerifiedPurchase } from "@/lib/tracking";

const EXIT_SEEN_KEY = "dc_exit_nudge_seen_v1";

export function ConversionAttributionClient() {
  const [banner, setBanner] = useState<{ kind: "paid" | "pending" | "cancelled"; text: string } | null>(null);
  const [showMobileDock, setShowMobileDock] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [exitEmail, setExitEmail] = useState("");
  const [exitSaved, setExitSaved] = useState(false);

  useEffect(() => {
    document.body.dataset.mobileDock = showMobileDock ? "1" : "0";
    return () => {
      delete document.body.dataset.mobileDock;
    };
  }, [showMobileDock]);

  useEffect(() => {
    captureAttributionFromUrl();
    const params = new URLSearchParams(window.location.search);
    const checkoutState = params.get("checkout") || params.get("status");
    const orderId = params.get("order") || "";

    if (checkoutState === "cancelled") {
      setBanner({
        kind: "cancelled",
        text: "Checkout cancelled — your draft is safely saved in this browser. Pick up anytime.",
      });
      return;
    }

    if (checkoutState === "success" && orderId) {
      let cancelled = false;
      setBanner({
        kind: "pending",
        text: "Confirming your payment and activating your permanent export credits...",
      });

      const pollOrder = async () => {
        for (let attempt = 0; attempt < 6; attempt++) {
          if (cancelled) return;
          try {
            const res = await fetch(`/api/credits/order-status?order=${encodeURIComponent(orderId)}`, {
              cache: "no-store",
              credentials: "same-origin",
            });
            if (res.ok) {
              const data = (await res.json()) as {
                ok?: boolean;
                paid?: boolean;
                amountUsd?: number;
                packId?: string;
                creditsGranted?: number;
                userCredits?: number;
              };
              if (data.paid) {
                trackVerifiedPurchase({
                  orderId,
                  valueUsd: Number(data.amountUsd || 19),
                  packId: data.packId || "starter",
                });
                window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { credits: data.userCredits } }));
                if (!cancelled) {
                  setBanner({
                    kind: "paid",
                    text: `Payment verified! +${data.creditsGranted || ""} permanent credits added (Balance: ${data.userCredits ?? 0}). Your saved draft is restored below — click Export to download your clean file immediately.`,
                  });
                }
                return;
              }
            }
          } catch {
            // Retry
          }
          await new Promise((r) => setTimeout(r, 2000));
        }
        window.dispatchEvent(new Event("dc-auth-updated"));
        if (!cancelled) {
          setBanner({
            kind: "pending",
            text: "Payment received — credits usually activate within seconds. Refresh or click Export below; email support@doccraftly.org if delayed.",
          });
        }
      };

      void pollOrder();
      return () => {
        cancelled = true;
      };
    }
  }, []);

  // Mobile sticky conversion dock after scrolling past hero
  useEffect(() => {
    const onScroll = () => {
      const path = window.location.pathname;
      if (path.startsWith("/pricing") || path.startsWith("/auth")) {
        setShowMobileDock(false);
        return;
      }
      setShowMobileDock(window.scrollY > 280);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Single-shot desktop exit-intent draft protection (triggers at most once after 20s engagement)
  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth < 1024) return;
    const path = window.location.pathname;
    if (path.startsWith("/pricing") || path.startsWith("/auth") || path.startsWith("/library")) return;
    try {
      if (window.sessionStorage.getItem(EXIT_SEEN_KEY)) return;
    } catch {
      return;
    }

    let armed = false;
    const armTimer = window.setTimeout(() => {
      armed = true;
    }, 20000);

    const onMouseOut = (e: MouseEvent) => {
      if (!armed) return;
      if (e.clientY <= 4 && !e.relatedTarget) {
        armed = false;
        try {
          window.sessionStorage.setItem(EXIT_SEEN_KEY, "1");
        } catch {
          // Ignore
        }
        setShowExitModal(true);
      }
    };

    document.addEventListener("mouseout", onMouseOut);
    return () => {
      window.clearTimeout(armTimer);
      document.removeEventListener("mouseout", onMouseOut);
    };
  }, []);

  const handleSaveExitLead = async () => {
    const clean = exitEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return;
    try {
      const res = await fetch("/api/leads/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: clean,
          returnTo: window.location.pathname,
          source: "exit_intent_draft_guard",
          attribution: getAttribution(),
        }),
      });
      if (res.ok) setExitSaved(true);
    } catch {
      // Ignore
    }
  };

  const jumpToWorkbench = () => {
    const el = document.querySelector("#studio, main, .dc-panel, .dc-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      {banner && (
        <div className={`dc-checkout-return dc-checkout-return-${banner.kind}`} role="status">
          <div className="dc-container dc-checkout-return-inner">
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{banner.text}</span>
              {banner.kind === "paid" && (
                <button type="button" className="beh-return-jump" onClick={jumpToWorkbench}>
                  Jump to Export ↓
                </button>
              )}
            </div>
            <button type="button" className="dc-checkout-return-close" aria-label="Dismiss notice" onClick={() => setBanner(null)}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Sticky Conversion Dock (< 768px only) */}
      {showMobileDock && (
        <div className="beh-mobile-dock" role="region" aria-label="Quick unlock bar">
          <div className="beh-mobile-dock-text">
            <strong>One-Time From $19</strong>
            <span>0 Subscriptions · 7-Day Guarantee</span>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button type="button" className="beh-mobile-dock-top" onClick={jumpToWorkbench} aria-label="Back to tool">
              <ArrowUp size={15} aria-hidden="true" />
            </button>
            <Link href="/pricing" className="beh-mobile-dock-cta">
              <Lock size={13} aria-hidden="true" />
              <span>Unlock Clean</span>
            </Link>
          </div>
        </div>
      )}

      {/* Single-Shot Desktop Exit-Intent Draft Guard */}
      {showExitModal && (
        <div
          className="beh-exit-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Save your draft before leaving"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExitModal(false);
          }}
        >
          <div className="beh-exit-card">
            <button type="button" className="beh-exit-close" aria-label="Close reminder" onClick={() => setShowExitModal(false)}>
              <X size={16} aria-hidden="true" />
            </button>
            <span className="beh-live-pill" style={{ marginBottom: 10 }}>
              <Sparkles size={12} aria-hidden="true" /> Your Work Is Auto-Saved Locally
            </span>
            <h3 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800 }}>
              Before You Leave — Keep Your Draft Ready
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: 13.5, color: "#475569", lineHeight: 1.55 }}>
              Your browser already saved your edits. Leave your email if you want a backup note, or unlock permanent
              one-time credits from <strong>$19</strong> backed by our <strong>7-day 100% money-back guarantee</strong>.
            </p>
            {exitSaved ? (
              <div className="beh-exit-ok">✓ Email saved! You can return anytime to finish your clean export.</div>
            ) : (
              <div className="beh-email-row" style={{ marginBottom: 14 }}>
                <input
                  type="email"
                  value={exitEmail}
                  onChange={(e) => setExitEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="beh-email-input"
                />
                <button type="button" className="beh-rating-submit" onClick={() => void handleSaveExitLead()}>
                  <Mail size={13} aria-hidden="true" /> Save
                </button>
              </div>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <Link href="/pricing" className="beh-unlock-btn beh-unlock-btn-popular" style={{ flex: 1, textDecoration: "none" }} onClick={() => setShowExitModal(false)}>
                <Lock size={14} aria-hidden="true" />
                <span>Unlock Clean Export — From $19</span>
              </Link>
              <button type="button" className="beh-exit-dismiss" onClick={() => setShowExitModal(false)}>
                Keep Editing Free
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
