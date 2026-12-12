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
  Lock,
  Copy,
  SlidersHorizontal,
} from "lucide-react";
import {
  computeTotals,
  extractXmlFromPdfBytes,
  generateEn16931CiiXml,
  generatePintAeUblXml,
  generatePintSgUblXml,
  validateEn16931Xml,
  type DocumentPayload,
  type EuProfile,
  type ParsedEInvoiceSummary,
} from "@/lib/einvoice-xml";
import { renderGiroCodeSvg, renderSwissQrBillSvg, renderZatcaQrSvg } from "@/lib/girocode";
import { buildCompliancePdf, createZipArchive } from "@/lib/pdf-builder";

interface DocumentWorkbenchProps {
  initialPayload: DocumentPayload;
  templateSlug?: string;
  locale?: "en" | "de";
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

export function DocumentWorkbench({ initialPayload, templateSlug, locale = "en" }: DocumentWorkbenchProps) {
  const isDe = locale === "de";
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
  const [workbenchTab, setWorkbenchTab] = useState<"ai" | "classic">("classic");
  const [showModeSwitcher, setShowModeSwitcher] = useState(!templateSlug);
  const [copiedCode, setCopiedCode] = useState(false);
  const [editedOnce, setEditedOnce] = useState(false);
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

  const handleAiExtract = async (overrideText?: string, overrideImageDataUrl?: string) => {
    const raw = (overrideText ?? aiRawText).trim();
    if (!raw && !overrideImageDataUrl) {
      setStatus({ kind: "warn", text: "Paste an email, WhatsApp quote, or upload an invoice photo first." });
      return;
    }
    setAiBusy("extract");
    setStatus(null);
    try {
      const res = await fetch("/api/ai/extract-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: raw || undefined,
          imageDataUrl: overrideImageDataUrl || undefined,
          modeHint: doc.mode,
        }),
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

  const handleAiImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1280 / Math.max(img.width || 1, img.height || 1));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext("2d");
        let compact = rawUrl;
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          compact = c.toDataURL("image/jpeg", 0.84);
        }
        void handleAiExtract(aiRawText, compact);
      };
      img.onerror = () => void handleAiExtract(aiRawText, rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSellerLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 360 / Math.max(img.width || 1, img.height || 1));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, c.width, c.height);
          updateField("sellerLogoDataUrl", c.toDataURL("image/png"));
          setStatus({ kind: "ok", text: "Company logo embedded into live preview & exported A4 PDF." });
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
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

  const isSwiss =
    templateSlug === "swiss-qr-bill-rechnung-iso-20022" ||
    (doc.mode === "regional-tax" &&
      ((doc.regionalStandard || "").toUpperCase().includes("SWISS") || doc.sellerCountry === "CH"));
  const isZatca =
    templateSlug === "saudi-zatca-fatoora-einvoice-template" ||
    (doc.mode === "regional-tax" &&
      ((doc.regionalStandard || "").toUpperCase().includes("ZATCA") || doc.sellerCountry === "SA"));
  const isUs1099 =
    templateSlug === "us-contractor-1099-nec-invoice-w9" || doc.documentType === "1099-nec";
  const isUaePint = templateSlug === "uae-pint-ae-peppol-einvoice-template";
  const isSgInvoiceNow = templateSlug === "singapore-invoicenow-iras-gst-template";

  const swissQr = useMemo(() => {
    if (!isSwiss) return null;
    const curr: "CHF" | "EUR" = doc.currency === "EUR" ? "EUR" : "CHF";
    return renderSwissQrBillSvg(
      {
        iban: doc.iban || "CH93 0076 2011 6238 5295 7",
        creditorName: doc.sellerName || "Helvetia Precision Advisory AG",
        creditorStreet: doc.sellerAddress || "Bahnhofstrasse 42",
        creditorPostal: doc.sellerPostal || "8001",
        creditorCity: doc.sellerCity || "Zuerich",
        creditorCountry: "CH",
        amount: totals.grossTotal,
        currency: curr,
        debtorName: doc.buyerName,
        debtorPostal: doc.buyerPostal,
        debtorCity: doc.buyerCity,
        unstructuredMessage: doc.invoiceNumber || doc.paymentNote || "CH-2026-01",
      },
      154
    );
  }, [
    isSwiss,
    doc.iban,
    doc.sellerName,
    doc.sellerAddress,
    doc.sellerPostal,
    doc.sellerCity,
    doc.currency,
    doc.buyerName,
    doc.buyerPostal,
    doc.buyerCity,
    doc.invoiceNumber,
    doc.paymentNote,
    totals.grossTotal,
  ]);

  const zatcaQr = useMemo(() => {
    if (!isZatca) return null;
    const vatDigits = (doc.sellerVatId || "310122393500003").replace(/[^0-9]/g, "").slice(0, 15) || "310122393500003";
    return renderZatcaQrSvg(
      {
        sellerName: doc.sellerName || "Riyadh Cloud Systems LLC",
        vatNumber: vatDigits,
        timestampIso: `${doc.issueDate || "2026-12-10"}T12:00:00Z`,
        invoiceTotal: totals.grossTotal,
        vatTotal: totals.taxTotal,
      },
      154
    );
  }, [isZatca, doc.sellerName, doc.sellerVatId, doc.issueDate, totals.grossTotal, totals.taxTotal]);

  const swissIbanValid = /^(CH|LI)\d{2}[A-Z0-9]{17}$/.test((doc.iban || "").replace(/\s+/g, "").toUpperCase());
  const zatcaVatValid = /^3\d{13}3$/.test((doc.sellerVatId || "").replace(/[^0-9]/g, ""));
  const usSellerTinClean = (doc.sellerVatId || "").replace(/[^0-9]/g, "");
  const usBuyerTinClean = (doc.buyerVatId || "").replace(/[^0-9]/g, "");
  const usTinValid = usSellerTinClean.length === 9 && usBuyerTinClean.length === 9;
  const usNeeds1099 = totals.grossTotal >= 600;
  const uaeSellerTrn = (doc.sellerVatId || "").replace(/[^0-9]/g, "");
  const uaeBuyerTrn = (doc.buyerVatId || "").replace(/[^0-9]/g, "");
  const uaeTrnValid = /^100\d{12}$/.test(uaeSellerTrn) && /^100\d{12}$/.test(uaeBuyerTrn);
  const sgSellerUen = (doc.sellerVatId || "202012345K").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const sgBuyerUen = (doc.buyerVatId || "201898765M").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const sgUenValid = /^[0-9A-Z]{9,10}$/.test(sgSellerUen);

  const pintAeXml = useMemo(() => {
    if (!isUaePint) return "";
    const rate = doc.items[0]?.taxRate ?? 5;
    return generatePintAeUblXml({
      invoiceNumber: doc.invoiceNumber || "AE-2027-0192",
      issueDate: doc.issueDate || "2027-01-15",
      dueDate: doc.dueDate || "2027-02-14",
      sellerName: doc.sellerName,
      sellerTrn: uaeSellerTrn || "100482910300003",
      sellerAddress: doc.sellerAddress,
      sellerCity: doc.sellerCity,
      buyerName: doc.buyerName,
      buyerTrn: uaeBuyerTrn || "100591028400003",
      buyerAddress: doc.buyerAddress,
      buyerCity: doc.buyerCity,
      vatRate: rate,
      items: doc.items.map((it) => ({
        description: it.description,
        quantity: it.quantity,
        unitCode: it.unitCode || "C62",
        unitPrice: it.unitPrice,
      })),
    });
  }, [isUaePint, doc, uaeSellerTrn, uaeBuyerTrn]);

  const pintSgXml = useMemo(() => {
    if (!isSgInvoiceNow) return "";
    const rate = doc.items[0]?.taxRate ?? 9;
    return generatePintSgUblXml({
      invoiceNumber: doc.invoiceNumber || "SG-INV-2026-0842",
      issueDate: doc.issueDate || "2026-12-10",
      dueDate: doc.dueDate || "2027-01-09",
      sellerName: doc.sellerName,
      sellerUen: sgSellerUen || "202012345K",
      sellerAddress: doc.sellerAddress,
      buyerName: doc.buyerName,
      buyerUen: sgBuyerUen || "201898765M",
      buyerAddress: doc.buyerAddress,
      gstRate: rate,
      items: doc.items.map((it) => ({
        description: it.description,
        quantity: it.quantity,
        unitCode: it.unitCode || "C62",
        unitPrice: it.unitPrice,
      })),
    });
  }, [isSgInvoiceNow, doc, sgSellerUen, sgBuyerUen]);

  const japanRegValid = /^T\d{13}$/.test((doc.japanRegNumber || "").trim());

  const updateField = <K extends keyof DocumentPayload>(key: K, value: DocumentPayload[K]) => {
    setEditedOnce(true);
    setDoc((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (idx: number, patch: Partial<DocumentPayload["items"][number]>) => {
    setEditedOnce(true);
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

  const handleDedicatedAssetExport = async (
    reason: string,
    deliverableLabel: string,
    contentStr: string,
    filename: string,
    mime: string
  ) => {
    setBusy(true);
    setStatus(null);
    try {
      const doDeduct = () =>
        fetch("/api/credits/deduct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ amount: 1, reason, refId: doc.invoiceNumber || templateSlug || "doc" }),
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
        setPaywallLabel(deliverableLabel);
        setPaywallOpen(true);
        setStatus({
          kind: "warn",
          text: deductJson.error || "Unlock clean commercial downloads with a permanent one-time pack from $19 (draft saved).",
        });
        return;
      }
      if (deductJson.user) {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: deductJson.user } }));
      } else if (typeof deductJson.balance === "number") {
        window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { credits: deductJson.balance } }));
      }
      triggerDownload(new TextEncoder().encode(contentStr), filename, mime);
      setStatus({
        kind: "ok",
        text: `${deliverableLabel} downloaded (1 credit used · Remaining balance: ${deductJson.balance ?? 0}).`,
      });
    } catch {
      setStatus({ kind: "err", text: "Export failed. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const handleDownload1099Csv = () => {
    const withheld = totals.deductionsTotal || 0;
    const csv = [
      "TaxYear,FormType,PayerName,PayerTIN,RecipientName,RecipientTIN,Box1_NonemployeeCompensation_USD,Box4_FederalTaxWithheld_USD,IRS_1099_FilingRequired",
      `2026,1099-NEC,"${doc.buyerName.replace(/"/g, '""')}","${doc.buyerVatId}","${doc.sellerName.replace(/"/g, '""')}","${doc.sellerVatId}",${totals.grossTotal.toFixed(2)},${withheld.toFixed(2)},${usNeeds1099 ? "YES" : "NO"}`,
    ].join("\r\n");
    return handleDedicatedAssetExport(
      "clean_us_1099_csv",
      "IRS Form 1099-NEC Filing CSV",
      "\uFEFF" + csv,
      `irs-1099-nec-${safeSlugName}.csv`,
      "text/csv;charset=utf-8"
    );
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
      {/* Unified Top Bar: Direct Form First + AI Auto-Fill Second + Behavioral Readiness Pill */}
      <div className="dc-wb-topbar">
        <div role="tablist" aria-label="Workbench Experience Mode" className="dc-wb-seg">
          <button
            type="button"
            role="tab"
            aria-selected={workbenchTab === "classic"}
            onClick={() => setWorkbenchTab("classic")}
            className={`dc-wb-seg-btn ${workbenchTab === "classic" ? "dc-wb-seg-active" : ""}`}
          >
            <SlidersHorizontal size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
            <span>{isDe ? "Direkt-Editor" : "Direct Form Editor"}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workbenchTab === "ai"}
            onClick={() => setWorkbenchTab("ai")}
            className={`dc-wb-seg-btn ${workbenchTab === "ai" ? "dc-wb-seg-active" : ""}`}
          >
            <Sparkles size={14} aria-hidden="true" style={{ flexShrink: 0, color: workbenchTab === "ai" ? "#1d4ed8" : "currentColor" }} />
            <span>{isDe ? "KI-Import & Prüfung" : "AI Auto-Fill & Audit"}</span>
          </button>
        </div>

        <div className="dc-readiness-bar">
          <span className="dc-readiness-group">
            <span className="dc-readiness-dot" aria-hidden="true" />
            <span>
              {editedOnce
                ? isDe
                  ? "Änderungen lokal gespeichert · 1 Klick zum Export"
                  : "Edits auto-saved locally · 1 click to export clean file"
                : isDe
                ? "Live-Vorschau synchron · Ohne Anmeldung · Lokal gespeichert"
                : "Live preview synced · Zero signup · Draft auto-saved"}
            </span>
          </span>
          {templateSlug && (
            <button
              type="button"
              className="dc-switch-mode-link"
              onClick={() => setShowModeSwitcher((prev) => !prev)}
            >
              {showModeSwitcher
                ? isDe ? "Standards ausblenden" : "Hide Standards"
                : isDe ? "Standard wechseln" : "Switch Standard"}
            </button>
          )}
        </div>
      </div>

      {workbenchTab === "ai" && (
        <div
          style={{
            background: "#fff",
            borderBottom: "1px solid #e2e8f0",
            padding: "16px 20px",
          }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div>
              <label htmlFor="dc-ai-paste" className="dc-label" style={{ display: "block", marginBottom: 6 }}>
                Paste quote, email, or invoice text — auto-populates your live form below
              </label>
              <textarea
                id="dc-ai-paste"
                rows={3}
                value={aiRawText}
                onChange={(e) => setAiRawText(e.target.value)}
                placeholder="Paste any quote or email to auto-fill seller, buyer, VAT ID, IBAN, and line items..."
                style={{
                  width: "100%",
                  fontSize: 14.5,
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {AI_QUOTE_SAMPLES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setAiRawText(s.text);
                      void handleAiExtract(s.text);
                    }}
                    style={{
                      padding: "5px 10px",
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
              <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => void handleAiExtract()}
                  disabled={aiBusy !== null}
                  className="dc-btn dc-btn-cobalt"
                  style={{ flex: "1 1 200px" }}
                >
                  <Sparkles size={15} />
                  <span>{aiBusy === "extract" ? "Extracting..." : "Extract & Fill Live Form"}</span>
                </button>
                <label
                  className="dc-btn dc-btn-outline"
                  style={{ cursor: aiBusy ? "not-allowed" : "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Upload size={15} />
                  <span>{isDe ? "Rechnungsfoto scannen (KI-Vision)" : "Scan Invoice Photo (AI Vision)"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={aiBusy !== null}
                    onChange={handleAiImageUpload}
                    style={{ display: "none" }}
                  />
                </label>
              </div>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 13.5, color: "var(--dc-ink)" }}>Pre-Export Compliance Audit</strong>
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
                <p style={{ margin: 0, fontSize: 13, color: "#64748b", lineHeight: 1.55 }}>
                  Verify EN 16931 mandatory BT fields, VAT rules, SEPA/Swiss IBAN, and Japan T+13 before export.
                </p>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: auditReport.status === "pass" ? "#047857" : auditReport.status === "warn" ? "#b45309" : "#b91c1c" }}>
                    Readiness Score: {auditReport.score} / 100
                  </div>
                  {auditReport.checks.map((c, idx) => (
                    <div key={idx} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: 9, fontSize: 12 }}>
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
                            minHeight: 32,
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

      {/* Mode Switcher (always open on Homepage; opt-in toggle on single-template pages to eliminate Hick's Law clutter) */}
      {showModeSwitcher && (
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
      )}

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
            {/* Step 1: Parties, Payment & Mandate Compliance IDs */}
            <div className="dc-form-section">
              <div className="dc-step-head">
                <span className="dc-step-num">1</span>
                <span>{isUs1099 ? "Payer & Contractor W-9 Details" : "Parties & Compliance IDs"}</span>
                <span className="dc-badge dc-badge-cobalt" style={{ marginLeft: "auto" }}>{doc.currency}</span>
              </div>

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
                        ? "✓ Valid NTA T+13-digit registration format"
                        : "⚠ Must start with T followed by exactly 13 digits"}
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

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10, padding: "8px 12px", borderRadius: 10, background: "#f8fafc", border: "1px dashed #cbd5e1" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                  {doc.sellerLogoDataUrl ? (
                    <img
                      src={doc.sellerLogoDataUrl}
                      alt="Company logo"
                      style={{ height: 30, maxWidth: 110, objectFit: "contain", borderRadius: 4, background: "#fff", padding: 2 }}
                    />
                  ) : null}
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: "#334155" }}>
                    {doc.sellerLogoDataUrl
                      ? isDe ? "Firmenlogo im PDF aktiv" : "Company Logo Embedded in PDF"
                      : isDe ? "Firmenlogo hinzufügen (optional, PNG/JPG)" : "+ Add Your Company Logo (Optional, PNG/JPG)"}
                  </span>
                </div>
                <div style={{ display: "inline-flex", gap: 6 }}>
                  <label className="dc-btn dc-btn-outline dc-btn-sm" style={{ cursor: "pointer" }}>
                    <span>{doc.sellerLogoDataUrl ? (isDe ? "Ändern" : "Replace") : (isDe ? "Logo wählen" : "Upload Logo")}</span>
                    <input type="file" accept="image/png,image/jpeg" onChange={handleSellerLogoUpload} style={{ display: "none" }} />
                  </label>
                  {doc.sellerLogoDataUrl && (
                    <button
                      type="button"
                      className="dc-btn dc-btn-outline dc-btn-sm"
                      onClick={() => updateField("sellerLogoDataUrl", undefined)}
                    >
                      {isDe ? "Entfernen" : "Remove"}
                    </button>
                  )}
                </div>
              </div>

              <div className="dc-field-grid dc-field-grid-2">
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-seller-name">
                    {isUs1099 ? "Contractor (Recipient) Legal Name" : isSwiss ? "Creditor / Issuer Company" : "Seller / Issuer Name"}
                  </label>
                  <input
                    id="dc-seller-name"
                    className="dc-input"
                    value={doc.sellerName}
                    onChange={(e) => updateField("sellerName", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-seller-vat">
                    {isUs1099
                      ? "Contractor W-9 EIN / TIN (9 digits)"
                      : isZatca
                      ? "Saudi 15-Digit VAT # (Tag 2)"
                      : isUaePint
                      ? "Supplier FTA TRN (15 digits)"
                      : isSgInvoiceNow
                      ? "Supplier ACRA UEN (9–10 chars)"
                      : "Seller VAT / Tax ID"}
                  </label>
                  <input
                    id="dc-seller-vat"
                    className="dc-input"
                    value={doc.sellerVatId}
                    onChange={(e) => updateField("sellerVatId", e.target.value)}
                  />
                  {isZatca && (
                    <span className={`dc-inline-check ${zatcaVatValid ? "ok" : "warn"}`}>
                      {zatcaVatValid ? "✓ Valid 15-digit KSA VAT format (3...3)" : "⚠ Must be 15 digits starting & ending with 3"}
                    </span>
                  )}
                  {isUaePint && (
                    <span className={`dc-inline-check ${uaeTrnValid ? "ok" : "warn"}`}>
                      {uaeTrnValid ? "✓ Supplier & Buyer 15-digit FTA TRNs valid" : "⚠ UAE FTA TRN must be 15 digits starting with 100"}
                    </span>
                  )}
                  {isSgInvoiceNow && (
                    <span className={`dc-inline-check ${sgUenValid ? "ok" : "warn"}`}>
                      {sgUenValid ? `✓ Peppol ID: 0195:SGUEN${sgSellerUen}` : "⚠ Enter 9–10 char Singapore ACRA UEN"}
                    </span>
                  )}
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-buyer-name">
                    {isUs1099
                      ? "Payer (Client) Legal Name"
                      : doc.mode === "receipt-payslip" && doc.payslipMode === "payslip"
                      ? "Employee Name"
                      : "Buyer / Client Name"}
                  </label>
                  <input
                    id="dc-buyer-name"
                    className="dc-input"
                    value={doc.buyerName}
                    onChange={(e) => updateField("buyerName", e.target.value)}
                  />
                </div>
                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-buyer-vat">
                    {isUs1099
                      ? "Payer EIN (9 digits)"
                      : isUaePint
                      ? "Buyer FTA TRN (15 digits)"
                      : isSgInvoiceNow
                      ? "Buyer ACRA UEN"
                      : "Buyer VAT / Tax ID"}
                  </label>
                  <input
                    id="dc-buyer-vat"
                    className="dc-input"
                    value={doc.buyerVatId}
                    onChange={(e) => updateField("buyerVatId", e.target.value)}
                  />
                  {isUs1099 && (
                    <span className={`dc-inline-check ${usTinValid ? "ok" : "warn"}`}>
                      {usTinValid ? "✓ Both 9-digit EIN/TIN numbers valid" : "⚠ Enter 9-digit EIN/TIN for Payer & Contractor"}
                    </span>
                  )}
                </div>
              </div>

              {!isUs1099 && (
                <div className="dc-field-grid dc-field-grid-2" style={{ marginTop: 10 }}>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-iban">
                      {isSwiss
                        ? "Swiss IBAN / QR-IBAN (21 chars · Live QR)"
                        : doc.currency === "EUR"
                          ? "IBAN (SEPA / Bank Payment QR)"
                          : "Bank Account / IBAN (Optional)"}
                    </label>
                    <input
                      id="dc-iban"
                      className="dc-input"
                      value={doc.iban}
                      onChange={(e) => updateField("iban", e.target.value)}
                    />
                    {isSwiss && (
                      <span className={`dc-inline-check ${swissIbanValid ? "ok" : "warn"}`}>
                        {swissIbanValid ? "✓ Valid 21-char CH/LI IBAN — ISO 20022 QR synced" : "⚠ Enter a valid 21-char CH/LI IBAN"}
                      </span>
                    )}
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-currency">Currency (ISO 4217)</label>
                    <select
                      id="dc-currency"
                      className="dc-select"
                      value={doc.currency}
                      onChange={(e) => updateField("currency", e.target.value)}
                    >
                      <option value="EUR">EUR — Euro</option>
                      <option value="CHF">CHF — Swiss Franc</option>
                      <option value="USD">USD — US Dollar</option>
                      <option value="GBP">GBP — British Pound</option>
                      <option value="SAR">SAR — Saudi Riyal</option>
                      <option value="AED">AED — UAE Dirham</option>
                      <option value="SGD">SGD — Singapore Dollar</option>
                      <option value="JPY">JPY — Japanese Yen</option>
                      <option value="BRL">BRL — Brazilian Real</option>
                    </select>
                  </div>
                </div>
              )}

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

            {/* Step 2: Line Items */}
            <div className="dc-form-section">
              <div className="dc-step-head">
                <span className="dc-step-num">2</span>
                <span>{isUs1099 ? `Box 1 Nonemployee Compensation Lines (${doc.items.length})` : `Line Items & Tax (${doc.items.length})`}</span>
                <button type="button" className="dc-btn dc-btn-outline dc-btn-sm" style={{ marginLeft: "auto" }} onClick={addItem}>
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

            {/* Progressive Disclosure Drawer: Optional Header, Dates, Shipping & Legal Notes */}
            <details className="dc-optional-drawer">
              <summary>
                <span>Optional · Invoice #, Dates, Profile &amp; Payment Notes</span>
                <span className="dc-opt-meta">#{doc.invoiceNumber} · {doc.issueDate}</span>
              </summary>
              <div className="dc-opt-body">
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

                <div className="dc-field-grid dc-field-grid-3" style={{ marginBottom: 10 }}>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-inv-num">Document / Reference #</label>
                    <input
                      id="dc-inv-num"
                      className="dc-input"
                      value={doc.invoiceNumber}
                      onChange={(e) => updateField("invoiceNumber", e.target.value)}
                    />
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-issue-date">Issue Date</label>
                    <input
                      id="dc-issue-date"
                      type="date"
                      className="dc-input"
                      value={doc.issueDate}
                      onChange={(e) => updateField("issueDate", e.target.value)}
                    />
                  </div>
                  <div className="dc-field">
                    <label className="dc-label" htmlFor="dc-due-date">Due Date</label>
                    <input
                      id="dc-due-date"
                      type="date"
                      className="dc-input"
                      value={doc.dueDate}
                      onChange={(e) => updateField("dueDate", e.target.value)}
                    />
                  </div>
                </div>

                <div className="dc-field">
                  <label className="dc-label" htmlFor="dc-notes">Payment Terms &amp; Legal Notes</label>
                  <textarea
                    id="dc-notes"
                    className="dc-textarea"
                    rows={2}
                    value={doc.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                  />
                </div>
              </div>
            </details>
          </div>

          {/* Right Column: Live Compliance Ledger View & Export Actions */}
          <div className="dc-wb-output">
            <div className="dc-ledger-card">
              <div className="dc-ledger-head">
                <div>
                  {doc.sellerLogoDataUrl && (
                    <img
                      src={doc.sellerLogoDataUrl}
                      alt={`${doc.sellerName} logo`}
                      style={{ height: 32, maxWidth: 120, objectFit: "contain", marginBottom: 6, display: "block" }}
                    />
                  )}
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
                <div style={{ textAlign: "right", fontSize: "0.82rem", whiteSpace: "nowrap", flexShrink: 0 }}>
                  <div><strong>{doc.invoiceNumber}</strong></div>
                  <div style={{ color: "var(--dc-ink-muted)" }}>{isDe ? "Datum:" : "Issued:"} {doc.issueDate}</div>
                  <div style={{ color: "var(--dc-ink-muted)" }}>{isDe ? "Fällig:" : "Due:"} {doc.dueDate}</div>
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

              {/* Live Synced Mandate Modules (Zero Duplicate Workbenches!) */}
              {swissQr && (
                <div className="dc-qr-box dc-qr-swiss">
                  <div className="dc-qr-svg" dangerouslySetInnerHTML={{ __html: swissQr.svg }} />
                  <div style={{ fontSize: "0.81rem", display: "grid", gap: 4 }}>
                    <div style={{ fontWeight: 800, color: "#991b1b" }}>
                      SIX ISO 20022 Swiss QR-Bill (Live Synced)
                    </div>
                    <div style={{ color: "var(--dc-ink-muted)", lineHeight: 1.45 }}>
                      Scannable Swiss-Cross QR for <strong>{doc.currency} {totals.grossTotal.toFixed(2)}</strong> →{" "}
                      <code>{doc.iban.slice(0, 14)}…</code>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                      <button
                        type="button"
                        className="dc-mini-pill-btn"
                        disabled={busy}
                        onClick={() =>
                          void handleDedicatedAssetExport(
                            "clean_swiss_qr_svg",
                            "Clean SIX ISO 20022 Swiss QR Vector SVG",
                            swissQr.svg,
                            `swiss-qr-${safeSlugName}.svg`,
                            "image/svg+xml"
                          )
                        }
                      >
                        <Download size={12} />
                        <span>QR SVG (1 Credit)</span>
                      </button>
                      <button
                        type="button"
                        className="dc-mini-pill-btn"
                        onClick={() => {
                          navigator.clipboard?.writeText(swissQr.payload);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 1600);
                        }}
                      >
                        <Copy size={12} />
                        <span>{copiedCode ? "Copied SPC v0200!" : "Copy SPC v0200"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {zatcaQr && (
                <div className="dc-qr-box">
                  <div className="dc-qr-svg" dangerouslySetInnerHTML={{ __html: zatcaQr.svg }} />
                  <div style={{ fontSize: "0.81rem", display: "grid", gap: 4 }}>
                    <div style={{ fontWeight: 800, color: "#065f46" }}>
                      ZATCA Fatoora TLV Base64 QR (Tags 1–5)
                    </div>
                    <div style={{ color: "var(--dc-ink-muted)", lineHeight: 1.45 }}>
                      Live binary TLV for <strong>SAR {totals.grossTotal.toFixed(2)}</strong> (VAT {totals.taxTotal.toFixed(2)})
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                      <button
                        type="button"
                        className="dc-mini-pill-btn"
                        disabled={busy}
                        onClick={() =>
                          void handleDedicatedAssetExport(
                            "clean_zatca_qr_svg",
                            "Clean Saudi ZATCA Fatoora QR SVG",
                            zatcaQr.svg,
                            `zatca-qr-${safeSlugName}.svg`,
                            "image/svg+xml"
                          )
                        }
                      >
                        <Download size={12} />
                        <span>QR SVG (1 Credit)</span>
                      </button>
                      <button
                        type="button"
                        className="dc-mini-pill-btn"
                        onClick={() => {
                          navigator.clipboard?.writeText(zatcaQr.tlvBase64);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 1600);
                        }}
                      >
                        <Copy size={12} />
                        <span>{copiedCode ? "TLV Copied!" : "Copy TLV Base64"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {isUs1099 && (
                <div className="dc-mandate-live-strip">
                  <strong>
                    {usNeeds1099
                      ? `✓ ≥ $600 Threshold Met ($${totals.grossTotal.toFixed(2)}) — IRS Form 1099-NEC Filing Required`
                      : `Below $600 IRS Filing Threshold ($${totals.grossTotal.toFixed(2)}) — Retain W-9 on File`}
                  </strong>
                  <span>Synced live from Box 1 line items · Includes Copy B Summary PDF &amp; IRS CSV</span>
                </div>
              )}

              {isUaePint && (
                <div className="dc-mandate-live-strip">
                  <strong>UAE FTA PINT AE Peppol UBL 2.1 XML Ready (Synced Live)</strong>
                  <span>Supplier TRN {uaeSellerTrn || "100482910300003"} · Gross AED {totals.grossTotal.toFixed(2)}</span>
                </div>
              )}

              {isSgInvoiceNow && (
                <div className="dc-mandate-live-strip">
                  <strong>IRAS InvoiceNow PINT SG UBL 2.1 XML Ready (Synced Live)</strong>
                  <span>Peppol ID: 0195:SGUEN{sgSellerUen} → 0195:SGUEN{sgBuyerUen}</span>
                </div>
              )}

              {/* Scannable EPC GiroCode SEPA QR */}
              {giroCode && !swissQr && !zatcaQr && (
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

              {/* Clean Conversion CTA Hierarchy: 1 Unmistakable Hero Primary CTA + Compact Secondary Row */}
              <div className="dc-cta-stack">
                <button
                  type="button"
                  className="dc-btn dc-btn-primary dc-cta-hero"
                  disabled={busy}
                  onClick={() => handleCleanExport(false)}
                >
                  <Lock size={15} />
                  <span>
                    {isSwiss
                      ? isDe
                        ? "Sauberes A4 QR-Rechnung PDF (1 Credit)"
                        : "Unlock Clean A4 QR-Bill PDF (1 Credit)"
                      : isUs1099
                      ? "Unlock Clean 1099-NEC PDF (1 Credit)"
                      : isDe
                      ? "Sauberes PDF/A-3 exportieren (1 Credit)"
                      : "Unlock Clean PDF/A-3 (1 Credit)"}
                  </span>
                </button>

                <div className="dc-cta-secondary-row">
                  {isUaePint ? (
                    <button
                      type="button"
                      className="dc-btn dc-btn-teal"
                      disabled={busy}
                      onClick={() =>
                        void handleDedicatedAssetExport(
                          "clean_uae_pint_xml",
                          "Clean UAE FTA PINT AE UBL 2.1 XML",
                          pintAeXml,
                          `uae-pint-ae-${safeSlugName}.xml`,
                          "application/xml;charset=utf-8"
                        )
                      }
                    >
                      <FileCode2 size={15} />
                      <span>PINT AE XML (1 Credit)</span>
                    </button>
                  ) : isSgInvoiceNow ? (
                    <button
                      type="button"
                      className="dc-btn dc-btn-teal"
                      disabled={busy}
                      onClick={() =>
                        void handleDedicatedAssetExport(
                          "clean_sg_pint_xml",
                          "Clean Singapore InvoiceNow PINT SG XML",
                          pintSgXml,
                          `sg-invoicenow-${safeSlugName}.xml`,
                          "application/xml;charset=utf-8"
                        )
                      }
                    >
                      <FileCode2 size={15} />
                      <span>PINT SG XML (1 Credit)</span>
                    </button>
                  ) : isUs1099 ? (
                    <button
                      type="button"
                      className="dc-btn dc-btn-teal"
                      disabled={busy}
                      onClick={() => void handleDownload1099Csv()}
                    >
                      <Download size={15} />
                      <span>IRS 1099 CSV (1 Credit)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="dc-btn dc-btn-teal"
                      disabled={busy}
                      onClick={() => handleCleanExport(true)}
                    >
                      <Archive size={15} />
                      <span>ZIP: PDF + XML (1 Credit)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="dc-btn dc-btn-outline"
                    disabled={busy}
                    onClick={handleDraftDownload}
                  >
                    <Download size={15} />
                    <span>Free Draft PDF</span>
                  </button>
                </div>

                <div className="dc-cta-quiet-row">
                  <button
                    type="button"
                    className="dc-quiet-link"
                    disabled={busy}
                    onClick={handleSaveToLibrary}
                  >
                    <CloudUpload size={13} />
                    <span>Archive to Cloud Library</span>
                  </button>
                  {doc.mode === "eu-einvoice" && (
                    <>
                      <button
                        type="button"
                        className="dc-quiet-link"
                        onClick={() => setShowXml((v) => !v)}
                      >
                        <FileCode2 size={13} />
                        <span>{showXml ? "Hide CII XML" : "Inspect XML"}</span>
                      </button>
                      <button
                        type="button"
                        className="dc-quiet-link"
                        disabled={busy}
                        onClick={() => void handleDownloadXmlOnly()}
                      >
                        <Download size={13} />
                        <span>Raw XML (1 Credit)</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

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
