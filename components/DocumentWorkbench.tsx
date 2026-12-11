"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { PaywallModal } from "@/components/PaywallModal";
import { loadDraftState, saveDraftState, trackFunnelEvent } from "@/lib/tracking";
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
  Sparkles,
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

const MODE_TABS: { id: DocumentPayload["mode"]; label: string; icon: "eu" | "reg" | "val" | "jp" | "exp" | "rec" }[] = [
  { id: "eu-einvoice", label: "EU EN 16931 E-Invoice", icon: "eu" },
  { id: "regional-tax", label: "Global & Regional Tax", icon: "reg" },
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
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallLabel, setPaywallLabel] = useState("Clean Unwatermarked PDF/A-3 + Embedded EN 16931 XML");
  const draftKey = `dc_wb_${templateSlug || initialPayload.mode}`;
  const draftHydratedRef = useRef(false);

  useEffect(() => {
    const saved = loadDraftState<DocumentPayload>(draftKey);
    if (saved && saved.mode === initialPayload.mode && Array.isArray(saved.items) && saved.items.length > 0) {
      setDoc((prev) => ({ ...prev, ...saved }));
    }
    draftHydratedRef.current = true;
  }, [draftKey, initialPayload.mode]);

  useEffect(() => {
    if (!draftHydratedRef.current) return;
    saveDraftState(draftKey, doc);
  }, [draftKey, doc]);
  const [workbenchTab, setWorkbenchTab] = useState<"ai" | "classic">("ai");
  const [aiRawText, setAiRawText] = useState("");
  const [aiBusy, setAiBusy] = useState<"extract" | "audit" | null>(null);
  const [auditReport, setAuditReport] = useState<{
    score: number;
    status: "pass" | "warn" | "fail";
    checks: Array<{ severity: "pass" | "warn" | "error"; title: string; detail: string; autoFixKey?: string }>;
  } | null>(null);

  const AI_QUOTE_SAMPLES = [
    {
      label: "German ZUGFeRD B2B Quote",
      text: "Rechnung RE-2026-410 an Alpine Retail AG, Maximilianstr. 22, 80539 München. Von: Nordic Craft GmbH, USt-IdNr DE298441203, IBAN DE89370400440532013000.\n- UX Audit & E-Invoice Integration 1x 1800 EUR\n- Monthly Compliance Support 2x 350 EUR\n19% MwSt, zahlbar innerhalb 14 Tagen.",
    },
    {
      label: "Japan Qualified Invoice インボイス",
      text: "適格請求書 登録番号 T1234567890123 株式会社ドッククラフトリー\n宛先: 山田商事株式会社 御中\n- Webシステム保守 1x 120000 JPY\n- クラウド設計支援 1x 80000 JPY\n消費税10%",
    },
    {
      label: "US Export Commercial Invoice",
      text: "Commercial Invoice INV-2026-908 FOB Hamburg. Seller: Northline Hardware LLC. Buyer: Pacific Import Co.\n- CNC Aluminum Brackets 200x 14.50 USD\n- Stainless Fastener Kits 50x 22.00 USD\nExport 0% tax.",
    },
  ];

  const handleAiExtract = async (overrideText?: string) => {
    const raw = (overrideText ?? aiRawText).trim();
    if (!raw) {
      setStatus({ kind: "warn", text: "Paste an email, WhatsApp quote, or old invoice text first." });
      return;
    }
    setAiBusy("extract");
    setStatus(null);
    try {
      const res = await fetch("/api/ai/extract-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: raw, modeHint: doc.mode }),
      });
      const data = (await res.json()) as Partial<DocumentPayload> & {
        items?: Array<{ description: string; quantity: number; unitPrice: number; taxRate: number }>;
        source?: string;
        error?: string;
      };
      if (!res.ok || data.error) {
        setStatus({ kind: "err", text: data.error || "Extraction failed." });
        return;
      }
      setDoc((prev) => ({
        ...prev,
        mode: data.mode || prev.mode,
        currency: data.currency || prev.currency,
        invoiceNumber: data.invoiceNumber || prev.invoiceNumber,
        issueDate: data.issueDate || prev.issueDate,
        dueDate: data.dueDate || prev.dueDate,
        sellerName: data.sellerName || prev.sellerName,
        sellerAddress: data.sellerAddress || prev.sellerAddress,
        sellerVatId: data.sellerVatId ?? prev.sellerVatId,
        buyerName: data.buyerName || prev.buyerName,
        buyerAddress: data.buyerAddress || prev.buyerAddress,
        buyerVatId: data.buyerVatId ?? prev.buyerVatId,
        iban: data.iban ?? prev.iban,
        bic: data.bic ?? prev.bic,
        japanRegNumber: data.japanRegNumber ?? prev.japanRegNumber,
        paymentNote: data.paymentNote ?? prev.paymentNote,
        items: Array.isArray(data.items) && data.items.length > 0
          ? data.items.map((it, idx) => ({
              id: `ai-${Date.now()}-${idx}`,
              description: it.description,
              quantity: it.quantity,
              unitCode: "C62",
              unitPrice: it.unitPrice,
              taxRate: it.taxRate,
            }))
          : prev.items,
      }));
      setStatus({
        kind: "ok",
        text: `Extracted fields into your live document (${data.source === "ai" ? "Live AI" : "Smart Parser"}). Run Compliance Audit or switch to Classic Manual Mode to fine-tune.`,
      });
    } catch {
      setStatus({ kind: "err", text: "Network error during AI extraction." });
    } finally {
      setAiBusy(null);
    }
  };

  const handleAiAudit = async () => {
    setAiBusy("audit");
    setStatus(null);
    try {
      const res = await fetch("/api/ai/audit-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(doc),
      });
      const data = (await res.json()) as {
        score: number;
        status: "pass" | "warn" | "fail";
        checks: Array<{ severity: "pass" | "warn" | "error"; title: string; detail: string; autoFixKey?: string }>;
      };
      if (res.ok && Array.isArray(data.checks)) {
        setAuditReport(data);
        setStatus({ kind: data.status === "fail" ? "warn" : "ok", text: `Compliance Audit Score: ${data.score}/100.` });
      }
    } catch {
      setStatus({ kind: "err", text: "Unable to run compliance audit." });
    } finally {
      setAiBusy(null);
    }
  };

  const handleApplyAuditFix = (key: string) => {
    if (key === "zero_vat_kleinunternehmer") {
      setDoc((prev) => ({
        ...prev,
        items: prev.items.map((it) => ({ ...it, taxRate: 0 })),
        paymentNote: "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.",
      }));
      setStatus({ kind: "ok", text: "Applied 1-click fix: zeroed VAT on all line items and added § 19 UStG note." });
    } else if (key === "fix_japan_reg") {
      setDoc((prev) => ({ ...prev, japanRegNumber: "T1234567890123" }));
      setStatus({ kind: "ok", text: "Applied valid T + 13-digit placeholder format. Replace with your NTA registration ID." });
    } else if (key === "add_due_date") {
      const due = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);
      setDoc((prev) => ({ ...prev, dueDate: due }));
      setStatus({ kind: "ok", text: `Set Net-14 payment due date (${due}).` });
    }
  };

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
    if ((doc.currency || "EUR").toUpperCase() !== "EUR") return null;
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
  }, [doc.mode, doc.currency, doc.sellerName, doc.iban, doc.bic, doc.paymentNote, doc.invoiceNumber, totals.grossTotal]);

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
      trackFunnelEvent("preview_generated", { mode: doc.mode, template: templateSlug || "home" });
      setStatus({
        kind: "ok",
        text: "Free watermarked draft PDF downloaded. Unlock a permanent one-time pack from $19 to export clean unwatermarked PDF/A-3 + XML + ZIP.",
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
      const doDeduct = () =>
        fetch("/api/credits/deduct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            amount: 1,
            reason: asZip ? "clean_zip_export" : "clean_pdf_export",
            refId: doc.invoiceNumber,
          }),
        });
      let deductRes = await doDeduct();
      if (deductRes.status === 401) {
        const guestRes = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
        if (guestRes.ok) {
          const gData = (await guestRes.json().catch(() => ({}))) as { user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean } };
          if (gData.user) window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: gData.user } }));
          deductRes = await doDeduct();
        }
      }

      const deductJson = (await deductRes.json().catch(() => ({}))) as {
        ok?: boolean;
        balance?: number;
        user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean };
        error?: string;
      };

      if (!deductRes.ok) {
        saveDraftState(draftKey, doc);
        setPaywallLabel(
          asZip
            ? `Clean ZIP Bundle (${safeSlugName}.pdf + EN 16931 XML)`
            : `Clean Unwatermarked PDF/A-3 (${safeSlugName}.pdf)`
        );
        setPaywallOpen(true);
        setStatus({
          kind: "warn",
          text:
            deductJson.error ||
            "Unlock clean unwatermarked PDF/A-3 + XML exports with a permanent one-time pack starting at $19 (your draft is saved).",
        });
        return;
      }

      if (deductJson.user) {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: deductJson.user } }));
      } else if (typeof deductJson.balance === "number") {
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
      const payloadBody = JSON.stringify({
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
      });
      const sendArchive = () =>
        fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: payloadBody,
        });
      let res = await sendArchive();
      if (res.status === 401) {
        const guestRes = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
        if (guestRes.ok) {
          const gData = (await guestRes.json().catch(() => ({}))) as { user?: unknown };
          if (gData.user) window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: gData.user } }));
          res = await sendArchive();
        }
      }
      const json = (await res.json().catch(() => ({}))) as {
        id?: string;
        balance?: number;
        user?: unknown;
        error?: string;
      };
      if (res.status === 402) {
        saveDraftState(draftKey, doc);
        setPaywallLabel("Archive Clean PDF/A-3 + XML to Cloud Library");
        setPaywallOpen(true);
        setStatus({
          kind: "warn",
          text:
            json.error ||
            "Unlock Cloud Library clean PDF/A-3 + XML archiving with a permanent one-time pack starting at $19 (your draft is saved).",
        });
        return;
      }
      if (!res.ok) {
        setStatus({ kind: "warn", text: json.error || "Sign in to save documents to your cloud library." });
        return;
      }
      if (json.user) {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: json.user } }));
      } else if (typeof json.balance === "number") {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { credits: json.balance } }));
      }
      setStatus({
        kind: "ok",
        text: `Clean PDF/A-3 archived to your private library (${json.id}) · 1 credit used${typeof json.balance === "number" ? ` · Remaining: ${json.balance}` : ""}.`,
      });
    } catch {
      setStatus({ kind: "err", text: "Could not archive document." });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadXmlOnly = async () => {
    if (!generatedXml) return;
    setBusy(true);
    setStatus(null);
    try {
      const doDeduct = () =>
        fetch("/api/credits/deduct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ amount: 1, reason: "clean_xml_export", refId: doc.invoiceNumber }),
        });
      let res = await doDeduct();
      if (res.status === 401) {
        const guestRes = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
        if (guestRes.ok) {
          const gData = (await guestRes.json().catch(() => ({}))) as { user?: unknown };
          if (gData.user) window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: gData.user } }));
          res = await doDeduct();
        }
      }
      const deductJson = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        balance?: number;
        user?: unknown;
        error?: string;
      };
      if (!res.ok) {
        saveDraftState(draftKey, doc);
        setPaywallLabel(`Clean EN 16931 UN/CEFACT CII XML (${safeSlugName}-en16931.xml)`);
        setPaywallOpen(true);
        setStatus({
          kind: "warn",
          text: deductJson.error || "Unlock clean raw EN 16931 XML downloads with a one-time credit pack starting at $19.",
        });
        return;
      }
      if (deductJson.user) {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: deductJson.user } }));
      } else if (typeof deductJson.balance === "number") {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { credits: deductJson.balance } }));
      }
      triggerDownload(new TextEncoder().encode(generatedXml), `${safeSlugName}-en16931.xml`, "application/xml");
      setStatus({
        kind: "ok",
        text: `Clean EN 16931 UN/CEFACT CII XML downloaded (1 credit used · Remaining balance: ${deductJson.balance ?? 0}).`,
      });
    } catch {
      setStatus({ kind: "err", text: "Unable to export XML right now. Please try again." });
    } finally {
      setBusy(false);
    }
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
      {/* Dual-Mode Tab Bar: AI Smart Mode vs Classic Manual Mode */}
      <div
        role="tablist"
        aria-label="Workbench Experience Mode"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 6,
          padding: 6,
          background: "#f1f5f9",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={workbenchTab === "ai"}
          onClick={() => setWorkbenchTab("ai")}
          style={{
            minHeight: 42,
            borderRadius: 9,
            border: workbenchTab === "ai" ? "1px solid rgba(10,17,32,0.09)" : "1px solid transparent",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: 13.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            background: workbenchTab === "ai" ? "#ffffff" : "transparent",
            color: workbenchTab === "ai" ? "#0a1120" : "#475569",
            boxShadow: workbenchTab === "ai" ? "0 1px 3px rgba(10,17,32,0.08)" : "none",
            transition: "all 0.15s ease",
          }}
        >
          <Sparkles size={15} aria-hidden="true" style={{ flexShrink: 0, color: workbenchTab === "ai" ? "#1d4ed8" : "currentColor" }} />
          <span style={{ whiteSpace: "nowrap" }}>AI Smart Mode</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={workbenchTab === "classic"}
          onClick={() => setWorkbenchTab("classic")}
          style={{
            minHeight: 42,
            borderRadius: 9,
            border: workbenchTab === "classic" ? "1px solid rgba(10,17,32,0.09)" : "1px solid transparent",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: 13.5,
            whiteSpace: "nowrap",
            background: workbenchTab === "classic" ? "#ffffff" : "transparent",
            color: workbenchTab === "classic" ? "#0a1120" : "#475569",
            boxShadow: workbenchTab === "classic" ? "0 1px 3px rgba(10,17,32,0.08)" : "none",
            transition: "all 0.15s ease",
          }}
        >
          Classic Editor
        </button>
      </div>

      {workbenchTab === "ai" && (
        <div
          style={{
            background: "#fff",
            borderBottom: "1px solid #e2e8f0",
            padding: "18px 20px",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 18 }}>
            <div>
              <label htmlFor="dc-ai-paste" className="dc-label" style={{ display: "block", marginBottom: 6 }}>
                Paste quote, email, or invoice text
              </label>
              <textarea
                id="dc-ai-paste"
                rows={4}
                value={aiRawText}
                onChange={(e) => setAiRawText(e.target.value)}
                placeholder="Paste any quote or email to auto-fill seller, buyer, VAT ID, IBAN, and line items..."
                style={{
                  width: "100%",
                  fontSize: 15,
                  padding: "11px 13px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                {AI_QUOTE_SAMPLES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setAiRawText(s.text);
                      void handleAiExtract(s.text);
                    }}
                    style={{
                      padding: "6px 11px",
                      borderRadius: 999,
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      color: "#334155",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => void handleAiExtract()}
                  disabled={aiBusy !== null}
                  className="dc-btn dc-btn-cobalt"
                  style={{ width: "100%" }}
                >
                  <Sparkles size={15} />
                  <span>{aiBusy === "extract" ? "Extracting..." : "Extract & Fill Invoice"}</span>
                </button>
              </div>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 14, color: "var(--dc-ink)" }}>Compliance Audit</strong>
                <button
                  type="button"
                  onClick={() => void handleAiAudit()}
                  disabled={aiBusy !== null}
                  className="dc-btn dc-btn-teal dc-btn-sm"
                >
                  <span>{aiBusy === "audit" ? "Checking..." : "Run Audit"}</span>
                </button>
              </div>
              {!auditReport ? (
                <p style={{ margin: 0, fontSize: 13.5, color: "#64748b", lineHeight: 1.55 }}>
                  Verify EN 16931 fields, VAT rules, SEPA IBAN, and Japan T+13 before export.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: auditReport.status === "pass" ? "#047857" : auditReport.status === "warn" ? "#b45309" : "#b91c1c" }}>
                    Readiness Score: {auditReport.score} / 100
                  </div>
                  {auditReport.checks.map((c, idx) => (
                    <div key={idx} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 12 }}>
                      <div style={{ fontWeight: 700, color: c.severity === "pass" ? "#047857" : c.severity === "warn" ? "#b45309" : "#b91c1c" }}>
                        {c.severity === "pass" ? "✓ " : c.severity === "warn" ? "⚠ " : "✕ "}
                        {c.title}
                      </div>
                      <div style={{ color: "#475569", marginTop: 2 }}>{c.detail}</div>
                      {c.autoFixKey && (
                        <button
                          type="button"
                          onClick={() => handleApplyAuditFix(c.autoFixKey!)}
                          style={{
                            marginTop: 6,
                            minHeight: 34,
                            padding: "4px 10px",
                            borderRadius: 6,
                            border: "1px solid #1d4ed8",
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            fontWeight: 700,
                            fontSize: 12,
                            cursor: "pointer",
                          }}
                        >
                          Apply 1-Click Fix
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
              {tab.icon === "reg" && <Globe2 size={16} />}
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
                      : doc.mode === "regional-tax"
                      ? doc.regionalStandard || "REGIONAL TAX INVOICE"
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
                  <span>Archive Clean PDF (1 Credit)</span>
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
                    disabled={busy}
                    onClick={() => void handleDownloadXmlOnly()}
                  >
                    <Download size={15} />
                    <span>Download Raw XML (1 Credit)</span>
                  </button>
                </div>
              )}

              {status && (
                <div className={`dc-status-banner dc-status-${status.kind}`}>
                  <span>{status.text}</span>{" "}
                  {status.kind === "warn" && (
                    <button
                      type="button"
                      onClick={() => setPaywallOpen(true)}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "inherit",
                        fontWeight: 800,
                        textDecoration: "underline",
                        cursor: "pointer",
                        marginLeft: 6,
                      }}
                    >
                      Unlock One-Time Pack ($19) →
                    </button>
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

      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        deliverableLabel={paywallLabel}
        previewSummary={{
          badge: `${doc.mode.toUpperCase()} · ${doc.currency} · READY TO EXPORT`,
          headline: `${doc.docTitle || "Compliance Document"} #${doc.invoiceNumber}`,
          lines: [
            `Seller: ${doc.sellerName || "Configured"} → Buyer: ${doc.buyerName || "Configured"}`,
            `Total: ${doc.currency} ${(doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? totals.netPay : totals.grossTotal).toFixed(2)}`,
            `✓ Clean PDF/A-3 + ${generatedXml ? "Embedded EN 16931 XML" : "Compliance Print Spec"}`,
          ],
          watermarkText: "WATERMARK REMOVED ON UNLOCK",
        }}
        onFallbackDraft={() => void handleDraftDownload()}
        fallbackDraftLabel="Download Free Watermarked Sample PDF First"
      />
    </section>
  );
}
