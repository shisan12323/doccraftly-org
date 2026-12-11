"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, FileCode2, Lock, QrCode, ShieldCheck, X } from "lucide-react";

const DEMO_STEPS = [
  {
    step: "01",
    title: "Enter Details or Drop XML / .P7M",
    badge: "0 Bytes Uploaded",
    previewTitle: "Input · Browser Memory Only",
    lines: ["Seller: Helvetia Advisory AG · VAT Verified", "Buyer: Alpenwerk GmbH · EN 16931 Profile", "Line Total: 3,800.00 + Tax = 4,107.80"],
  },
  {
    step: "02",
    title: "Auto-Validate Tax, IBAN & QR Matrix",
    badge: "ISO 18004 + EN 16931",
    previewTitle: "Live Compliance Audit · 100% Pass",
    lines: ["✓ Math & Tax Breakdown Reconciled (Δ 0.00)", "✓ UBL 2.1 / CII XML Schema Structure Valid", "✓ Scannable GiroCode / Swiss QR / ZATCA TLV"],
  },
  {
    step: "03",
    title: "Unlock Clean PDF/A-3 + XML + ZIP",
    badge: "One-Time From $19",
    previewTitle: "Deliverable Ready · Print & ERP Safe",
    lines: ["✓ PDF/A-3b with Embedded factur-x.xml (/AF)", "✓ Clean Unwatermarked A4 + Batch ZIP", "✓ Zero Subscription · Permanent Credits"],
  },
];

export function SaasConversionShowcase() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % DEMO_STEPS.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const current = DEMO_STEPS[active];

  return (
    <section className="dc-cro-band" aria-label="Product workflow and value comparison">
      {/* Trust & Verification Strip */}
      <div className="dc-trust-strip">
        <div className="dc-trust-item">
          <Lock size={15} color="#1d4ed8" aria-hidden="true" />
          <span><strong>0 Bytes Uploaded</strong> — 100% Local Browser Engine</span>
        </div>
        <div className="dc-trust-item">
          <ShieldCheck size={15} color="#0f766e" aria-hidden="true" />
          <span><strong>7-Day Money-Back Guarantee</strong> — Zero Risk</span>
        </div>
        <div className="dc-trust-item">
          <FileCode2 size={15} color="#1d4ed8" aria-hidden="true" />
          <span><strong>EN 16931 · PDF/A-3b · UBL 2.1</strong> Spec-Built</span>
        </div>
        <div className="dc-trust-item">
          <QrCode size={15} color="#0f766e" aria-hidden="true" />
          <span><strong>One-Time From $19</strong> — Never Auto-Renews</span>
        </div>
      </div>

      {/* Animated Interactive Walkthrough + Vs Monthly SaaS Comparison */}
      <div className="dc-cro-grid">
        <div className="dc-demo-card">
          <div className="dc-demo-head">
            <span className="dc-badge dc-badge-cobalt">Interactive 3-Step Workflow</span>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Free Draft Preview → Clean Unlock</span>
          </div>
          <div className="dc-demo-tabs" role="tablist">
            {DEMO_STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                role="tab"
                aria-selected={active === idx}
                className={`dc-demo-tab ${active === idx ? "dc-demo-tab-active" : ""}`}
                onClick={() => setActive(idx)}
              >
                <span className="dc-demo-num">{s.step}</span>
                <span>{s.title}</span>
              </button>
            ))}
          </div>
          <div className="dc-demo-screen">
            <div className="dc-demo-screen-bar">
              <span className="dc-demo-dot" />
              <span className="dc-demo-dot" />
              <span className="dc-demo-dot" />
              <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 700, color: "#e2e8f0" }}>{current.previewTitle}</span>
              <span className="dc-demo-pill">{current.badge}</span>
            </div>
            <div className="dc-demo-lines">
              {current.lines.map((line) => (
                <div key={line} className="dc-demo-line">
                  <CheckCircle2 size={14} color="#34d399" aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="dc-compare-card">
          <div className="dc-demo-head">
            <span className="dc-badge dc-badge-teal">Why Teams Skip Monthly Suites</span>
            <span style={{ fontSize: 12, color: "#0f766e", fontWeight: 700 }}>Save $240–$550/year</span>
          </div>
          <h3 style={{ margin: "6px 0 12px", fontSize: "1.12rem", fontFamily: "var(--dc-font-display)" }}>
            DocCraftly One-Time Buyout vs. Monthly E-Invoice SaaS
          </h3>
          <div className="dc-compare-table">
            <div className="dc-compare-row dc-compare-header">
              <span>Feature</span>
              <span>DocCraftly ($19 Once)</span>
              <span>Monthly Suites (€19–€49/mo)</span>
            </div>
            <div className="dc-compare-row">
              <span>Billing Model</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> One-time, never expires</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Recurring monthly fee</span>
            </div>
            <div className="dc-compare-row">
              <span>Document Privacy</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> 0 bytes uploaded (local)</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Cloud server storage</span>
            </div>
            <div className="dc-compare-row">
              <span>Time to First Export</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> Under 60s, no onboarding</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Full ERP setup required</span>
            </div>
            <div className="dc-compare-row">
              <span>Multi-Country Standards</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> EU, CH, US, UAE, SG, JP</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Single country lock-in</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
