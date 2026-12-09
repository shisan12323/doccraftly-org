"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FileCheck2,
  FileCode2,
  Download,
  Plus,
  Trash2,
  ShieldCheck,
  Package,
  Receipt,
  Globe2,
  Upload,
  CloudUpload,
  Archive,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import {
  computeTotals,
  extractXmlFromPdfBytes,
  generateEn16931CiiXml,
  validateEn16931Xml,
  type DocumentPayload,
  type EuProfile,
  type ParsedEInvoiceSummary,
} from "@/lib/einvoice-xml";
import { renderGiroCodeSvg } from "@/lib/girocode";
import { buildCompliancePdf, createZipArchive } from "@/lib/pdf-builder";

interface DocumentWorkbenchProps {
  initialPayload: DocumentPayload;
  templateSlug?: string;
}

const MODE_TABS: { id: DocumentPayload["mode"]; label: string; icon: "eu" | "val" | "jp" | "exp" | "rec" }[] = [
  { id: "eu-einvoice", label: "EU EN 16931 E-Invoice", icon: "eu" },
  { id: "validator", label: "XML / PDF Validator", icon: "val" },
  { id: "japan-invoice", label: "Japan Qualified Invoice", icon: "jp" },
  { id: "commercial-export", label: "Commercial & Export", icon: "exp" },
  { id: "receipt-payslip", label: "Receipt & Payslip", icon: "rec" },
];

