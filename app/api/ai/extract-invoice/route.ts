import { NextResponse } from "next/server";
import { checkApiRateLimit, rateLimitErrorResponse } from "@/lib/anti-abuse";
import { getCfEnv } from "@/lib/d1";

interface ExtractRequest {
  rawText?: string;
  imageDataUrl?: string;
  modeHint?: string;
}

interface ExtractedItem {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

interface ExtractedInvoice {
  mode: "eu-einvoice" | "japan-invoice" | "commercial-export" | "receipt-payslip";
  currency: "EUR" | "USD" | "JPY" | "GBP";
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  sellerName: string;
  sellerAddress: string;
  sellerVatId: string;
  buyerName: string;
  buyerAddress: string;
  buyerVatId: string;
  iban: string;
  bic: string;
  japanRegNumber: string;
  incoterms: string;
  paymentNote: string;
  items: ExtractedItem[];
  source: "ai" | "smart-local";
}

function deterministicExtract(rawText: string, modeHint?: string): ExtractedInvoice {
  const lower = rawText.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  const due = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);

  let mode: ExtractedInvoice["mode"] = "eu-einvoice";
  if (/インボイス|適格請求書|領収書|株式会社|t\d{13}/i.test(rawText) || modeHint === "japan-invoice") {
    mode = "japan-invoice";
  } else if (/fob|cif|ddp|exw|hs code|packing|export|commercial invoice/i.test(lower) || modeHint === "commercial-export") {
    mode = "commercial-export";
  } else if (/payslip|salary|receipt|lohn|rent/i.test(lower) || modeHint === "receipt-payslip") {
    mode = "receipt-payslip";
  }

  let currency: ExtractedInvoice["currency"] = "EUR";
  if (/¥|jpy|円/i.test(rawText) || mode === "japan-invoice") currency = "JPY";
  else if (/\$|usd/i.test(rawText)) currency = "USD";
  else if (/£|gbp/i.test(rawText)) currency = "GBP";

  const ibanMatch = rawText.match(/[A-Z]{2}\d{2}[A-Z0-9\s]{12,28}/);
  const jpRegMatch = rawText.match(/T\d{13}/);
  const vatMatches = rawText.match(/\b(?:DE|FR|NL|AT|ES|IT|BE)\s?[A-Z0-9]{8,12}\b/g) || [];
  const invNumMatch = rawText.match(/(?:INV|RE|FAC|NO|#)[-\s]?([A-Z0-9-]{3,18})/i);
  const isKleinunternehmer = /kleinunternehmer|§\s?19\s?ustg/i.test(rawText);

  const defaultTax = isKleinunternehmer ? 0 : mode === "japan-invoice" ? 10 : mode === "commercial-export" ? 0 : 19;

  // Parse simple line items from lines containing numbers/prices
  const items: ExtractedItem[] = [];
  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length < 4) continue;
    const m = trimmed.match(/^[-*•]?\s*(.+?)\s+(?:(\d+(?:\.\d+)?)\s*[x×]\s*)?(?:€|\$|¥|EUR|USD|JPY)?\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+)\s*(?:€|\$|¥|EUR|USD|JPY|円)?$/i);
    if (m && m[1] && m[3]) {
      const desc = m[1].replace(/[:\-–]+$/, "").trim();
      if (/^(total|subtotal|vat|tax|iban|bic|due|date|invoice|from|to|seller|buyer)/i.test(desc)) continue;
      const qty = m[2] ? Number(m[2]) : 1;
      const rawPrice = m[3].includes(",") && !m[3].includes(".")
        ? m[3].replace(",", ".")
        : m[3].replace(/,(?=\d{3})/g, "");
      const price = Number(rawPrice);
      if (Number.isFinite(price) && price > 0) {
        items.push({ description: desc.slice(0, 80), quantity: qty > 0 ? qty : 1, unitPrice: price, taxRate: defaultTax });
      }
    }
  }

  if (items.length === 0) {
    items.push({
      description: mode === "japan-invoice" ? "システム開発・コンサルティング業務" : "Consulting & Implementation Services",
      quantity: 1,
      unitPrice: currency === "JPY" ? 150000 : 1200,
      taxRate: defaultTax,
    });
  }

  return {
    mode,
    currency,
    invoiceNumber: invNumMatch ? invNumMatch[0].replace(/\s+/g, "").toUpperCase() : `DC-${today.replace(/-/g, "").slice(2)}-01`,
    issueDate: today,
    dueDate: due,
    sellerName: mode === "japan-invoice" ? "株式会社ドッククラフトリー" : "Nordic Craft Studio GmbH",
    sellerAddress: mode === "japan-invoice" ? "東京都渋谷区神南 1-12-8" : "Torstraße 114, 10119 Berlin, Germany",
    sellerVatId: vatMatches[0]?.replace(/\s+/g, "") || (mode === "eu-einvoice" ? "DE298441203" : ""),
    buyerName: mode === "japan-invoice" ? "山田商事株式会社 御中" : "Alpine Retail Partners AG",
    buyerAddress: mode === "japan-invoice" ? "大阪府中央区本町 2-4-1" : "Maximilianstraße 22, 80539 München, Germany",
    buyerVatId: vatMatches[1]?.replace(/\s+/g, "") || "",
    iban: ibanMatch ? ibanMatch[0].replace(/\s+/g, "") : "DE89370400440532013000",
    bic: "COBADEFFXXX",
    japanRegNumber: jpRegMatch ? jpRegMatch[0] : "T1234567890123",
    incoterms: /\b(CIF|FOB|DDP|EXW|DAP)\b/i.exec(rawText)?.[1]?.toUpperCase() || "FOB",
    paymentNote: isKleinunternehmer
      ? "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet."
      : "Payment due within 14 days without deduction.",
    items,
    source: "smart-local",
  };
}

