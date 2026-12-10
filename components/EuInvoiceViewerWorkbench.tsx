"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderUp,
  Layers,
  Lock,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  buildBatchCsv,
  buildBatchExcelXml,
  buildDatevExtfCsv,
  buildFrenchFecTxt,
  buildZipArchive,
  getSampleXmlByFormat,
  parseDroppedInvoiceFile,
  parseEuInvoiceXml,
  parsedInvoiceToDocumentPayload,
  type EuInvoiceFormat,
  type ParsedEuInvoice,
} from "@/lib/eu-viewer-engine";
import { buildCompliancePdf } from "@/lib/pdf-builder";

export interface ViewerUiLabels {
  privacyBadge: string;
  tabSingle: string;
  tabBatch: string;
  dropTitle: string;
  dropSubtitle: string;
  btnSelectFiles: string;
  btnLoadSample: string;
  btnLoadBatchSample: string;
  btnDraftPdf: string;
  btnCleanPdf: string;
  btnBatchExcel: string;
  btnBatchCsv: string;
  btnBatchDatev: string;
  btnBatchFec: string;
  btnBatchZip: string;
  emptyHint: string;
}

const DEFAULT_UI: ViewerUiLabels = {
  privacyBadge: "100% Browser-Local · DSGVO / GDPR Compliant · 0 Bytes Uploaded",
  tabSingle: "Single Invoice Viewer & Audit",
  tabBatch: "Batch Aggregator (10–100 XML → Excel / DATEV / FEC / ZIP)",
  dropTitle: "Drop XML, .P7M, or ZUGFeRD / Factur-X PDF files here",
  dropSubtitle: "Supports XRechnung, ZUGFeRD, Factur-X, Italy FatturaPA (.p7m/.xml), Poland KSeF FA(3) & Belgium Peppol BIS 3.0",
  btnSelectFiles: "Select Invoice Files",
  btnLoadSample: "Load Sample File",
  btnLoadBatchSample: "Try 10-Invoice Batch",
  btnDraftPdf: "Free Draft PDF (Watermarked)",
  btnCleanPdf: "Clean A4 PDF (1 Credit)",
  btnBatchExcel: "Export Excel Ledger (.xls)",
  btnBatchCsv: "Export CSV (.csv)",
  btnBatchDatev: "German DATEV EXTF (.csv)",
  btnBatchFec: "French FEC 18-Col (.txt)",
  btnBatchZip: "All Clean PDFs (.zip)",
  emptyHint: "Drop 1 file for instant human-readable preview, or drag 10–100 supplier invoices to aggregate a ready-to-book accounting ledger.",
};

interface Props {
  defaultFormat: EuInvoiceFormat;
  defaultTab?: "single" | "batch";
  pageSlug: string;
  labels?: Partial<ViewerUiLabels>;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeFileSegment(s: string): string {
  return (s || "invoice")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

export function EuInvoiceViewerWorkbench({
  defaultFormat,
  defaultTab = "single",
  pageSlug,
  labels,
}: Props) {
  const ui = { ...DEFAULT_UI, ...(labels || {}) };
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<"single" | "batch">(defaultTab);
  const [invoices, setInvoices] = useState<ParsedEuInvoice[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRawXml, setShowRawXml] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: "ok" | "err" | "paywall"; text: string } | null>(null);

  const selectedInvoice = useMemo(
    () => invoices.find((x) => x.id === selectedId) || invoices[0] || null,
    [invoices, selectedId]
  );

  const batchSummary = useMemo(() => {
    const net = invoices.reduce((s, i) => s + i.netTotal, 0);
    const tax = invoices.reduce((s, i) => s + i.taxTotal, 0);
    const gross = invoices.reduce((s, i) => s + i.grossTotal, 0);
    const currencies = Array.from(new Set(invoices.map((i) => i.currency)));
    const avgScore = invoices.length
      ? Math.round(invoices.reduce((s, i) => s + i.complianceScore, 0) / invoices.length)
      : 0;
    return { net, tax, gross, currency: currencies.length === 1 ? currencies[0] : "MIXED", avgScore };
  }, [invoices]);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList);
    if (arr.length === 0) return;
    setStatusMsg(null);
    setBusyMsg(`Parsing ${arr.length} file${arr.length > 1 ? "s" : ""} locally in your browser...`);
    const parsed: ParsedEuInvoice[] = [];
    const errors: string[] = [];

