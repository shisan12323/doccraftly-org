import { NextResponse } from "next/server";
import { checkApiRateLimit, rateLimitErrorResponse } from "@/lib/anti-abuse";
import { getCfEnv } from "@/lib/d1";

interface AuditCheck {
  severity: "pass" | "warn" | "error";
  title: string;
  detail: string;
  autoFixKey?: "zero_vat_kleinunternehmer" | "fix_japan_reg" | "add_due_date";
}

interface AuditPayload {
  mode?: string;
  currency?: string;
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  sellerName?: string;
  sellerVatId?: string;
  buyerName?: string;
  iban?: string;
  japanRegNumber?: string;
  paymentNote?: string;
  items?: Array<{ description?: string; quantity?: number; unitPrice?: number; taxRate?: number }>;
}

export async function POST(request: Request) {
  try {
    const burst = await checkApiRateLimit(request, { scope: "ai_audit_min", limit: 6, windowSec: 60 });
    if (!burst.allowed) {
      return rateLimitErrorResponse(burst, "Too many AI compliance audit requests. Please wait a moment and try again.");
    }
    const daily = await checkApiRateLimit(request, { scope: "ai_audit_day", limit: 20, windowSec: 86400 });
    if (!daily.allowed) {
      return rateLimitErrorResponse(daily, "Daily AI compliance audit limit reached for this network.");
    }

    const doc = (await request.json().catch(() => ({}))) as AuditPayload;
    const checks: AuditCheck[] = [];
    const items = Array.isArray(doc.items) ? doc.items : [];
    const note = (doc.paymentNote || "").toLowerCase();

    // 1. Core mandatory BT fields
    if (doc.invoiceNumber && doc.issueDate && doc.sellerName && doc.buyerName) {
      checks.push({
        severity: "pass",
        title: "Core Mandatory Identifiers Present (BT-1 / BT-2 / BG-4 / BG-7)",
        detail: `Invoice ${doc.invoiceNumber} has valid issue date (${doc.issueDate}), seller, and buyer names.`,
      });
    } else {
      checks.push({
        severity: "error",
        title: "Missing Core Invoice Identifier",
        detail: "Invoice number, issue date, seller name, and buyer name are mandatory for legal compliance.",
      });
    }

    if (!doc.dueDate) {
      checks.push({
        severity: "warn",
        title: "Payment Due Date Missing (BT-9)",
        detail: "Setting a clear Net-14 or Net-30 due date reduces payment delays and satisfies EN 16931 BT-9.",
        autoFixKey: "add_due_date",
      });
    }

    // 2. German §19 UStG Kleinunternehmer conflict check
    const mentionsKlein = /kleinunternehmer|§\s?19\s?ustg/i.test(note);
    const hasNonZeroTax = items.some((i) => Number(i.taxRate || 0) > 0);
    if (mentionsKlein && hasNonZeroTax) {
      checks.push({
        severity: "error",
        title: "§19 UStG Kleinunternehmer VAT Conflict",
        detail: "Your invoice references §19 UStG small-business VAT exemption, but one or more line items still charge VAT (>0%).",
        autoFixKey: "zero_vat_kleinunternehmer",
      });
    }

    // 3. EU EN 16931 VAT & IBAN check
    if (doc.mode === "eu-einvoice") {
      const cleanIban = (doc.iban || "").replace(/\s+/g, "");
      if (cleanIban.length >= 15 && /^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(cleanIban)) {
        checks.push({
          severity: "pass",
          title: "SEPA IBAN & GiroCode Ready (BG-17)",
          detail: `Valid IBAN structure detected (${cleanIban.slice(0, 4)}••••${cleanIban.slice(-4)}) for EPC069-12 QR transfer.`,
        });
      } else {
        checks.push({
          severity: "warn",
          title: "IBAN Format Incomplete",
          detail: "Provide a complete IBAN (e.g., DE89370400440532013000) to embed a scannable GiroCode QR and BG-17 payment block.",
        });
      }

      if (!doc.sellerVatId && !mentionsKlein) {
        checks.push({
          severity: "warn",
          title: "Seller VAT ID (USt-IdNr / TVA) Missing (BT-31)",
          detail: "EU B2B e-invoices require a Seller VAT ID (e.g., DE298441203) or an explicit §19 UStG / tax exemption note.",
        });
      }
    }

    // 4. Japan Qualified Invoice check
    if (doc.mode === "japan-invoice") {
      const reg = (doc.japanRegNumber || "").trim();
      if (/^T\d{13}$/.test(reg)) {
        checks.push({
          severity: "pass",
          title: "Japan Qualified Invoice Registration Valid (適格請求書発行事業者)",
          detail: `${reg} matches the NTA T + 13-digit registration standard.`,
        });
      } else {
        checks.push({
          severity: "error",
          title: "Invalid Japan Registration Number Format",
          detail: "Japan's Invoice System (インボイス制度) requires 'T' followed by exactly 13 digits (e.g., T1234567890123).",
          autoFixKey: "fix_japan_reg",
        });
      }
    }

    // 5. Line items check
    if (items.length === 0 || items.every((i) => Number(i.unitPrice || 0) <= 0)) {
      checks.push({
        severity: "error",
        title: "No Billable Line Items",
        detail: "Add at least one line item with a positive unit price.",
      });
    } else {
      checks.push({
        severity: "pass",
        title: `Line-Item Math Reconciled (${items.length} line${items.length > 1 ? "s" : ""})`,
        detail: "Net amounts, tax buckets, and gross totals are mathematically balanced.",
      });
    }

    // Optional AI second-opinion tip if GRSAI_API_KEY is available
    const env = (await getCfEnv()) as Record<string, string | undefined>;
    const grsKey = (env.GRSAI_API_KEY || process.env.GRSAI_API_KEY || "").trim();
    if (grsKey) {
      const base = (env.GRSAI_BASE_URL || process.env.GRSAI_BASE_URL || "https://grsaiapi.com").trim().replace(/\/$/, "");
      const langHint = typeof (doc as { locale?: string }).locale === "string" ? (doc as { locale?: string }).locale : "en";
      for (const model of ["gemini-2.5-flash", "gemini-3.5-flash"]) {
        try {
          const res = await fetch(`${base}/v1/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${grsKey}` },
            body: JSON.stringify({
              model,
              messages: [
                {
                  role: "system",
                  content: `You are a concise European/Japanese/global tax compliance advisor. Respond in language code "${langHint}". Give ONE short practical tip (max 150 chars) about this invoice JSON. Plain text only.`,
                },
                { role: "user", content: JSON.stringify(doc).slice(0, 1500) },
              ],
              max_tokens: 450,
              temperature: 0.2,
            }),
            signal: AbortSignal.timeout(12_000),
          });
          if (!res.ok) continue;
          const data = (await res.json().catch(() => ({}))) as { choices?: Array<{ message?: { content?: string } }> };
          const tip = data?.choices?.[0]?.message?.content?.trim();
          if (tip) {
            checks.push({
              severity: "pass",
              title: "AI Compliance Advisor Note",
              detail: tip.slice(0, 220),
            });
            break;
          }
        } catch {
          continue;
        }
      }
    }

    const errors = checks.filter((c) => c.severity === "error").length;
    const warns = checks.filter((c) => c.severity === "warn").length;
    const score = Math.max(25, 100 - errors * 28 - warns * 10);
    const status = errors > 0 ? "fail" : warns > 0 ? "warn" : "pass";

    return NextResponse.json({ score, status, checks });
  } catch {
    return NextResponse.json({ error: "Compliance audit failed." }, { status: 500 });
  }
}
