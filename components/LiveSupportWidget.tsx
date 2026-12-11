"use client";

import { useState } from "react";
import { HelpCircle, Mail, MessageSquare, ShieldCheck, X } from "lucide-react";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

const QUICK_ANSWERS: Array<{ q: string; a: string }> = [
  {
    q: "Is this a recurring subscription?",
    a: "Never. Every pack (starting at $19 one-time) is a permanent credit pool that never expires and never auto-renews.",
  },
  {
    q: "What if the export doesn't fit my tax system?",
    a: "You are covered by our 7-Day 100% Money-Back Guarantee. Email your order ID to support@doccraftly.org for a prompt refund.",
  },
  {
    q: "Are my invoices uploaded to your server?",
    a: "Zero bytes uploaded. PDF/A-3 generation, EN 16931 / UBL XML building, Swiss QR / ZATCA QR, and XML/.P7M parsing all execute locally inside your browser tab.",
  },
  {
    q: "Can I test my exact invoice before paying?",
    a: "Yes. Enter all fields, validate XML, and download a free watermarked draft PDF anytime. Unlock clean unwatermarked PDF/A-3 + XML + ZIP when ready.",
  },
  {
    q: "Will I receive a business tax invoice receipt?",
    a: "Yes. Our Merchant of Record (Anyway) immediately emails a commercial payment receipt suitable for business expense accounting.",
  },
];

export function LiveSupportWidget() {
  const [open, setOpen] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(0);
  const [note, setNote] = useState("");

  const mailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${SITE_NAME} Pre-Purchase Support`)}&body=${encodeURIComponent(
    note.trim() || "Hi DocCraftly team, I have a question about exporting a compliance invoice:"
  )}`;

  return (
    <div className="dc-support-root">
      {open && (
        <div className="dc-support-drawer" role="dialog" aria-label="Help & Live Support">
          <div className="dc-support-head">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 14.5 }}>
                <span className="dc-online-dot" aria-hidden="true" />
                <span>{SITE_NAME} Concierge</span>
              </div>
              <div style={{ fontSize: 12, color: "#cbd5e1" }}>Instant answers · 7-Day Money-Back Guarantee</div>
            </div>
            <button type="button" className="dc-support-close" aria-label="Close support panel" onClick={() => setOpen(false)}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="dc-support-body">
            <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
              Quick Answers
            </div>
            <div style={{ display: "grid", gap: 6, marginBottom: 14 }}>
              {QUICK_ANSWERS.map((item, i) => {
                const active = selectedIdx === i;
                return (
                  <div key={item.q} className="dc-support-qa">
                    <button
                      type="button"
                      className="dc-support-q"
                      onClick={() => setSelectedIdx(active ? null : i)}
                    >
                      <HelpCircle size={14} aria-hidden="true" style={{ flexShrink: 0, color: "#1d4ed8" }} />
                      <span>{item.q}</span>
                    </button>
                    {active && <p className="dc-support-a">{item.a}</p>}
                  </div>
                );
              })}
            </div>

            <div className="dc-support-compose">
              <label htmlFor="dc-support-note" style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 6 }}>
                Need custom format or billing help?
              </label>
              <textarea
                id="dc-support-note"
                rows={2}
                className="dc-input"
                style={{ fontSize: 13, minHeight: 56 }}
                placeholder="Describe your invoice format or order ID..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <a href={mailHref} className="dc-btn dc-btn-primary" style={{ width: "100%", marginTop: 8, textDecoration: "none", fontSize: 13 }}>
                <Mail size={14} aria-hidden="true" />
                <span>Email Support ({CONTACT_EMAIL})</span>
              </a>
            </div>

            <div style={{ marginTop: 10, fontSize: 11.5, color: "#64748b", display: "flex", alignItems: "center", gap: 5 }}>
              <ShieldCheck size={13} color="#0f766e" aria-hidden="true" />
              <span>Independent software tool · Not affiliated with tax authorities.</span>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        className="dc-support-fab"
        aria-label={open ? "Close help widget" : "Open help and support"}
        onClick={() => setOpen((v) => !v)}
      >
        <MessageSquare size={18} aria-hidden="true" />
        <span>{open ? "Close Help" : "Help & Support"}</span>
      </button>
    </div>
  );
}
