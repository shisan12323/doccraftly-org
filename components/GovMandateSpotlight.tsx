"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Copy, Download, ShieldCheck } from "lucide-react";
import type { DocumentPayload } from "@/lib/einvoice-xml";
import { computeTotals } from "@/lib/einvoice-xml";
import { renderSwissQrBillSvg, renderZatcaQrSvg } from "@/lib/girocode";

function escXml(s: string): string {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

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

  // UAE PINT AE state
  const [aeSellerTrn, setAeSellerTrn] = useState("100482910300003");
  const [aeBuyerTrn, setAeBuyerTrn] = useState("100591028400003");
  const [aeNet, setAeNet] = useState(String(totals.netTotal.toFixed(2)));
  const [aeVatRate, setAeVatRate] = useState<"5" | "0">("5");

  // Singapore InvoiceNow state
  const [sgUen, setSgUen] = useState("202012345K");
  const [sgBuyerUen, setSgBuyerUen] = useState("201898765M");
  const [sgNet, setSgNet] = useState(String(totals.netTotal.toFixed(2)));
  const [sgGstRate, setSgGstRate] = useState<"9" | "0">("9");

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

  if (slug === "uae-pint-ae-peppol-einvoice-template") {
    const cleanSellerTrn = aeSellerTrn.replace(/[^0-9]/g, "");
    const cleanBuyerTrn = aeBuyerTrn.replace(/[^0-9]/g, "");
    const trnValid = /^100\d{12}$/.test(cleanSellerTrn);
    const buyerTrnValid = /^100\d{12}$/.test(cleanBuyerTrn);
    const netNum = Math.max(0, Number(aeNet) || 0);
    const rateNum = Number(aeVatRate) || 0;
    const vatNum = Number(((netNum * rateNum) / 100).toFixed(2));
    const grossNum = Number((netNum + vatNum).toFixed(2));
    const pintAeXml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:peppol:pint:billing-1@ae-1</cbc:CustomizationID>
  <cbc:ProfileID>urn:peppol:bis:billing</cbc:ProfileID>
  <cbc:ID>${escXml(payload.invoiceNumber || "AE-2027-0192")}</cbc:ID>
  <cbc:IssueDate>${escXml(payload.issueDate || "2027-01-15")}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>AED</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cbc:EndpointID schemeID="0235">${cleanSellerTrn || "100482910300003"}</cbc:EndpointID><cac:PartyTaxScheme><cbc:CompanyID>${cleanSellerTrn || "100482910300003"}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${escXml(payload.sellerName || "Al Noor Digital Infrastructure LLC")}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cbc:EndpointID schemeID="0235">${cleanBuyerTrn || "100591028400003"}</cbc:EndpointID><cac:PartyTaxScheme><cbc:CompanyID>${cleanBuyerTrn || "100591028400003"}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${escXml(payload.buyerName || "Emirates Precision Trading FZCO")}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:TaxTotal><cbc:TaxAmount currencyID="AED">${vatNum.toFixed(2)}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="AED">${netNum.toFixed(2)}</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="AED">${netNum.toFixed(2)}</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="AED">${grossNum.toFixed(2)}</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="AED">${grossNum.toFixed(2)}</cbc:PayableAmount></cac:LegalMonetaryTotal>
</Invoice>`;

    return (
      <section
        className="dc-section"
        style={{
          background: "linear-gradient(135deg, #1c1917 0%, #78350f 55%, #064e3b 100%)",
          color: "#ffffff",
          borderRadius: 18,
          padding: "24px 26px",
          marginBottom: 28,
          border: "1px solid rgba(251,191,36,0.45)",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(245,158,11,0.22)", border: "1px solid rgba(252,211,77,0.45)", padding: "4px 11px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#fde68a", marginBottom: 10 }}>
          <ShieldCheck size={14} aria-hidden="true" />
          <span>UAE FTA · PINT AE Peppol UBL 2.1 Live XML Builder (2027 Mandate)</span>
        </div>
        <h2 style={{ margin: "0 0 8px", fontSize: "1.35rem", fontWeight: 800, color: "#ffffff" }}>
          <span>Live UAE 15-Digit TRN Validator &amp; PINT AE Peppol XML Generator</span>
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, marginTop: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#fef3c7" }}>
            <span>Supplier FTA TRN (15 digits)</span>
            <input value={aeSellerTrn} onChange={(e) => setAeSellerTrn(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d97706", background: "#1c1917", color: "#fff", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#fef3c7" }}>
            <span>Buyer FTA TRN (15 digits)</span>
            <input value={aeBuyerTrn} onChange={(e) => setAeBuyerTrn(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d97706", background: "#1c1917", color: "#fff", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#fef3c7" }}>
            <span>Net Amount (AED)</span>
            <input value={aeNet} onChange={(e) => setAeNet(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d97706", background: "#1c1917", color: "#fff", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#fef3c7" }}>
            <span>UAE VAT Rate</span>
            <select value={aeVatRate} onChange={(e) => setAeVatRate(e.target.value as "5" | "0")} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d97706", background: "#1c1917", color: "#fff", fontSize: 14 }}>
              <option value="5">5% Standard UAE VAT</option>
              <option value="0">0% Zero-Rated Export</option>
            </select>
          </label>
        </div>
        <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", background: "rgba(0,0,0,0.28)", borderRadius: 12, padding: "12px 14px" }}>
          <div style={{ display: "grid", gap: 4, fontSize: 12.5 }}>
            <span style={{ fontWeight: 700, color: trnValid && buyerTrnValid ? "#86efac" : "#fde047" }}>
              {trnValid && buyerTrnValid ? "✓ Both Supplier & Buyer 15-digit FTA TRNs valid (100...)" : "⚠ UAE FTA TRN must be 15 digits starting with 100"}
            </span>
            <span style={{ color: "#e7e5e4" }}>
              Net: AED {netNum.toFixed(2)} + VAT ({rateNum}%): AED {vatNum.toFixed(2)} = <strong>AED {grossNum.toFixed(2)}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([pintAeXml], { type: "application/xml;charset=utf-8" });
              const u = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = u;
              a.download = `uae-pint-ae-${cleanSellerTrn.slice(-6) || "2027"}.xml`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(u), 1000);
            }}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 15px", borderRadius: 8, background: "#f59e0b", color: "#1c1917", border: "none", fontWeight: 800, fontSize: 13, cursor: "pointer" }}
          >
            <Download size={14} aria-hidden="true" />
            <span>Download PINT AE UBL 2.1 XML</span>
          </button>
        </div>
      </section>
    );
  }

  if (slug === "singapore-invoicenow-iras-gst-template") {
    const cleanUen = sgUen.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    const cleanBuyerUen = sgBuyerUen.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    const uenValid = /^[0-9A-Z]{9,10}$/.test(cleanUen);
    const peppolId = `0195:SGUEN${cleanUen || "202012345K"}`;
    const buyerPeppolId = `0195:SGUEN${cleanBuyerUen || "201898765M"}`;
    const netNum = Math.max(0, Number(sgNet) || 0);
    const rateNum = Number(sgGstRate) || 0;
    const gstNum = Number(((netNum * rateNum) / 100).toFixed(2));
    const grossNum = Number((netNum + gstNum).toFixed(2));
    const pintSgXml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:peppol:pint:billing-1@sg-1</cbc:CustomizationID>
  <cbc:ProfileID>urn:peppol:bis:billing</cbc:ProfileID>
  <cbc:ID>${escXml(payload.invoiceNumber || "SG-INV-2026-0842")}</cbc:ID>
  <cbc:IssueDate>${escXml(payload.issueDate || "2026-12-10")}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>SGD</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cbc:EndpointID schemeID="0195">SGUEN${cleanUen || "202012345K"}</cbc:EndpointID><cac:PartyTaxScheme><cbc:CompanyID>${cleanUen || "202012345K"}</cbc:CompanyID><cac:TaxScheme><cbc:ID>GST</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${escXml(payload.sellerName || "Marina Bay Cloud Engineering Pte. Ltd.")}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cbc:EndpointID schemeID="0195">SGUEN${cleanBuyerUen || "201898765M"}</cbc:EndpointID><cac:PartyLegalEntity><cbc:RegistrationName>${escXml(payload.buyerName || "Raffles Precision Systems Pte. Ltd.")}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:TaxTotal><cbc:TaxAmount currencyID="SGD">${gstNum.toFixed(2)}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="SGD">${netNum.toFixed(2)}</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="SGD">${netNum.toFixed(2)}</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="SGD">${grossNum.toFixed(2)}</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="SGD">${grossNum.toFixed(2)}</cbc:PayableAmount></cac:LegalMonetaryTotal>
</Invoice>`;

    return (
      <section
        className="dc-section"
        style={{
          background: "linear-gradient(135deg, #1e1b2e 0%, #881337 55%, #0f172a 100%)",
          color: "#ffffff",
          borderRadius: 18,
          padding: "24px 26px",
          marginBottom: 28,
          border: "1px solid rgba(251,113,133,0.45)",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(244,63,94,0.24)", border: "1px solid rgba(253,164,175,0.45)", padding: "4px 11px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: "#fecdd3", marginBottom: 10 }}>
          <ShieldCheck size={14} aria-hidden="true" />
          <span>IRAS / IMDA InvoiceNow · PINT SG Peppol UBL 2.1 Engine (9% GST)</span>
        </div>
        <h2 style={{ margin: "0 0 8px", fontSize: "1.35rem", fontWeight: 800, color: "#ffffff" }}>
          <span>Live Singapore UEN → 0195:SGUEN Peppol ID &amp; PINT SG XML Builder</span>
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, marginTop: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#ffe4e6" }}>
            <span>Supplier ACRA UEN (9–10 chars)</span>
            <input value={sgUen} onChange={(e) => setSgUen(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #f43f5e", background: "#0f172a", color: "#fff", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#ffe4e6" }}>
            <span>Buyer ACRA UEN</span>
            <input value={sgBuyerUen} onChange={(e) => setSgBuyerUen(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #f43f5e", background: "#0f172a", color: "#fff", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#ffe4e6" }}>
            <span>Net Amount (SGD)</span>
            <input value={sgNet} onChange={(e) => setSgNet(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #f43f5e", background: "#0f172a", color: "#fff", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#ffe4e6" }}>
            <span>Singapore GST Rate</span>
            <select value={sgGstRate} onChange={(e) => setSgGstRate(e.target.value as "9" | "0")} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #f43f5e", background: "#0f172a", color: "#fff", fontSize: 14 }}>
              <option value="9">9% Standard-Rated GST</option>
              <option value="0">0% Zero-Rated Export</option>
            </select>
          </label>
        </div>
        <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: "12px 14px" }}>
          <div style={{ display: "grid", gap: 4, fontSize: 12.5 }}>
            <span style={{ fontWeight: 700, color: uenValid ? "#86efac" : "#fde047" }}>
              {uenValid ? `✓ InvoiceNow Peppol ID: ${peppolId} → ${buyerPeppolId}` : "⚠ Enter a valid 9–10 character Singapore ACRA UEN"}
            </span>
            <span style={{ color: "#e2e8f0" }}>
              Net: SGD {netNum.toFixed(2)} + GST ({rateNum}%): SGD {gstNum.toFixed(2)} = <strong>SGD {grossNum.toFixed(2)}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const blob = new Blob([pintSgXml], { type: "application/xml;charset=utf-8" });
              const u = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = u;
              a.download = `singapore-invoicenow-${cleanUen || "sg"}.xml`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(u), 1000);
            }}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 15px", borderRadius: 8, background: "#e11d48", color: "#fff", border: "none", fontWeight: 800, fontSize: 13, cursor: "pointer" }}
          >
            <Download size={14} aria-hidden="true" />
            <span>Download PINT SG InvoiceNow XML</span>
          </button>
        </div>
      </section>
    );
  }

  return null;
}