function triggerDownload(bytes: Uint8Array, filename: string, mimeType: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function DocumentWorkbench({ initialPayload, templateSlug }: DocumentWorkbenchProps) {
  const [doc, setDoc] = useState<DocumentPayload>(initialPayload);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err" | "warn"; text: string } | null>(null);
  const [showXml, setShowXml] = useState(false);

  // Validator state
  const [validatorInput, setValidatorInput] = useState<string>("");
  const [validationResult, setValidationResult] = useState<ParsedEInvoiceSummary | null>(null);

  const totals = useMemo(() => computeTotals(doc), [doc]);
  const generatedXml = useMemo(
    () => (doc.mode === "eu-einvoice" ? generateEn16931CiiXml(doc) : ""),
    [doc]
  );

  const giroCode = useMemo(() => {
    if (doc.mode !== "eu-einvoice") return null;
    if (doc.iban.replace(/\s+/g, "").length < 12) return null;
    return renderGiroCodeSvg(
      {
        beneficiaryName: doc.sellerName,
        iban: doc.iban,
        bic: doc.bic,
        amountEur: totals.grossTotal,
        remittanceText: doc.paymentNote || doc.invoiceNumber,
      },
      112
    );
  }, [doc.mode, doc.sellerName, doc.iban, doc.bic, doc.paymentNote, doc.invoiceNumber, totals.grossTotal]);

  const japanRegValid = /^T\d{13}$/.test((doc.japanRegNumber || "").trim());

  const updateField = <K extends keyof DocumentPayload>(key: K, value: DocumentPayload[K]) => {
    setDoc((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (idx: number, patch: Partial<DocumentPayload["items"][number]>) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const addItem = () => {
    setDoc((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `item-${Date.now()}`,
          description: "New Service or Product Line",
          quantity: 1,
          unitCode: "C62",
          unitPrice: 100,
          taxRate: prev.mode === "japan-invoice" ? 10 : prev.mode === "commercial-export" ? 0 : 19,
          hsCode: "8471.30",
          netWeightKg: 2,
          grossWeightKg: 2.5,
          cartons: 1,
        },
      ],
    }));
  };

  const removeItem = (idx: number) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== idx) : prev.items,
    }));
  };

  const addDeduction = () => {
    setDoc((prev) => ({
      ...prev,
      deductions: [...(prev.deductions || []), { id: `ded-${Date.now()}`, label: "Other Deduction", amount: 100 }],
    }));
  };

  const updateDeduction = (idx: number, patch: { label?: string; amount?: number }) => {
    setDoc((prev) => ({
      ...prev,
      deductions: (prev.deductions || []).map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }));
  };

  const removeDeduction = (idx: number) => {
    setDoc((prev) => ({
      ...prev,
      deductions: (prev.deductions || []).filter((_, i) => i !== idx),
    }));
  };

  const safeSlugName = (doc.invoiceNumber || "document").replace(/[^a-zA-Z0-9_-]/g, "_");

  const handleDraftDownload = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const { pdfBytes } = await buildCompliancePdf(doc, { watermarked: true });
      triggerDownload(pdfBytes, `${safeSlugName}-draft.pdf`, "application/pdf");
      setStatus({
        kind: "ok",
        text: "Watermarked draft PDF downloaded. Use 1 credit to export clean unwatermarked PDF/A-3 + XML + ZIP.",
      });
    } catch {
      setStatus({ kind: "err", text: "Unable to build PDF. Please check your entries." });
    } finally {
      setBusy(false);
    }
  };

  const handleCleanExport = async (asZip: boolean) => {
    setBusy(true);
    setStatus(null);
    try {
      const deductRes = await fetch("/api/credits/deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          amount: 1,
          reason: asZip ? "clean_zip_export" : "clean_pdf_export",
          refId: doc.invoiceNumber,
        }),
      });

      const deductJson = (await deductRes.json().catch(() => ({}))) as {
        ok?: boolean;
        balance?: number;
        error?: string;
      };

      if (!deductRes.ok) {
        setStatus({
          kind: "warn",
          text:
            deductJson.error ||
            "Sign in or start a free guest account (10 welcome credits) to export unwatermarked files.",
        });
        return;
      }

      if (typeof deductJson.balance === "number") {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { credits: deductJson.balance } }));
      }

      const { pdfBytes, xmlString } = await buildCompliancePdf(doc, { watermarked: false });

      if (asZip) {
        const files: { name: string; data: Uint8Array }[] = [
          { name: `${safeSlugName}.pdf`, data: pdfBytes },
        ];
        if (xmlString) {
          files.push({ name: "factur-x.xml", data: new TextEncoder().encode(xmlString) });
        }
        const zipBytes = createZipArchive(files);
        triggerDownload(zipBytes, `${safeSlugName}-bundle.zip`, "application/zip");
        setStatus({
          kind: "ok",
          text: `Clean ZIP bundle downloaded (1 credit used · Remaining balance: ${deductJson.balance ?? 0}).`,
        });
      } else {
        triggerDownload(pdfBytes, `${safeSlugName}.pdf`, "application/pdf");
        setStatus({
          kind: "ok",
          text: `Clean unwatermarked PDF/A-3 downloaded (1 credit used · Remaining balance: ${deductJson.balance ?? 0}).`,
        });
      }
    } catch {
      setStatus({ kind: "err", text: "Clean export failed. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveToLibrary = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const { pdfBytes, xmlString } = await buildCompliancePdf(doc, { watermarked: false });
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          docMode: doc.mode,
          templateSlug: templateSlug || null,
          title: doc.docTitle || "Compliance Document",
          docNumber: doc.invoiceNumber,
          currency: doc.currency,
          totalAmount:
            doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? totals.netPay : totals.grossTotal,
          payload: doc,
          pdfBase64: uint8ToBase64(pdfBytes),
          xmlContent: xmlString || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok) {
        setStatus({ kind: "warn", text: json.error || "Sign in to save documents to your cloud library." });
        return;
      }
      setStatus({ kind: "ok", text: `Archived to your private library (${json.id}). View anytime in Library.` });
    } catch {
      setStatus({ kind: "err", text: "Could not archive document." });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadXmlOnly = () => {
    if (!generatedXml) return;
    triggerDownload(new TextEncoder().encode(generatedXml), `${safeSlugName}-en16931.xml`, "application/xml");
    setStatus({ kind: "ok", text: "EN 16931 UN/CEFACT CII XML downloaded." });
  };

  const handleValidatorFile = async (file: File | null) => {
    if (!file) return;
    setStatus(null);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      if (file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf") {
        const extracted = extractXmlFromPdfBytes(buf);
        if (!extracted) {
          setStatus({
            kind: "err",
            text: "No embedded EN 16931 / ZUGFeRD / Factur-X XML found inside this PDF file.",
          });
          setValidationResult(null);
          return;
        }
        setValidatorInput(extracted);
        setValidationResult(validateEn16931Xml(extracted));
        setStatus({ kind: "ok", text: `Extracted embedded XML from ${file.name} locally in your browser.` });
      } else {
        const text = new TextDecoder("utf-8").decode(buf);
        setValidatorInput(text);
        setValidationResult(validateEn16931Xml(text));
        setStatus({ kind: "ok", text: `Validated ${file.name} locally in your browser.` });
      }
    } catch {
      setStatus({ kind: "err", text: "Unable to read the selected file." });
    }
  };

  const handleValidatePasted = () => {
    if (!validatorInput.trim()) {
      setStatus({ kind: "warn", text: "Paste ZUGFeRD / XRechnung / Factur-X XML or upload a PDF/A-3 file first." });
      return;
    }
    setValidationResult(validateEn16931Xml(validatorInput));
    setStatus({ kind: "ok", text: "EN 16931 validation complete." });
  };

  const handleLoadWorkbenchXmlToValidator = () => {
    const sample = generateEn16931CiiXml({ ...doc, mode: "eu-einvoice" });
    setValidatorInput(sample);
    setValidationResult(validateEn16931Xml(sample));
    setStatus({ kind: "ok", text: "Loaded current workbench EN 16931 CII XML and ran all compliance checks." });
  };

  return (
    <section className="dc-workbench" id="workbench" aria-label="DocCraftly Compliance Workbench">
      {/* Mode Switcher */}
      <div className="dc-mode-bar" role="tablist" aria-label="Document Modes">
        {MODE_TABS.map((tab) => {
          const active = doc.mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`dc-mode-tab ${active ? "dc-mode-tab-active" : ""}`}
              onClick={() => {
                updateField("mode", tab.id);
                setStatus(null);
              }}
            >
              {tab.icon === "eu" && <ShieldCheck size={16} />}
              {tab.icon === "val" && <FileCheck2 size={16} />}
              {tab.icon === "jp" && <Globe2 size={16} />}
              {tab.icon === "exp" && <Package size={16} />}
              {tab.icon === "rec" && <Receipt size={16} />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Mode 2: Free E-Invoice XML / PDF Validator & Reader */}
      {doc.mode === "validator" ? (
        <div className="dc-wb-grid">
          <div className="dc-wb-editor">
            <div className="dc-form-section">
              <div className="dc-form-section-title">
                <span>Local Browser EN 16931 Validator &amp; PDF/A-3 Reader</span>
                <span className="dc-badge dc-badge-cobalt">100% Client-Side</span>
              </div>
              <p style={{ margin: "0 0 12px", fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
                Upload any ZUGFeRD 2.3 PDF/A-3, Factur-X PDF, or XRechnung 3.0 XML file. DocCraftly extracts embedded
                XML locally and checks mandatory EN 16931 BT fields with zero server uploads.
              </p>

              <div className="dc-action-bar" style={{ marginTop: 0, marginBottom: 12 }}>
                <label className="dc-btn dc-btn-primary" style={{ cursor: "pointer" }}>
                  <Upload size={16} />
                  <span>Upload XML or PDF/A-3</span>
                  <input
                    type="file"
                    accept=".xml,.pdf,application/xml,text/xml,application/pdf"
                    style={{ display: "none" }}
                    onChange={(e) => handleValidatorFile(e.target.files?.[0] || null)}
                  />
                </label>
                <button type="button" className="dc-btn dc-btn-outline" onClick={handleLoadWorkbenchXmlToValidator}>
                  <FileCode2 size={16} />
                  <span>Validate Current Workbench XML</span>
                </button>
              </div>

              <div className="dc-field">
                <label className="dc-label" htmlFor="dc-xml-paste">
                  Or Paste UN/CEFACT CII / UBL 2.1 XML
                </label>
                <textarea
                  id="dc-xml-paste"
                  className="dc-textarea"
                  style={{ minHeight: 220, fontFamily: "var(--dc-font-mono)", fontSize: "0.85rem" }}
                  placeholder="<rsm:CrossIndustryInvoice ...>"
                  value={validatorInput}
                  onChange={(e) => setValidatorInput(e.target.value)}
                />
              </div>

              <div className="dc-action-bar">
                <button type="button" className="dc-btn dc-btn-teal" onClick={handleValidatePasted}>
                  <FileCheck2 size={16} />
                  <span>Run EN 16931 BT Validation</span>
                </button>
              </div>

              {status && (
                <div className={`dc-status-banner dc-status-${status.kind}`}>{status.text}</div>
              )}
            </div>
          </div>

          <div className="dc-wb-output">
            <div className="dc-ledger-card">
              <div className="dc-form-section-title" style={{ marginBottom: 12 }}>
                <span>Human-Readable Invoice Summary &amp; BT Audit</span>
              </div>

              {!validationResult ? (
                <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.92rem", margin: 0 }}>
                  Select a ZUGFeRD / Factur-X PDF/A-3, upload an XRechnung XML, or click{" "}
                  <strong>Validate Current Workbench XML</strong> to inspect BT-1, BT-2, BT-5, BT-9, VAT IDs, line-item
                  reconciliation, and tax math.
                </p>
              ) : (
                <>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                    <span className="dc-badge dc-badge-cobalt">{validationResult.format}</span>
                    <span className="dc-badge dc-badge-pass">{validationResult.passCount} Passed</span>
                    {validationResult.warnCount > 0 && (
                      <span className="dc-badge dc-badge-warn">{validationResult.warnCount} Warnings</span>
                    )}
                    {validationResult.failCount > 0 && (
                      <span className="dc-badge dc-badge-fail">{validationResult.failCount} Failed</span>
                    )}
                  </div>

                  <div className="dc-totals-box" style={{ marginTop: 0, marginBottom: 12 }}>
                    <div className="dc-total-row">
                      <span>Invoice No (BT-1)</span>
                      <strong>{validationResult.invoiceNumber || "Missing"}</strong>
                    </div>
                    <div className="dc-total-row">
                      <span>Seller</span>
                      <strong>{validationResult.sellerName || "Missing"}</strong>
                    </div>
                    <div className="dc-total-row">
                      <span>Buyer</span>
                      <strong>{validationResult.buyerName || "Missing"}</strong>
                    </div>
                    <div className="dc-total-row">
                      <span>Issue / Due Date</span>
                      <span>
                        {validationResult.issueDate || "-"} / {validationResult.dueDate || "-"}
                      </span>
                    </div>
                    <div className="dc-total-row dc-total-grand">
                      <span>Grand Total ({validationResult.currency || "EUR"})</span>
                      <span>{validationResult.declaredGross.toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: 8 }}>
                    {validationResult.checks.map((chk) => (
                      <div
                        key={chk.btCode}
                        style={{
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: "1px solid var(--dc-border)",
                          background: "#ffffff",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ fontSize: "0.86rem" }}>
                            {chk.btCode} · {chk.label}
                          </strong>
                          <span className={`dc-badge dc-badge-${chk.status}`}>
                            {chk.status === "pass" && <CheckCircle2 size={13} style={{ marginRight: 4 }} />}
                            {chk.status === "warn" && <AlertTriangle size={13} style={{ marginRight: 4 }} />}
                            {chk.status === "fail" && <XCircle size={13} style={{ marginRight: 4 }} />}
                            {chk.status.toUpperCase()}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "var(--dc-ink)", marginTop: 4 }}>{chk.value}</div>
                        <div style={{ fontSize: "0.78rem", color: "var(--dc-ink-muted)", marginTop: 2 }}>{chk.detail}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Modes 1, 3, 4, 5: Structured Document Builder */
        <div className="dc-wb-grid">
          <div className="dc-wb-editor">
            {/* Mode-Specific Top Controls */}
            <div className="dc-form-section">
              <div className="dc-form-section-title">
                <span>Document Standard &amp; Header</span>
                <span className="dc-badge dc-badge-cobalt">{doc.currency}</span>
              </div>

              {doc.mode === "eu-einvoice" && (
                <div className="dc-field-grid dc-field-grid-3" style={{ marginBottom: 10 }}>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-eu-profile">EU Standard Profile</label>
                    <select
                      id="dc-eu-profile"
                      className="dc-select"
                      value={doc.euProfile}
                      onChange={(e) => updateField("euProfile", e.target.value as EuProfile)}
                    >
                      <option value="zugferd">ZUGFeRD 2.3 (PDF/A-3 + XML)</option>
                      <option value="xrechnung">XRechnung 3.0 (KoSIT CII)</option>
                      <option value="factur-x">Factur-X 1.07 (France EN 16931)</option>
                    </select>
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-buyer-ref">Buyer Ref / Leitweg-ID (BT-10)</label>
                    <input
                      id="dc-buyer-ref"
                      className="dc-input"
                      value={doc.buyerReference}
                      onChange={(e) => updateField("buyerReference", e.target.value)}
                    />
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-doc-title">Document Title</label>
                    <input
                      id="dc-doc-title"
                      className="dc-input"
                      value={doc.docTitle}
                      onChange={(e) => updateField("docTitle", e.target.value)}
                    />
                  </div>
                </div>
              )}

              {doc.mode === "japan-invoice" && (
                <div className="dc-field-grid dc-field-grid-2" style={{ marginBottom: 10 }}>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-jp-reg">
                      Qualified Invoice Registration No (T + 13 digits)
                    </label>
                    <input
                      id="dc-jp-reg"
                      className="dc-input"
                      value={doc.japanRegNumber}
                      placeholder="T1234567890123"
                      onChange={(e) => updateField("japanRegNumber", e.target.value.toUpperCase())}
                    />
                    <span
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        color: japanRegValid ? "var(--dc-teal)" : "var(--dc-danger)",
                      }}
                    >
                      {japanRegValid
                        ? "Valid NTA T+13-digit registration format"
                        : "Must start with T followed by exactly 13 digits"}
                    </span>
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-jp-type">Document Type</label>
                    <select
                      id="dc-jp-type"
                      className="dc-select"
                      value={doc.japanDocType}
                      onChange={(e) => {
                        const val = e.target.value as "invoice" | "receipt";
                        updateField("japanDocType", val);
                        updateField(
                          "docTitle",
                          val === "receipt" ? "OFFICIAL RECEIPT (RYOSHUSHO)" : "QUALIFIED INVOICE (TEKIKAKU SEIKYUSHO)"
                        );
                      }}
                    >
                      <option value="invoice">適格請求書 (Qualified Invoice)</option>
                      <option value="receipt">適格領収書 (Ryoshusho Receipt)</option>
                    </select>
                  </div>
                </div>
              )}

              {doc.mode === "commercial-export" && (
                <div className="dc-field-grid dc-field-grid-2" style={{ marginBottom: 10 }}>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-incoterm">Incoterm 2020</label>
                    <select
                      id="dc-incoterm"
                      className="dc-select"
                      value={doc.incoterm}
                      onChange={(e) => updateField("incoterm", e.target.value as DocumentPayload["incoterm"])}
                    >
                      <option value="FOB">FOB (Free On Board)</option>
                      <option value="CIF">CIF (Cost, Insurance &amp; Freight)</option>
                      <option value="DDP">DDP (Delivered Duty Paid)</option>
                      <option value="EXW">EXW (Ex Works)</option>
                      <option value="DAP">DAP (Delivered At Place)</option>
                    </select>
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-origin">Country of Origin</label>
                    <input
                      id="dc-origin"
                      className="dc-input"
                      value={doc.countryOfOrigin}
                      onChange={(e) => updateField("countryOfOrigin", e.target.value)}
                    />
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-pol">Port of Loading</label>
                    <input
                      id="dc-pol"
                      className="dc-input"
                      value={doc.portOfLoading}
                      onChange={(e) => updateField("portOfLoading", e.target.value)}
                    />
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-pod">Port of Discharge</label>
                    <input
                      id="dc-pod"
                      className="dc-input"
                      value={doc.portOfDischarge}
                      onChange={(e) => updateField("portOfDischarge", e.target.value)}
                    />
                  </div>
                </div>
              )}

              {doc.mode === "receipt-payslip" && (
                <div className="dc-field-grid dc-field-grid-3" style={{ marginBottom: 10 }}>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-rp-mode">Document Type</label>
                    <select
                      id="dc-rp-mode"
                      className="dc-select"
                      value={doc.payslipMode}
                      onChange={(e) => {
                        const v = e.target.value as "receipt" | "payslip";
                        updateField("payslipMode", v);
                        updateField("docTitle", v === "payslip" ? "LOHNABRECHNUNG / PAYSLIP" : "OFFICIAL RECEIPT");
                      }}
                    >
                      <option value="receipt">Official Receipt</option>
                      <option value="payslip">Payslip (Lohnabrechnung / Salary)</option>
                    </select>
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-emp-id">Employee / Account ID</label>
                    <input
                      id="dc-emp-id"
                      className="dc-input"
                      value={doc.employeeId}
                      onChange={(e) => updateField("employeeId", e.target.value)}
                    />
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-pay-period">Pay / Rental Period</label>
                    <input
                      id="dc-pay-period"
                      className="dc-input"
                      value={doc.payPeriod}
                      onChange={(e) => updateField("payPeriod", e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="dc-field-grid dc-field-grid-3">
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-inv-num">Document Number (BT-1)</label>
                  <input
                    id="dc-inv-num"
                    className="dc-input"
                    value={doc.invoiceNumber}
                    onChange={(e) => updateField("invoiceNumber", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-issue-date">Issue Date (BT-2)</label>
                  <input
                    id="dc-issue-date"
                    type="date"
                    className="dc-input"
                    value={doc.issueDate}
                    onChange={(e) => updateField("issueDate", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-due-date">Due Date (BT-9)</label>
                  <input
                    id="dc-due-date"
                    type="date"
                    className="dc-input"
                    value={doc.dueDate}
                    onChange={(e) => updateField("dueDate", e.target.value)}
                  />
                </div>
              </div>

              <div className="dc-field-grid dc-field-grid-2" style={{ marginTop: 10 }}>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-currency">Currency (ISO 4217)</label>
                  <select
                    id="dc-currency"
                    className="dc-select"
                    value={doc.currency}
                    onChange={(e) => updateField("currency", e.target.value)}
                  >
                    <option value="EUR">EUR — Euro</option>
                    <option value="USD">USD — US Dollar</option>
                    <option value="JPY">JPY — Japanese Yen</option>
                    <option value="GBP">GBP — British Pound</option>
                    <option value="CHF">CHF — Swiss Franc</option>
                    <option value="BRL">BRL — Brazilian Real</option>
                  </select>
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-iban">IBAN (for EPC GiroCode SEPA QR)</label>
                  <input
                    id="dc-iban"
                    className="dc-input"
                    value={doc.iban}
                    onChange={(e) => updateField("iban", e.target.value)}
                  />
                </div>
              </div>

              {doc.mode === "eu-einvoice" && (
                <div className="dc-checkbox-row">
                  <label className="dc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={Boolean(doc.smallBusinessExempt)}
                      onChange={(e) => updateField("smallBusinessExempt", e.target.checked)}
                    />
                    <span>§ 19 UStG Small Business (0% VAT)</span>
                  </label>
                  <label className="dc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={Boolean(doc.reverseCharge)}
                      onChange={(e) => updateField("reverseCharge", e.target.checked)}
                    />
                    <span>EU B2B Reverse Charge (Art. 196 · Cat AE)</span>
                  </label>
                </div>
              )}
            </div>

            {/* Seller & Buyer */}
            <div className="dc-form-section">
              <div className="dc-form-section-title">
                <span>Seller &amp; Buyer Parties</span>
              </div>
              <div className="dc-field-grid dc-field-grid-2">
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-seller-name">Seller / Issuer Name</label>
                  <input
                    id="dc-seller-name"
                    className="dc-input"
                    value={doc.sellerName}
                    onChange={(e) => updateField("sellerName", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-seller-vat">Seller VAT / Tax ID</label>
                  <input
                    id="dc-seller-vat"
                    className="dc-input"
                    value={doc.sellerVatId}
                    onChange={(e) => updateField("sellerVatId", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-buyer-name">
                    {doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? "Employee Name" : "Buyer / Client Name"}
                  </label>
                  <input
                    id="dc-buyer-name"
                    className="dc-input"
                    value={doc.buyerName}
                    onChange={(e) => updateField("buyerName", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-buyer-vat">Buyer VAT / Tax ID</label>
                  <input
                    id="dc-buyer-vat"
                    className="dc-input"
                    value={doc.buyerVatId}
                    onChange={(e) => updateField("buyerVatId", e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div className="dc-form-section">
              <div className="dc-form-section-title">
                <span>Line Items ({doc.items.length})</span>
                <button type="button" className="dc-btn dc-btn-outline dc-btn-sm" onClick={addItem}>
                  <Plus size={15} />
                  <span>Add Line</span>
                </button>
              </div>

              {doc.items.map((item, idx) => (
                <div key={item.id} className="dc-line-card">
                  <div className="dc-line-top">
                    <input
                      aria-label={`Line ${idx + 1} Description`}
                      className="dc-input"
                      value={item.description}
                      onChange={(e) => updateItem(idx, { description: e.target.value })}
                    />
                    <button
                      type="button"
                      className="dc-btn dc-btn-ghost dc-btn-sm"
                      aria-label="Remove line item"
                      onClick={() => removeItem(idx)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="dc-line-metrics">
                    <div className="dc-field">
                      <label className="dc-label">Qty</label>
                      <input
                        type="number"
                        step="0.5"
                        className="dc-input"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, { quantity: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="dc-field">
                      <label className="dc-label">Unit Price</label>
                      <input
                        type="number"
                        step="0.01"
                        className="dc-input"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(idx, { unitPrice: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    {doc.mode === "commercial-export" ? (
                      <>
                        <div className="dc-field">
                          <label className="dc-label">HS Code</label>
                          <input
                            className="dc-input"
                            value={item.hsCode || ""}
                            onChange={(e) => updateItem(idx, { hsCode: e.target.value })}
                          />
                        </div>
                        <div className="dc-field">
                          <label className="dc-label">Gross kg / Ctns</label>
                          <input
                            type="number"
                            step="0.5"
                            className="dc-input"
                            value={item.grossWeightKg || 0}
                            onChange={(e) =>
                              updateItem(idx, {
                                grossWeightKg: parseFloat(e.target.value) || 0,
                                netWeightKg: Math.max(0, (parseFloat(e.target.value) || 0) - 1),
                              })
                            }
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="dc-field">
                          <label className="dc-label">Tax %</label>
                          <input
                            type="number"
                            step="0.5"
                            className="dc-input"
                            disabled={Boolean(doc.smallBusinessExempt || doc.reverseCharge)}
                            value={doc.smallBusinessExempt || doc.reverseCharge ? 0 : item.taxRate}
                            onChange={(e) => updateItem(idx, { taxRate: parseFloat(e.target.value) || 0 })}
                          />
                        </div>
                        <div className="dc-field">
                          <label className="dc-label">Line Net</label>
                          <input
                            className="dc-input"
                            readOnly
                            value={((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)).toFixed(2)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Payslip Deductions */}
            {doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" && (
              <div className="dc-form-section">
                <div className="dc-form-section-title">
                  <span>Payroll Deductions</span>
                  <button type="button" className="dc-btn dc-btn-outline dc-btn-sm" onClick={addDeduction}>
                    <Plus size={15} />
                    <span>Add Deduction</span>
                  </button>
                </div>
                {(doc.deductions || []).map((ded, idx) => (
                  <div key={ded.id} className="dc-line-top">
                    <input
                      className="dc-input"
                      value={ded.label}
                      onChange={(e) => updateDeduction(idx, { label: e.target.value })}
                    />
                    <input
                      type="number"
                      className="dc-input"
                      style={{ maxWidth: 130 }}
                      value={ded.amount}
                      onChange={(e) => updateDeduction(idx, { amount: parseFloat(e.target.value) || 0 })}
                    />
                    <button
                      type="button"
                      className="dc-btn dc-btn-ghost dc-btn-sm"
                      aria-label="Remove deduction"
                      onClick={() => removeDeduction(idx)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Notes */}
            <div className="dc-field">
              <label className="dc-label" htmlFor="dc-notes">Payment Terms &amp; Legal Notes</label>
              <textarea
                id="dc-notes"
                className="dc-textarea"
                value={doc.notes}
                onChange={(e) => updateField("notes", e.target.value)}
              />
            </div>
          </div>

          {/* Right Column: Live Compliance Ledger View & Export Actions */}
          <div className="dc-wb-output">
            <div className="dc-ledger-card">
              <div className="dc-ledger-head">
                <div>
                  <div style={{ fontSize: "0.75rem", fontWeight: 800, color: "var(--dc-primary)", textTransform: "uppercase" }}>
                    {doc.mode === "eu-einvoice"
                      ? `EN 16931 · ${doc.euProfile.toUpperCase()}`
                      : doc.mode === "japan-invoice"
                      ? `NTA ${doc.japanRegNumber}`
                      : doc.mode === "commercial-export"
                      ? `EXPORT · ${doc.incoterm}`
                      : doc.payslipMode.toUpperCase()}
                  </div>
                  <div style={{ fontSize: "1.15rem", fontWeight: 800, marginTop: 2 }}>{doc.docTitle}</div>
                  <div style={{ fontSize: "0.82rem", color: "var(--dc-ink-muted)" }}>
                    {doc.sellerName} · {doc.sellerVatId}
                  </div>
                </div>
                <div style={{ textAlign: "right", fontSize: "0.82rem" }}>
                  <div><strong>{doc.invoiceNumber}</strong></div>
                  <div style={{ color: "var(--dc-ink-muted)" }}>Issued: {doc.issueDate}</div>
                  <div style={{ color: "var(--dc-ink-muted)" }}>Due: {doc.dueDate}</div>
                </div>
              </div>

              <div style={{ fontSize: "0.84rem", marginBottom: 10 }}>
                <span style={{ color: "var(--dc-ink-subtle)", fontWeight: 700 }}>TO: </span>
                <strong>{doc.buyerName}</strong>
                {doc.buyerVatId ? ` · VAT ${doc.buyerVatId}` : ""}
              </div>

              {doc.mode === "commercial-export" && (
                <div
                  style={{
                    fontSize: "0.8rem",
                    padding: "8px 10px",
                    borderRadius: 8,
                    background: "var(--dc-teal-soft)",
                    border: "1px solid #99f6e4",
                    marginBottom: 10,
                  }}
                >
                  <strong>{doc.incoterm}</strong> · {doc.portOfLoading} → {doc.portOfDischarge} · Origin:{" "}
                  {doc.countryOfOrigin} · <strong>{totals.totalCartons} ctns</strong> · Net {totals.totalNetWeightKg} kg
                  / Gross {totals.totalGrossWeightKg} kg
                </div>
              )}

              <table className="dc-ledger-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th style={{ textAlign: "right" }}>Net</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.description}
                        {doc.mode === "commercial-export" && item.hsCode ? ` [HS ${item.hsCode}]` : ""}
                      </td>
                      <td>{item.quantity}</td>
                      <td>
                        {doc.mode === "commercial-export"
                          ? `${item.unitPrice}`
                          : `${doc.smallBusinessExempt || doc.reverseCharge ? 0 : item.taxRate}%`}
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>
                        {((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="dc-totals-box">
                <div className="dc-total-row">
                  <span>Subtotal (Net)</span>
                  <strong>{doc.currency} {totals.netTotal.toFixed(2)}</strong>
                </div>
                {totals.taxBreakdown.map((b) => (
                  <div key={b.rate} className="dc-total-row">
                    <span>
                      {doc.mode === "japan-invoice"
                        ? `Consumption Tax ${b.rate}% (Base ${b.basis.toFixed(0)})`
                        : `VAT ${b.rate}% (Basis ${b.basis.toFixed(2)})`}
                    </span>
                    <span>{doc.currency} {b.tax.toFixed(2)}</span>
                  </div>
                ))}
                {doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" && totals.deductionsTotal > 0 && (
                  <div className="dc-total-row">
                    <span>Total Deductions</span>
                    <span>-{doc.currency} {totals.deductionsTotal.toFixed(2)}</span>
                  </div>
                )}
                <div className="dc-total-row dc-total-grand">
                  <span>
                    {doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? "Net Payable" : "Grand Total"}
                  </span>
                  <span>
                    {doc.currency}{" "}
                    {(doc.mode === "receipt-payslip" && doc.payslipMode === "payslip"
                      ? totals.netPay
                      : totals.grossTotal
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Scannable EPC GiroCode SEPA QR */}
              {giroCode && (
                <div className="dc-qr-box">
                  <div
                    className="dc-qr-svg"
                    dangerouslySetInnerHTML={{ __html: giroCode.svg }}
                  />
                  <div style={{ fontSize: "0.82rem" }}>
                    <div style={{ fontWeight: 800, color: "#0f766e", marginBottom: 3 }}>
                      EPC069-12 GiroCode SEPA QR
                    </div>
                    <div style={{ color: "var(--dc-ink-muted)" }}>
                      Scannable by EU banking apps for instant EUR {totals.grossTotal.toFixed(2)} transfer to{" "}
                      <strong>{doc.iban.slice(0, 12)}…</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Export Buttons */}
              <div className="dc-action-bar">
                <button
                  type="button"
                  className="dc-btn dc-btn-primary"
                  disabled={busy}
                  onClick={() => handleCleanExport(false)}
                >
                  <Download size={16} />
                  <span>Clean PDF/A-3 (1 Credit)</span>
                </button>
                <button
                  type="button"
                  className="dc-btn dc-btn-teal"
                  disabled={busy}
                  onClick={() => handleCleanExport(true)}
                >
                  <Archive size={16} />
                  <span>ZIP: PDF + XML (1 Credit)</span>
                </button>
                <button
                  type="button"
                  className="dc-btn dc-btn-outline"
                  disabled={busy}
                  onClick={handleDraftDownload}
                >
                  <Download size={16} />
                  <span>Free Watermarked Draft</span>
                </button>
                <button
                  type="button"
                  className="dc-btn dc-btn-outline"
                  disabled={busy}
                  onClick={handleSaveToLibrary}
                >
                  <CloudUpload size={16} />
                  <span>Save to R2 Library</span>
                </button>
              </div>

              {doc.mode === "eu-einvoice" && (
                <div className="dc-action-bar" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="dc-btn dc-btn-ghost dc-btn-sm"
                    onClick={() => setShowXml((v) => !v)}
                  >
                    <FileCode2 size={15} />
                    <span>{showXml ? "Hide EN 16931 CII XML" : "Inspect EN 16931 CII XML"}</span>
                  </button>
                  <button
                    type="button"
                    className="dc-btn dc-btn-ghost dc-btn-sm"
                    onClick={handleDownloadXmlOnly}
                  >
                    <Download size={15} />
                    <span>Download Raw XML</span>
                  </button>
                </div>
              )}

              {status && (
                <div className={`dc-status-banner dc-status-${status.kind}`}>
                  {status.text}{" "}
                  {status.kind === "warn" && (
                    <Link href="/auth" style={{ textDecoration: "underline", marginLeft: 6 }}>
                      Sign In / 10 Free Credits →
                    </Link>
                  )}
                </div>
              )}

              {showXml && generatedXml && (
                <pre className="dc-xml-box" aria-label="Generated EN 16931 XML">
                  {generatedXml}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