export async function POST(request: Request) {
  try {
    const burst = await checkApiRateLimit(request, { scope: "ai_extract_min", limit: 6, windowSec: 60 });
    if (!burst.allowed) {
      return rateLimitErrorResponse(burst, "Too many AI extraction requests. Please wait a moment and try again.");
    }
    const daily = await checkApiRateLimit(request, { scope: "ai_extract_day", limit: 20, windowSec: 86400 });
    if (!daily.allowed) {
      return rateLimitErrorResponse(daily, "Daily AI extraction limit reached. Classic Manual Mode remains unlimited.");
    }

    const body = (await request.json().catch(() => ({}))) as ExtractRequest;
    const rawText = (body.rawText || "").trim().slice(0, 6000);
    const validImageDataUrl =
      typeof body.imageDataUrl === "string" &&
      body.imageDataUrl.length <= 2_400_000 &&
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(body.imageDataUrl)
        ? body.imageDataUrl
        : undefined;
    if (!rawText && !validImageDataUrl) {
      return NextResponse.json({ error: "Please paste an email/quote or upload an invoice image." }, { status: 400 });
    }

    const fallback = deterministicExtract(rawText || "Invoice uploaded via image", body.modeHint);
    const env = (await getCfEnv()) as Record<string, string | undefined>;
    const grsKey = (env.GRSAI_API_KEY || process.env.GRSAI_API_KEY || "").trim();
    if (!grsKey) {
      return NextResponse.json(fallback);
    }

    const base = (env.GRSAI_BASE_URL || process.env.GRSAI_BASE_URL || "https://grsaiapi.com").trim().replace(/\/$/, "");
    const systemPrompt = `You are a multilingual B2B accounting parser with multimodal OCR vision for EU EN 16931 (ZUGFeRD/XRechnung/Factur-X), Swiss QR-Bill, Japan Qualified Invoices, and Export Commercial Invoices.
Extract EVERY field from the user's pasted email/quote or uploaded invoice image and return ONLY valid JSON (no markdown fences):
{
  "mode": "eu-einvoice" | "japan-invoice" | "commercial-export" | "receipt-payslip",
  "currency": "EUR" | "USD" | "JPY" | "GBP",
  "invoiceNumber": string,
  "issueDate": "YYYY-MM-DD",
  "dueDate": "YYYY-MM-DD",
  "sellerName": string,
  "sellerAddress": string,
  "sellerVatId": string,
  "buyerName": string,
  "buyerAddress": string,
  "buyerVatId": string,
  "iban": string,
  "bic": string,
  "japanRegNumber": string,
  "incoterms": string,
  "paymentNote": string,
  "items": [{ "description": string, "quantity": number, "unitPrice": number, "taxRate": number }]
}`;

    const userContent: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }> =
      validImageDataUrl
        ? [
            {
              type: "text",
              text: rawText
                ? `Extract structured invoice fields from this image and note: ${rawText}`
                : "Extract all structured invoice fields (seller, buyer, VAT IDs, IBAN, invoice number, dates, and line items) from this invoice image.",
            },
            { type: "image_url", image_url: { url: validImageDataUrl } },
          ]
        : rawText;

    for (const model of ["gemini-2.5-flash", "gemini-3.5-flash", "gpt-5.6-sol"]) {
      try {
        const res = await fetch(`${base}/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${grsKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userContent },
            ],
            max_tokens: 1100,
            temperature: 0.1,
          }),
          signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) continue;
        const data = (await res.json().catch(() => ({}))) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data?.choices?.[0]?.message?.content?.trim();
        if (!content) continue;
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) continue;
        const parsed = JSON.parse(jsonMatch[0]) as Partial<ExtractedInvoice>;

        const validModes = new Set(["eu-einvoice", "japan-invoice", "commercial-export", "receipt-payslip"]);
        const validCurrencies = new Set(["EUR", "USD", "JPY", "GBP"]);
        const parsedItems = Array.isArray(parsed.items)
          ? parsed.items
              .filter((x) => x && typeof x.description === "string" && Number(x.unitPrice) > 0)
              .map((x) => ({
                description: String(x.description).slice(0, 120),
                quantity: Math.max(0.01, Number(x.quantity) || 1),
                unitPrice: Number(x.unitPrice) || 0,
                taxRate: Math.max(0, Math.min(30, Number(x.taxRate) || 0)),
              }))
          : [];

        return NextResponse.json({
          mode: validModes.has(parsed.mode || "") ? parsed.mode! : fallback.mode,
          currency: validCurrencies.has(parsed.currency || "") ? parsed.currency! : fallback.currency,
          invoiceNumber: parsed.invoiceNumber || fallback.invoiceNumber,
          issueDate: parsed.issueDate || fallback.issueDate,
          dueDate: parsed.dueDate || fallback.dueDate,
          sellerName: parsed.sellerName || fallback.sellerName,
          sellerAddress: parsed.sellerAddress || fallback.sellerAddress,
          sellerVatId: typeof parsed.sellerVatId === "string" ? parsed.sellerVatId : fallback.sellerVatId,
          buyerName: parsed.buyerName || fallback.buyerName,
          buyerAddress: parsed.buyerAddress || fallback.buyerAddress,
          buyerVatId: typeof parsed.buyerVatId === "string" ? parsed.buyerVatId : fallback.buyerVatId,
          iban: typeof parsed.iban === "string" ? parsed.iban : fallback.iban,
          bic: typeof parsed.bic === "string" ? parsed.bic : fallback.bic,
          japanRegNumber: typeof parsed.japanRegNumber === "string" ? parsed.japanRegNumber : fallback.japanRegNumber,
          incoterms: typeof parsed.incoterms === "string" ? parsed.incoterms : fallback.incoterms,
          paymentNote: typeof parsed.paymentNote === "string" ? parsed.paymentNote : fallback.paymentNote,
          items: parsedItems.length > 0 ? parsedItems : fallback.items,
          source: "ai",
        } satisfies ExtractedInvoice);
      } catch {
        continue;
      }
    }

    return NextResponse.json(fallback);
  } catch {
    return NextResponse.json({ error: "Invoice extraction failed." }, { status: 500 });
  }
}
