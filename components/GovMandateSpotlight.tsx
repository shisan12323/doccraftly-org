"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Copy, Download, ShieldCheck } from "lucide-react";
import type { DocumentPayload } from "@/lib/einvoice-xml";
import { computeTotals } from "@/lib/einvoice-xml";
import { renderSwissQrBillSvg, renderZatcaQrSvg } from "@/lib/girocode";

interface Props {
  slug: string;
  payload: DocumentPayload;
}

export function GovMandateSpotlight({ slug, payload }: Props) {
  const totals = useMemo(() => computeTotals(payload), [payload]);
  const [copied, setCopied] = useState(false);

  // Swiss QR-Bill state
  const [chIban, setChIban] = useState(payload.iban || "CH93 0076 2011 6238 5295 7");
  const [chAmount, setChAmount] = useState(String(totals.grossTotal.toFixed(2)));
  const [chCurrency, setChCurrency] = useState<"CHF" | "EUR">(payload.currency === "EUR" ? "EUR" : "CHF");
  const [chMsg, setChMsg] = useState(payload.invoiceNumber || "QR-CH-2026-01");

  // Saudi ZATCA TLV state
  const [saSeller, setSaSeller] = useState(payload.sellerName || "Riyadh Cloud Systems LLC");
  const [saVat, setSaVat] = useState((payload.sellerVatId || "310122393500003").replace(/[^0-9]/g, "").slice(0, 15) || "310122393500003");
  const [saTotal, setSaTotal] = useState(String(totals.grossTotal.toFixed(2)));
  const [saVatAmt, setSaVatAmt] = useState(String(totals.taxTotal.toFixed(2)));

  // US 1099-NEC / W-9 state
  const [usTin, setUsTin] = useState(payload.sellerVatId || "84-2910456");
  const [usAnnualTotal, setUsAnnualTotal] = useState(String(totals.grossTotal.toFixed(2)));

  if (slug === "swiss-qr-bill-rechnung-iso-20022") {
    const { payload: spcPayload, svg } = renderSwissQrBillSvg(
      {
        iban: chIban,
        creditorName: payload.sellerName,
        creditorStreet: payload.sellerAddress,
        creditorPostal: payload.sellerPostal,
        creditorCity: payload.sellerCity,
        creditorCountry: "CH",
        amount: Number(chAmount) || 0,
        currency: chCurrency,
        debtorName: payload.buyerName,
        debtorPostal: payload.buyerPostal,
        debtorCity: payload.buyerCity,
        unstructuredMessage: chMsg,
      },
      196
    );
    const chIbanClean = chIban.replace(/\s+/g, "").toUpperCase();
    const isChValid = /^(CH|LI)\d{2}[A-Z0-9]{17}$/.test(chIbanClean);

    return (
      <section
        className="dc-section"
        style={{
          background: "linear-gradient(135deg, #1f1215 0%, #3b1118 55%, #111827 100%)",
          color: "#ffffff",
          borderRadius: 18,
          padding: "24px 26px",
          marginBottom: 28,
          border: "1px solid rgba(248,113,113,0.35)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ flex: "1 1 360px", minWidth: 260 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(220,38,38,0.22)", border: "1px solid rgba(252,165,165,0.45)", padding: "4px 11px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#fecaca", marginBottom: 10 }}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>SIX Swiss QR-Bill · ISO 20022 SPC v0200 Live Engine</span>
            </div>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.35rem", fontWeight: 800, color: "#ffffff" }}>
              <span>Live Swiss QR-Rechnung Code Generator (with Official Swiss Cross)</span>
            </h2>
            <p style={{ margin: "0 0 14px", fontSize: "0.9rem", color: "#e2e8f0", lineHeight: 1.6 }}>
              <span>Generates a real scannable SIX ISO 20022 SPC v0200 Swiss QR-Bill directly in your browser for PostFinance, UBS, Raiffeisen, and ZKB e-banking apps.</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#cbd5e1" }}>
                <span>Swiss IBAN / QR-IBAN</span>
                <input value={chIban} onChange={(e) => setChIban(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #475569", background: "#0f172a", color: "#fff", fontSize: 14 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#cbd5e1" }}>
                <span>Amount ({chCurrency})</span>
                <input value={chAmount} onChange={(e) => setChAmount(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #475569", background: "#0f172a", color: "#fff", fontSize: 14 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#cbd5e1" }}>
                <span>Currency</span>
                <select value={chCurrency} onChange={(e) => setChCurrency(e.target.value as "CHF" | "EUR")} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #475569", background: "#0f172a", color: "#fff", fontSize: 14 }}>
                  <option value="CHF">CHF</option>
                  <option value="EUR">EUR</option>
                </select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#cbd5e1" }}>
                <span>Payment Reference</span>
                <input value={chMsg} onChange={(e) => setChMsg(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #475569", background: "#0f172a", color: "#fff", fontSize: 14 }} />
              </label>
            </div>
            <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: isChValid ? "#86efac" : "#fde047" }}>
                {isChValid ? "✓ Valid 21-char CH/LI IBAN format" : "⚠ Enter a 21-character CH/LI IBAN"}
              </span>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([svg], { type: "image/svg+xml" });
                  const u = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = u;
                  a.download = `swiss-qr-bill-${chMsg.replace(/[^a-zA-Z0-9_-]/g, "") || "ch"}.svg`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(u), 1000);
                }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, background: "#dc2626", color: "#fff", border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
              >
                <Download size={14} aria-hidden="true" />
                <span>Download Swiss QR SVG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(spcPayload);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.22)", fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}
              >
                <Copy size={13} aria-hidden="true" />
                <span>{copied ? "SPC Payload Copied" : "Copy SPC v0200"}</span>
              </button>
            </div>
          </div>
          <div style={{ background: "#ffffff", padding: 14, borderRadius: 14, textAlign: "center", boxShadow: "0 10px 28px rgba(0,0,0,0.35)" }}>
            <div dangerouslySetInnerHTML={{ __html: svg }} />
            <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 700, color: "#0f172a" }}>
              <span>SIX ISO 20022 · {chCurrency} {Number(chAmount || 0).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (slug === "saudi-zatca-fatoora-einvoice-template") {
    const { tlvBase64, svg } = renderZatcaQrSvg(
      {
        sellerName: saSeller,
        vatNumber: saVat,
        timestampIso: `${payload.issueDate || "2026-12-10"}T12:00:00Z`,
        invoiceTotal: Number(saTotal) || 0,
        vatTotal: Number(saVatAmt) || 0,
      },
      196
    );
    const vatOk = /^3\d{13}3$/.test(saVat.replace(/[^0-9]/g, ""));

    return (
      <section
        className="dc-section"
        style={{
          background: "linear-gradient(135deg, #052e16 0%, #064e3b 55%, #0f172a 100%)",
          color: "#ffffff",
          borderRadius: 18,
          padding: "24px 26px",
          marginBottom: 28,
          border: "1px solid rgba(52,211,153,0.4)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ flex: "1 1 360px", minWidth: 260 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(16,185,129,0.22)", border: "1px solid rgba(110,231,183,0.45)", padding: "4px 11px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#a7f3d0", marginBottom: 10 }}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Saudi ZATCA Fatoora · Live TLV Base64 QR Encoder (Tags 1–5)</span>
            </div>
            <h2 style={{ margin: "0 0 8px", fontSize: "1.35rem", fontWeight: 800, color: "#ffffff" }}>
              <span>Live ZATCA Fatoora TLV QR Code Generator (15% VAT · SAR)</span>
            </h2>
            <p style={{ margin: "0 0 14px", fontSize: "0.9rem", color: "#d1fae5", lineHeight: 1.6 }}>
              <span>Encodes Tags 1–5 (Seller Name, 15-Digit VAT Registration Number, ISO Timestamp, Gross Total, 15% VAT Amount) into ZATCA-compliant binary TLV Base64 locally in your browser.</span>
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#a7f3d0" }}>
                <span>Seller Name (Tag 1)</span>
                <input value={saSeller} onChange={(e) => setSaSeller(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #047857", background: "#022c22", color: "#fff", fontSize: 14 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#a7f3d0" }}>
                <span>15-Digit VAT # (Tag 2)</span>
                <input value={saVat} onChange={(e) => setSaVat(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #047857", background: "#022c22", color: "#fff", fontSize: 14 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#a7f3d0" }}>
                <span>Invoice Total SAR (Tag 4)</span>
                <input value={saTotal} onChange={(e) => setSaTotal(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #047857", background: "#022c22", color: "#fff", fontSize: 14 }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#a7f3d0" }}>
                <span>15% VAT Total SAR (Tag 5)</span>
                <input value={saVatAmt} onChange={(e) => setSaVatAmt(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #047857", background: "#022c22", color: "#fff", fontSize: 14 }} />
              </label>
            </div>
            <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: vatOk ? "#86efac" : "#fde047" }}>
                {vatOk ? "✓ Valid 15-digit KSA VAT format (3...3)" : "⚠ Saudi VAT IDs are 15 digits starting & ending with 3"}
              </span>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([svg], { type: "image/svg+xml" });
                  const u = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = u;
                  a.download = "zatca-fatoora-qr.svg";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(u), 1000);
                }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, background: "#10b981", color: "#022c22", border: "none", fontWeight: 800, fontSize: 13, cursor: "pointer" }}
              >
                <Download size={14} aria-hidden="true" />
                <span>Download ZATCA QR SVG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(tlvBase64);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.22)", fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}
              >
                <Copy size={13} aria-hidden="true" />
                <span>{copied ? "TLV Base64 Copied" : "Copy TLV Base64"}</span>
              </button>
            </div>
          </div>
          <div style={{ background: "#ffffff", padding: 14, borderRadius: 14, textAlign: "center", boxShadow: "0 10px 28px rgba(0,0,0,0.35)" }}>
            <div dangerouslySetInnerHTML={{ __html: svg }} />
            <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 700, color: "#064e3b" }}>
              <span>ZATCA TLV Base64 · SAR {Number(saTotal || 0).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (slug === "us-contractor-1099-nec-invoice-w9") {
    const tinClean = usTin.replace(/[^0-9]/g, "");
    const tinValid = tinClean.length === 9;
    const annualNum = Number(usAnnualTotal) || 0;
    const needs1099 = annualNum >= 600;

    return (
      <section
        className="dc-section"
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #172554 100%)",
          color: "#ffffff",
          borderRadius: 18,
          padding: "24px 26px",
          marginBottom: 28,
          border: "1px solid rgba(96,165,250,0.4)",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(59,130,246,0.25)", border: "1px solid rgba(147,197,253,0.45)", padding: "4px 11px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#bfdbfe", marginBottom: 10 }}>
          <ShieldCheck size={14} aria-hidden="true" />
          <span>IRS Form 1099-NEC &amp; W-9 Pre-Flight Compliance Checker</span>
        </div>
        <h2 style={{ margin: "0 0 8px", fontSize: "1.35rem", fontWeight: 800, color: "#ffffff" }}>
          <span>Live IRS 1099-NEC Threshold &amp; W-9 EIN/TIN Validator</span>
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginTop: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, color: "#bfdbfe" }}>
            <span>Contractor EIN / TIN (9 digits, XX-XXXXXXX)</span>
            <input value={usTin} onChange={(e) => setUsTin(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #3b82f6", background: "#0f172a", color: "#fff", fontSize: 15 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, color: "#bfdbfe" }}>
            <span>YTD Nonemployee Compensation (USD)</span>
            <input value={usAnnualTotal} onChange={(e) => setUsAnnualTotal(e.target.value)} style={{ padding: "9px 11px", borderRadius: 8, border: "1px solid #3b82f6", background: "#0f172a", color: "#fff", fontSize: 15 }} />
          </label>
          <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 10, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.16)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: tinValid ? "#86efac" : "#fde047" }}>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{tinValid ? "9-Digit EIN/TIN Format Valid" : "Enter 9-digit EIN/SSN on W-9"}</span>
            </div>
            <div style={{ marginTop: 6, fontSize: 12.5, color: "#e2e8f0" }}>
              <span>{needs1099 ? "⚠ ≥ $600 YTD: Payer must file IRS Form 1099-NEC by Jan 31 (collect signed Form W-9 before payout)." : "Below $600 IRS Form 1099-NEC filing threshold (keep W-9 on file for audit trail)."}</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return null;
}