    for (const file of arr.slice(0, 120)) {
      try {
        const inv = await parseDroppedInvoiceFile(file);
        parsed.push(inv);
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : "Parse error"}`);
      }
    }

    setBusyMsg(null);
    if (parsed.length > 0) {
      setInvoices((prev) => {
        const next = [...parsed, ...prev];
        return next;
      });
      setSelectedId(parsed[0].id);
      if (parsed.length > 1) setActiveTab("batch");
      setStatusMsg({
        kind: errors.length ? "err" : "ok",
        text:
          errors.length > 0
            ? `Parsed ${parsed.length} invoice(s) locally. ${errors.length} skipped: ${errors[0]}`
            : `Parsed ${parsed.length} invoice${parsed.length > 1 ? "s" : ""} 100% locally — 0 bytes uploaded.`,
      });
    } else if (errors.length > 0) {
      setStatusMsg({ kind: "err", text: errors[0] });
    }
  }, []);

  const loadSingleSample = useCallback(() => {
    const sample = getSampleXmlByFormat(defaultFormat, "09");
    const parsed = parseEuInvoiceXml(sample.xml, sample.fileName, {
      p7mUnwrapped: defaultFormat === "fatturapa-p7m",
      hintFormat: defaultFormat,
    });
    setInvoices([parsed]);
    setSelectedId(parsed.id);
    setActiveTab("single");
    setStatusMsg({ kind: "ok", text: `Loaded built-in ${parsed.formatLabel} sample locally.` });
  }, [defaultFormat]);

  const loadBatchSample = useCallback(() => {
    const formats: EuInvoiceFormat[] = [
      defaultFormat,
      defaultFormat,
      "xrechnung-cii",
      "factur-x",
      "fatturapa-p7m",
      "ksef-fa3",
      "peppol-ubl",
      defaultFormat,
      "xrechnung-ubl",
      defaultFormat,
    ];
    const batch = formats.map((fmt, idx) => {
      const s = getSampleXmlByFormat(fmt, String(idx + 1).padStart(2, "0"));
      return parseEuInvoiceXml(s.xml, s.fileName, {
        p7mUnwrapped: fmt === "fatturapa-p7m",
        hintFormat: fmt,
      });
    });
    setInvoices(batch);
    setSelectedId(batch[0].id);
    setActiveTab("batch");
    setStatusMsg({
      kind: "ok",
      text: "Loaded 10 realistic European e-invoices locally. Preview the ledger or export Excel / DATEV / FEC / PDF ZIP.",
    });
  }, [defaultFormat]);

  const consumeCredits = async (amount: number, reason: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/credits/deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ amount, reason, refId: pageSlug }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        balance?: number;
        user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean };
        error?: string;
      };
      if (res.status === 402 || !res.ok || !data.ok) {
        setStatusMsg({
          kind: "paywall",
          text: data.error || `This export needs ${amount} credit(s). Grab a one-time credit pack (never expires) to unlock instant batch & clean PDF exports.`,
        });
        return false;
      }
      window.dispatchEvent(
        new CustomEvent("dc-auth-updated", {
          detail: { credits: data.balance, user: data.user },
        })
      );
      return true;
    } catch {
      setStatusMsg({ kind: "err", text: "Unable to verify credits right now. Please try again." });
      return false;
    }
  };

  const handleSinglePdf = async (clean: boolean) => {
    if (!selectedInvoice) return;
    setStatusMsg(null);
    if (clean) {
      setBusyMsg("Verifying 1 export credit...");
      const ok = await consumeCredits(1, `viewer_clean_pdf_${pageSlug}`);
      if (!ok) {
        setBusyMsg(null);
        return;
      }
    }
    setBusyMsg("Rendering A4 PDF locally in your browser...");
    try {
      const payload = parsedInvoiceToDocumentPayload(selectedInvoice);
      const { pdfBytes } = await buildCompliancePdf(payload, { watermarked: !clean });
      const blob = new Blob([pdfBytes.slice().buffer], { type: "application/pdf" });
      const fname = `${selectedInvoice.issueDate}_${safeFileSegment(selectedInvoice.sellerName)}_${safeFileSegment(selectedInvoice.invoiceNumber)}${clean ? "" : "_draft"}.pdf`;
      triggerDownload(blob, fname);
      setStatusMsg({
        kind: "ok",
        text: clean ? `Downloaded clean A4 PDF: ${fname}` : `Downloaded free watermarked draft PDF: ${fname}`,
      });
    } catch {
      setStatusMsg({ kind: "err", text: "Local PDF generation failed." });
    } finally {
      setBusyMsg(null);
    }
  };

  const batchCreditCost = invoices.length > 25 ? 4 : 2;

  const handleBatchExport = async (kind: "excel" | "csv" | "datev" | "fec" | "zip") => {
    if (invoices.length === 0) return;
    setStatusMsg(null);
    setBusyMsg(`Checking ${batchCreditCost} batch credits...`);
    const ok = await consumeCredits(batchCreditCost, `viewer_batch_${kind}_${pageSlug}`);
    if (!ok) {
      setBusyMsg(null);
      return;
    }

    try {
      const stamp = new Date().toISOString().slice(0, 10);
      if (kind === "excel") {
        const xml = buildBatchExcelXml(invoices);
        triggerDownload(new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" }), `doccraftly-ledger-${stamp}.xls`);
      } else if (kind === "csv") {
        const csv = buildBatchCsv(invoices);
        triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), `doccraftly-ledger-${stamp}.csv`);
      } else if (kind === "datev") {
        const csv = buildDatevExtfCsv(invoices);
        triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), `EXTF_Buchungsstapel_${stamp}.csv`);
      } else if (kind === "fec") {
        const txt = buildFrenchFecTxt(invoices);
        triggerDownload(new Blob([txt], { type: "text/plain;charset=utf-8" }), `FEC_DocCraftly_${stamp}.txt`);
      } else if (kind === "zip") {
        setBusyMsg(`Building ${invoices.length} clean renamed A4 PDFs locally...`);
        const files: Array<{ name: string; bytes: Uint8Array }> = [];
        for (let i = 0; i < invoices.length; i++) {
          const inv = invoices[i];
          const payload = parsedInvoiceToDocumentPayload(inv);
          const { pdfBytes } = await buildCompliancePdf(payload, { watermarked: false });
          const name = `${String(i + 1).padStart(2, "0")}_${inv.issueDate}_${safeFileSegment(inv.sellerName)}_${safeFileSegment(inv.invoiceNumber)}.pdf`;
          files.push({ name, bytes: pdfBytes });
        }
        const zipBytes = buildZipArchive(files);
        triggerDownload(new Blob([zipBytes.slice().buffer], { type: "application/zip" }), `doccraftly-invoices-${stamp}.zip`);
      }
      setStatusMsg({
        kind: "ok",
        text: `Exported ${invoices.length} invoice(s) locally (${kind.toUpperCase()}). Zero invoice data was uploaded.`,
      });
    } catch {
      setStatusMsg({ kind: "err", text: "Batch export encountered an error in the browser." });
    } finally {
      setBusyMsg(null);
    }
  };

  return (
    <div className="dc-card" style={{ padding: "20px", borderRadius: 18, border: "1px solid #cbd5e1", background: "#ffffff" }}>
      {/* Top Privacy Assurance Strip */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "10px 14px",
          borderRadius: 12,
          background: "#ecfdf5",
          border: "1px solid #a7f3d0",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#065f46", fontSize: 13.5, fontWeight: 700 }}>
          <Lock size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{ui.privacyBadge}</span>
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#047857" }}>
          <span>No Login Required for Preview</span>
        </span>
      </div>

      {/* Mode Switch Tabs */}
      <div
        role="tablist"
        aria-label="Viewer mode"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 8,
          padding: 4,
          background: "#f1f5f9",
          borderRadius: 12,
          marginBottom: 16,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "single"}
          onClick={() => setActiveTab("single")}
          style={{
            minHeight: 44,
            borderRadius: 9,
            border: "none",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13.5,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "8px 12px",
            background: activeTab === "single" ? "#ffffff" : "transparent",
            color: activeTab === "single" ? "#0f172a" : "#475569",
            boxShadow: activeTab === "single" ? "0 1px 4px rgba(15,23,42,0.08)" : "none",
          }}
        >
          <FileText size={16} aria-hidden="true" />
          <span>{ui.tabSingle}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "batch"}
          onClick={() => setActiveTab("batch")}
          style={{
            minHeight: 44,
            borderRadius: 9,
            border: "none",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13.5,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "8px 12px",
            background: activeTab === "batch" ? "#1d4ed8" : "transparent",
            color: activeTab === "batch" ? "#ffffff" : "#475569",
            boxShadow: activeTab === "batch" ? "0 2px 8px rgba(29,78,216,0.22)" : "none",
          }}
        >
          <Layers size={16} aria-hidden="true" />
          <span>{ui.tabBatch}</span>
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        style={{
          border: `2px dashed ${dragActive ? "#1d4ed8" : "#94a3b8"}`,
          background: dragActive ? "#eff6ff" : "#f8fafc",
          borderRadius: 14,
          padding: "24px 18px",
          textAlign: "center",
          transition: "all 0.15s ease",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xml,.p7m,.pdf,application/xml,text/xml,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "#dbeafe",
            color: "#1d4ed8",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 10,
          }}
        >
          <FolderUp size={24} aria-hidden="true" />
        </div>
        <div style={{ fontSize: 16.5, fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>
          <span>{ui.dropTitle}</span>
        </div>
        <p style={{ margin: "0 auto 16px", maxWidth: 640, fontSize: 13.5, color: "#475569", lineHeight: 1.5 }}>
          {ui.dropSubtitle}
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              minHeight: 44,
              padding: "0 18px",
              borderRadius: 10,
              border: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <FolderUp size={16} aria-hidden="true" />
            <span>{ui.btnSelectFiles}</span>
          </button>
          <button
            type="button"
            onClick={loadSingleSample}
            style={{
              minHeight: 44,
              padding: "0 16px",
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{ui.btnLoadSample}</span>
          </button>
          <button
            type="button"
            onClick={loadBatchSample}
            style={{
              minHeight: 44,
              padding: "0 16px",
              borderRadius: 10,
              border: "1px solid #93c5fd",
              background: "#eff6ff",
              color: "#1e40af",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Layers size={15} aria-hidden="true" />
            <span>{ui.btnLoadBatchSample}</span>
          </button>
        </div>
      </div>

      {/* Busy / Status Feedback */}
      {busyMsg && (
        <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", color: "#1e40af", fontSize: 13.5, fontWeight: 600 }}>
          <span>{busyMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div
          style={{
            marginTop: 12,
            padding: "12px 14px",
            borderRadius: 10,
            background: statusMsg.kind === "ok" ? "#ecfdf5" : statusMsg.kind === "paywall" ? "#fffbeb" : "#fef2f2",
            border: `1px solid ${statusMsg.kind === "ok" ? "#a7f3d0" : statusMsg.kind === "paywall" ? "#fde68a" : "#fecaca"}`,
            color: statusMsg.kind === "ok" ? "#065f46" : statusMsg.kind === "paywall" ? "#92400e" : "#991b1b",
            fontSize: 13.5,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <span>{statusMsg.text}</span>
          {statusMsg.kind === "paywall" && (
            <Link
              href="/pricing"
              style={{
                minHeight: 38,
                padding: "0 14px",
                borderRadius: 8,
                background: "#1d4ed8",
                color: "#fff",
                textDecoration: "none",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              <span>Get One-Time Credit Pack ($9)</span>
            </Link>
          )}
        </div>
      )}

      {/* Empty Hint */}
      {invoices.length === 0 && (
        <p style={{ margin: "14px 0 0", textAlign: "center", fontSize: 13, color: "#64748b" }}>
          {ui.emptyHint}
        </p>
      )}

      {/* SINGLE INVOICE VIEWER PANEL */}
      {invoices.length > 0 && activeTab === "single" && selectedInvoice && (
        <div style={{ marginTop: 20, display: "grid", gap: 18 }}>
          {/* File switcher pills when multiple files loaded */}
          {invoices.length > 1 && (
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {invoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => setSelectedId(inv.id)}
                  style={{
                    minHeight: 38,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: inv.id === selectedInvoice.id ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                    background: inv.id === selectedInvoice.id ? "#eff6ff" : "#fff",
                    color: "#0f172a",
                    fontSize: 12.5,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  <span>{inv.invoiceNumber} · {inv.sellerName.slice(0, 18)}</span>
                </button>
              ))}
            </div>
          )}

          {/* Action Bar */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                onClick={() => void handleSinglePdf(true)}
                style={{
                  minHeight: 44,
                  padding: "0 16px",
                  borderRadius: 10,
                  border: "none",
                  background: "#0f766e",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{ui.btnCleanPdf}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSinglePdf(false)}
                style={{
                  minHeight: 44,
                  padding: "0 14px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <FileText size={15} aria-hidden="true" />
                <span>{ui.btnDraftPdf}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRawXml((v) => !v)}
                style={{
                  minHeight: 44,
                  padding: "0 14px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#334155",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Code2 size={15} aria-hidden="true" />
                <span>{showRawXml ? "Hide Raw XML" : "Inspect Raw XML"}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setInvoices([]);
                setSelectedId(null);
                setStatusMsg(null);
              }}
              style={{
                minHeight: 40,
                padding: "0 12px",
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                background: "#fff",
                color: "#64748b",
                fontWeight: 600,
                fontSize: 12.5,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          {/* Human-Readable A4 Invoice Card */}
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden", background: "#ffffff" }}>
            <div style={{ background: "#0f172a", color: "#f8fafc", padding: "14px 18px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.06em", color: "#38bdf8", fontWeight: 700 }}>
                  {selectedInvoice.formatLabel}
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, marginTop: 2 }}>
                  Invoice #{selectedInvoice.invoiceNumber}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12, color: "#cbd5e1" }}>
                  Issue: <strong>{selectedInvoice.issueDate}</strong> · Due: <strong>{selectedInvoice.dueDate}</strong>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#34d399", marginTop: 2 }} translate="no" className="notranslate">
                  {selectedInvoice.grossTotal.toFixed(2)} {selectedInvoice.currency}
                </div>
              </div>
            </div>

            <div style={{ padding: 18, display: "grid", gap: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                <div style={{ padding: 14, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#64748b" }}>Seller / Supplier</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{selectedInvoice.sellerName}</div>
                  {selectedInvoice.sellerAddress && <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>{selectedInvoice.sellerAddress}</div>}
                  {selectedInvoice.sellerVatId && (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#1d4ed8", marginTop: 6 }} translate="no" className="notranslate">
                      VAT / Tax ID: {selectedInvoice.sellerVatId}
                    </div>
                  )}
                </div>
                <div style={{ padding: 14, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#64748b" }}>Buyer / Recipient</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{selectedInvoice.buyerName}</div>
                  {selectedInvoice.buyerAddress && <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>{selectedInvoice.buyerAddress}</div>}
                  {selectedInvoice.buyerVatId && (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f766e", marginTop: 6 }} translate="no" className="notranslate">
                      Buyer VAT: {selectedInvoice.buyerVatId}
                    </div>
                  )}
                </div>
              </div>

              {/* Line Items Table */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", color: "#334155", textAlign: "left" }}>
                      <th style={{ padding: "10px 12px" }}>Description</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>Qty</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>Unit Price</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>VAT %</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>Line Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items.map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "10px 12px", color: "#0f172a", fontWeight: 600 }}>{it.description}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }} translate="no" className="notranslate">{it.quantity}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }} translate="no" className="notranslate">{it.unitPrice.toFixed(2)}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }} translate="no" className="notranslate">{it.taxRate}%</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700 }} translate="no" className="notranslate">
                          {it.lineTotal.toFixed(2)} {selectedInvoice.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals + Payment IBAN */}
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 14, paddingTop: 6 }}>
                <div style={{ fontSize: 13, color: "#334155" }}>
                  <div><strong>SEPA IBAN:</strong> <span translate="no" className="notranslate">{selectedInvoice.iban || "Not specified"}</span></div>
                  {selectedInvoice.bic && <div><strong>BIC:</strong> <span translate="no" className="notranslate">{selectedInvoice.bic}</span></div>}
                  {selectedInvoice.paymentReference && <div><strong>Reference:</strong> {selectedInvoice.paymentReference}</div>}
                </div>
                <div style={{ minWidth: 230, display: "grid", gap: 6, fontSize: 14 }} translate="no" className="notranslate">
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
                    <span>Net Subtotal</span><strong>{selectedInvoice.netTotal.toFixed(2)} {selectedInvoice.currency}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
                    <span>VAT / Tax Total</span><strong>{selectedInvoice.taxTotal.toFixed(2)} {selectedInvoice.currency}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "2px solid #0f172a", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    <span>Total Payable</span><span>{selectedInvoice.grossTotal.toFixed(2)} {selectedInvoice.currency}</span>
                  </div>
                </div>
              </div>

              {/* Compliance Checks */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {selectedInvoice.checks.map((chk) => (
                  <div
                    key={chk.code}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: `1px solid ${chk.severity === "pass" ? "#bbf7d0" : chk.severity === "warn" ? "#fde68a" : "#fecaca"}`,
                      background: chk.severity === "pass" ? "#f0fdf4" : chk.severity === "warn" ? "#fffbeb" : "#fef2f2",
                      display: "flex",
                      gap: 8,
                      alignItems: "flex-start",
                    }}
                  >
                    {chk.severity === "pass" ? (
                      <CheckCircle2 size={16} color="#15803d" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={16} color={chk.severity === "warn" ? "#b45309" : "#b91c1c"} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    )}
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f172a" }}>{chk.label}</div>
                      <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

              {showRawXml && (
                <pre
                  style={{
                    margin: 0,
                    padding: 14,
                    borderRadius: 10,
                    background: "#0f172a",
                    color: "#e2e8f0",
                    fontSize: 12,
                    overflowX: "auto",
                    maxHeight: 320,
                  }}
                >
                  {selectedInvoice.rawXml}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BATCH ACCOUNTING AGGREGATOR PANEL */}
      {invoices.length > 0 && activeTab === "batch" && (
        <div style={{ marginTop: 20, display: "grid", gap: 16 }}>
          {/* Summary KPI Strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
            <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Invoices Parsed</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }} translate="no" className="notranslate">{invoices.length}</div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Aggregated Net</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }} translate="no" className="notranslate">
                {batchSummary.net.toFixed(2)} {batchSummary.currency}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Aggregated VAT</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f766e", marginTop: 4 }} translate="no" className="notranslate">
                {batchSummary.tax.toFixed(2)} {batchSummary.currency}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
              <div style={{ fontSize: 11.5, color: "#1e40af", fontWeight: 700, textTransform: "uppercase" }}>Aggregated Gross</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }} translate="no" className="notranslate">
                {batchSummary.gross.toFixed(2)} {batchSummary.currency}
              </div>
            </div>
          </div>

          {/* Batch Export Action Buttons */}
          <div style={{ padding: 16, borderRadius: 14, background: "#0f172a", color: "#f8fafc", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <strong style={{ fontSize: 14.5 }}>
                One-Click Batch Accounting &amp; PDF ZIP Export ({batchCreditCost} Credits · Never Expires)
              </strong>
              <span style={{ fontSize: 12.5, color: "#94a3b8" }}>Avg Compliance: {batchSummary.avgScore}%</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                onClick={() => void handleBatchExport("excel")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "none", background: "#10b981", color: "#ffffff", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <FileSpreadsheet size={16} aria-hidden="true" />
                <span>{ui.btnBatchExcel}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("datev")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "none", background: "#2563eb", color: "#ffffff", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{ui.btnBatchDatev}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("fec")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "none", background: "#0284c7", color: "#ffffff", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{ui.btnBatchFec}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("csv")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #475569", background: "#1e293b", color: "#f8fafc", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <FileSpreadsheet size={16} aria-hidden="true" />
                <span>{ui.btnBatchCsv}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("zip")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "none", background: "#f59e0b", color: "#0f172a", fontWeight: 800, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <FileArchive size={16} aria-hidden="true" />
                <span>{ui.btnBatchZip}</span>
              </button>
            </div>
          </div>

          {/* Aggregated Ledger Preview Table */}
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 12 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "#334155", textAlign: "left" }}>
                  <th style={{ padding: "10px 12px" }}>Date</th>
                  <th style={{ padding: "10px 12px" }}>Invoice #</th>
                  <th style={{ padding: "10px 12px" }}>Vendor</th>
                  <th style={{ padding: "10px 12px" }}>VAT / Tax ID</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Net</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>VAT</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Gross</th>
                  <th style={{ padding: "10px 12px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "9px 12px", whiteSpace: "nowrap" }}>{inv.issueDate}</td>
                    <td style={{ padding: "9px 12px", fontWeight: 700, color: "#0f172a" }}>{inv.invoiceNumber}</td>
                    <td style={{ padding: "9px 12px" }}>{inv.sellerName}</td>
                    <td style={{ padding: "9px 12px", fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{inv.sellerVatId || "—"}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right" }} translate="no" className="notranslate">{inv.netTotal.toFixed(2)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right" }} translate="no" className="notranslate">{inv.taxTotal.toFixed(2)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", fontWeight: 700 }} translate="no" className="notranslate">
                      {inv.grossTotal.toFixed(2)} {inv.currency}
                    </td>
                    <td style={{ padding: "9px 12px" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(inv.id);
                          setActiveTab("single");
                        }}
                        style={{
                          minHeight: 34,
                          padding: "0 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#fff",
                          color: "#1d4ed8",
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
