export type EuProfile = "zugferd" | "xrechnung" | "factur-x";

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitCode: string;
  unitPrice: number;
  taxRate: number;
  hsCode?: string;
  netWeightKg?: number;
  grossWeightKg?: number;
  cartons?: number;
}

export interface DocumentPayload {
  mode: "eu-einvoice" | "validator" | "japan-invoice" | "commercial-export" | "receipt-payslip";
  euProfile: EuProfile;
  docTitle: string;
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  currency: string;
  buyerReference: string; // Leitweg-ID or PO reference (BT-10)
  sellerName: string;
  sellerAddress: string;
  sellerCity: string;
  sellerPostal: string;
  sellerCountry: string;
  sellerVatId: string;
  sellerEmail: string;
  buyerName: string;
  buyerAddress: string;
  buyerCity: string;
  buyerPostal: string;
  buyerCountry: string;
  buyerVatId: string;
  iban: string;
  bic: string;
  bankName: string;
  paymentNote: string;
  // Japan Qualified Invoice fields
  japanRegNumber: string; // T + 13 digits
  japanDocType: "invoice" | "receipt";
  // Commercial / Export fields
  incoterm: "FOB" | "CIF" | "DDP" | "EXW" | "DAP";
  portOfLoading: string;
  portOfDischarge: string;
  countryOfOrigin: string;
  // Receipt / Payslip fields
  payslipMode: "receipt" | "payslip";
  employeeId: string;
  payPeriod: string;
  deductions: { id: string; label: string; amount: number }[];
  // Shared
  items: InvoiceLineItem[];
  notes: string;
  smallBusinessExempt?: boolean; // §19 UStG Kleinunternehmer
  reverseCharge?: boolean;
}

export interface ComputedTotals {
  netTotal: number;
  taxTotal: number;
  grossTotal: number;
  taxBreakdown: { rate: number; basis: number; tax: number }[];
  deductionsTotal: number;
  netPay: number;
  totalNetWeightKg: number;
  totalGrossWeightKg: number;
  totalCartons: number;
}

export function round2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

export function computeTotals(doc: DocumentPayload): ComputedTotals {
  const byRate = new Map<number, number>();
  let netTotal = 0;
  let totalNetWeightKg = 0;
  let totalGrossWeightKg = 0;
  let totalCartons = 0;

  for (const item of doc.items) {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    const lineNet = round2(qty * price);
    netTotal = round2(netTotal + lineNet);

    const effectiveRate = doc.smallBusinessExempt || doc.reverseCharge ? 0 : Number(item.taxRate) || 0;
    byRate.set(effectiveRate, round2((byRate.get(effectiveRate) || 0) + lineNet));

    totalNetWeightKg = round2(totalNetWeightKg + (Number(item.netWeightKg) || 0));
    totalGrossWeightKg = round2(totalGrossWeightKg + (Number(item.grossWeightKg) || 0));
    totalCartons += Math.max(0, Math.floor(Number(item.cartons) || 0));
  }

  const taxBreakdown = Array.from(byRate.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([rate, basis]) => ({
      rate,
      basis: round2(basis),
      tax: round2((basis * rate) / 100),
    }));

  const taxTotal = round2(taxBreakdown.reduce((sum, t) => sum + t.tax, 0));
  const grossTotal = round2(netTotal + taxTotal);
  const deductionsTotal = round2(
    (doc.deductions || []).reduce((sum, d) => sum + (Number(d.amount) || 0), 0)
  );
  const netPay = round2(grossTotal - deductionsTotal);

  return {
    netTotal,
    taxTotal,
    grossTotal,
    taxBreakdown,
    deductionsTotal,
    netPay,
    totalNetWeightKg,
    totalGrossWeightKg,
    totalCartons,
  };
}

function escapeXml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toYyyymmdd(isoDate: string): string {
  const digits = (isoDate || "").replace(/[^0-9]/g, "");
  if (digits.length >= 8) return digits.slice(0, 8);
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export function getGuidelineUrn(profile: EuProfile): string {
  if (profile === "xrechnung") {
    return "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0";
  }
  if (profile === "factur-x") {
    return "urn:cen.eu:en16931:2017";
  }
  return "urn:cen.eu:en16931:2017";
}

export function generateEn16931CiiXml(doc: DocumentPayload): string {
  const totals = computeTotals(doc);
  const issueDate102 = toYyyymmdd(doc.issueDate);
  const dueDate102 = toYyyymmdd(doc.dueDate);
  const guidelineUrn = getGuidelineUrn(doc.euProfile);
  const currency = (doc.currency || "EUR").toUpperCase().slice(0, 3);
  const sellerCountry = (doc.sellerCountry || "DE").toUpperCase().slice(0, 2);
  const buyerCountry = (doc.buyerCountry || "DE").toUpperCase().slice(0, 2);

  const lineXml = doc.items
    .map((item, idx) => {
      const lineNet = round2((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0));
      const rate = doc.smallBusinessExempt || doc.reverseCharge ? 0 : Number(item.taxRate) || 0;
      const taxCat = doc.reverseCharge ? "AE" : doc.smallBusinessExempt || rate === 0 ? "E" : "S";
      return `    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>${idx + 1}</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>${escapeXml(item.description || `Item ${idx + 1}`)}</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount>${round2(item.unitPrice).toFixed(2)}</ram:ChargeAmount>
        </ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="${escapeXml(item.unitCode || "C62")}">${Number(item.quantity || 0).toFixed(2)}</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>${taxCat}</ram:CategoryCode>
          <ram:RateApplicablePercent>${rate.toFixed(2)}</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${lineNet.toFixed(2)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`;
    })
    .join("\n");

  const taxSummaryXml = totals.taxBreakdown
    .map((bucket) => {
      const taxCat = doc.reverseCharge ? "AE" : doc.smallBusinessExempt || bucket.rate === 0 ? "E" : "S";
      const exemptReason = doc.reverseCharge
        ? "\n        <ram:ExemptionReason>VAT reverse charge according to EU VAT Directive Art. 196</ram:ExemptionReason>\n        <ram:ExemptionReasonCode>VATEX-EU-AE</ram:ExemptionReasonCode>"
        : doc.smallBusinessExempt
        ? "\n        <ram:ExemptionReason>Kleinunternehmerregelung gem. § 19 UStG</ram:ExemptionReason>\n        <ram:ExemptionReasonCode>VATEX-EU-E</ram:ExemptionReasonCode>"
        : "";
      return `      <ram:ApplicableTradeTax>
        <ram:CalculatedAmount>${bucket.tax.toFixed(2)}</ram:CalculatedAmount>
        <ram:TypeCode>VAT</ram:TypeCode>${exemptReason}
        <ram:BasisAmount>${bucket.basis.toFixed(2)}</ram:BasisAmount>
        <ram:CategoryCode>${taxCat}</ram:CategoryCode>
        <ram:RateApplicablePercent>${bucket.rate.toFixed(2)}</ram:RateApplicablePercent>
      </ram:ApplicableTradeTax>`;
    })
    .join("\n");

  const cleanIban = (doc.iban || "").replace(/\s+/g, "").toUpperCase();
  const cleanBic = (doc.bic || "").replace(/\s+/g, "").toUpperCase();

  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100"
  xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:BusinessProcessSpecifiedDocumentContextParameter>
      <ram:ID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</ram:ID>
    </ram:BusinessProcessSpecifiedDocumentContextParameter>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>${escapeXml(guidelineUrn)}</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(doc.invoiceNumber || "INV-2026-0001")}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${issueDate102}</udt:DateTimeString>
    </ram:IssueDateTime>${
      doc.notes
        ? `
    <ram:IncludedNote>
      <ram:Content>${escapeXml(doc.notes)}</ram:Content>
    </ram:IncludedNote>`
        : ""
    }
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
${lineXml}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:BuyerReference>${escapeXml(doc.buyerReference || doc.invoiceNumber || "REF-001")}</ram:BuyerReference>
      <ram:SellerTradeParty>
        <ram:Name>${escapeXml(doc.sellerName || "Seller")}</ram:Name>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>${escapeXml(doc.sellerPostal || "10115")}</ram:PostcodeCode>
          <ram:LineOne>${escapeXml(doc.sellerAddress || "")}</ram:LineOne>
          <ram:CityName>${escapeXml(doc.sellerCity || "")}</ram:CityName>
          <ram:CountryID>${escapeXml(sellerCountry)}</ram:CountryID>
        </ram:PostalTradeAddress>${
          doc.sellerEmail
            ? `
        <ram:URIUniversalCommunication>
          <ram:URIID schemeID="EM">${escapeXml(doc.sellerEmail)}</ram:URIID>
        </ram:URIUniversalCommunication>`
            : ""
        }${
          doc.sellerVatId
            ? `
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${escapeXml(doc.sellerVatId)}</ram:ID>
        </ram:SpecifiedTaxRegistration>`
            : ""
        }
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${escapeXml(doc.buyerName || "Buyer")}</ram:Name>
        <ram:PostalTradeAddress>
          <ram:PostcodeCode>${escapeXml(doc.buyerPostal || "20095")}</ram:PostcodeCode>
          <ram:LineOne>${escapeXml(doc.buyerAddress || "")}</ram:LineOne>
          <ram:CityName>${escapeXml(doc.buyerCity || "")}</ram:CityName>
          <ram:CountryID>${escapeXml(buyerCountry)}</ram:CountryID>
        </ram:PostalTradeAddress>${
          doc.buyerVatId
            ? `
        <ram:SpecifiedTaxRegistration>
          <ram:ID schemeID="VA">${escapeXml(doc.buyerVatId)}</ram:ID>
        </ram:SpecifiedTaxRegistration>`
            : ""
        }
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery>
      <ram:ActualDeliverySupplyChainEvent>
        <ram:OccurrenceDateTime>
          <udt:DateTimeString format="102">${issueDate102}</udt:DateTimeString>
        </ram:OccurrenceDateTime>
      </ram:ActualDeliverySupplyChainEvent>
    </ram:ApplicableHeaderTradeDelivery>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:PaymentReference>${escapeXml(doc.paymentNote || doc.invoiceNumber)}</ram:PaymentReference>
      <ram:InvoiceCurrencyCode>${escapeXml(currency)}</ram:InvoiceCurrencyCode>${
        cleanIban
          ? `
      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>58</ram:TypeCode>
        <ram:PayeePartyCreditorFinancialAccount>
          <ram:IBANID>${escapeXml(cleanIban)}</ram:IBANID>
        </ram:PayeePartyCreditorFinancialAccount>${
          cleanBic
            ? `
        <ram:PayeeSpecifiedCreditorFinancialInstitution>
          <ram:BICID>${escapeXml(cleanBic)}</ram:BICID>
        </ram:PayeeSpecifiedCreditorFinancialInstitution>`
            : ""
        }
      </ram:SpecifiedTradeSettlementPaymentMeans>`
          : ""
      }
${taxSummaryXml}
      <ram:SpecifiedTradePaymentTerms>
        <ram:DueDateDateTime>
          <udt:DateTimeString format="102">${dueDate102}</udt:DateTimeString>
        </ram:DueDateDateTime>
      </ram:SpecifiedTradePaymentTerms>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${totals.netTotal.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${totals.netTotal.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${escapeXml(currency)}">${totals.taxTotal.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${totals.grossTotal.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${totals.grossTotal.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
}

// ---------- EN 16931 XML / PDF Validator & Reader ----------

export interface ValidationCheck {
  btCode: string;
  label: string;
  status: "pass" | "warn" | "fail";
  value: string;
  detail: string;
}

export interface ParsedEInvoiceSummary {
  format: "CII (ZUGFeRD / Factur-X / XRechnung)" | "UBL 2.1 (EN 16931)" | "Unknown XML";
  guideline: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  sellerName: string;
  sellerVat: string;
  buyerName: string;
  buyerVat: string;
  lineCount: number;
  lineSum: number;
  declaredNet: number;
  declaredTax: number;
  declaredGross: number;
  checks: ValidationCheck[];
  passCount: number;
  failCount: number;
  warnCount: number;
  extractedXml?: string;
}

function extractTag(xml: string, localName: string): string {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${localName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${localName}>`, "i");
  const match = xml.match(re);
  return match ? match[1].trim() : "";
}

function extractBlock(xml: string, localName: string): string {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${localName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${localName}>`, "i");
  const match = xml.match(re);
  return match ? match[1] : "";
}

function extractAllTags(xml: string, localName: string): string[] {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${localName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${localName}>`, "gi");
  const results: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    results.push(m[1].trim());
  }
  return results;
}

export function extractXmlFromPdfBytes(bytes: Uint8Array): string | null {
  const text = new TextDecoder("latin1").decode(bytes);
  const startPatterns = [
    "<rsm:CrossIndustryInvoice",
    "<CrossIndustryInvoice",
    "<ubl:Invoice",
    "<Invoice ",
  ];
  const endPatterns = [
    "</rsm:CrossIndustryInvoice>",
    "</CrossIndustryInvoice>",
    "</ubl:Invoice>",
    "</Invoice>",
  ];

  for (let i = 0; i < startPatterns.length; i++) {
    const startIdx = text.indexOf(startPatterns[i]);
    if (startIdx !== -1) {
      const endIdx = text.indexOf(endPatterns[i], startIdx);
      if (endIdx !== -1) {
        const xmlStart = Math.max(0, text.lastIndexOf("<?xml", startIdx));
        const actualStart = xmlStart !== -1 && startIdx - xmlStart < 120 ? xmlStart : startIdx;
        return text.slice(actualStart, endIdx + endPatterns[i].length);
      }
    }
  }
  return null;
}

export function validateEn16931Xml(rawXml: string): ParsedEInvoiceSummary {
  const xml = (rawXml || "").trim();
  const isCii = /CrossIndustryInvoice/i.test(xml);
  const isUbl = /<(?:ubl:)?Invoice[\s>]/i.test(xml);

  const format: ParsedEInvoiceSummary["format"] = isCii
    ? "CII (ZUGFeRD / Factur-X / XRechnung)"
    : isUbl
    ? "UBL 2.1 (EN 16931)"
    : "Unknown XML";

  const guideline = isCii
    ? extractTag(extractBlock(xml, "GuidelineSpecifiedDocumentContextParameter"), "ID")
    : extractTag(xml, "CustomizationID");

  const exchangedDoc = isCii ? extractBlock(xml, "ExchangedDocument") : xml;
  const invoiceNumber = extractTag(exchangedDoc, "ID");
  const issueDate = isCii
    ? extractTag(extractBlock(exchangedDoc, "IssueDateTime"), "DateTimeString")
    : extractTag(xml, "IssueDate");

  const settlement = isCii ? extractBlock(xml, "ApplicableHeaderTradeSettlement") : xml;
  const dueDate = isCii
    ? extractTag(extractBlock(settlement, "DueDateDateTime"), "DateTimeString")
    : extractTag(xml, "DueDate");
  const currency = isCii
    ? extractTag(settlement, "InvoiceCurrencyCode")
    : extractTag(xml, "DocumentCurrencyCode");

  const sellerBlock = isCii
    ? extractBlock(xml, "SellerTradeParty")
    : extractBlock(xml, "AccountingSupplierParty");
  const buyerBlock = isCii
    ? extractBlock(xml, "BuyerTradeParty")
    : extractBlock(xml, "AccountingCustomerParty");

  const sellerName = extractTag(sellerBlock, "Name") || extractTag(sellerBlock, "RegistrationName");
  const sellerVat = isCii
    ? extractTag(extractBlock(sellerBlock, "SpecifiedTaxRegistration"), "ID")
    : extractTag(sellerBlock, "CompanyID");

  const buyerName = extractTag(buyerBlock, "Name") || extractTag(buyerBlock, "RegistrationName");
  const buyerVat = isCii
    ? extractTag(extractBlock(buyerBlock, "SpecifiedTaxRegistration"), "ID")
    : extractTag(buyerBlock, "CompanyID");

  const lineBlocks = isCii
    ? extractAllTags(xml, "IncludedSupplyChainTradeLineItem")
    : extractAllTags(xml, "InvoiceLine");

  let lineSum = 0;
  for (const lb of lineBlocks) {
    const amt = parseFloat(extractTag(lb, "LineTotalAmount") || extractTag(lb, "LineExtensionAmount") || "0");
    if (Number.isFinite(amt)) lineSum = round2(lineSum + amt);
  }

  const monetary = isCii
    ? extractBlock(settlement, "SpecifiedTradeSettlementHeaderMonetarySummation")
    : extractBlock(xml, "LegalMonetaryTotal");

  const declaredNet = round2(
    parseFloat(
      extractTag(monetary, "TaxBasisTotalAmount") ||
        extractTag(monetary, "LineTotalAmount") ||
        extractTag(monetary, "TaxExclusiveAmount") ||
        "0"
    )
  );
  const declaredTax = round2(
    parseFloat(extractTag(monetary, "TaxTotalAmount") || extractTag(xml, "TaxAmount") || "0")
  );
  const declaredGross = round2(
    parseFloat(
      extractTag(monetary, "GrandTotalAmount") ||
        extractTag(monetary, "PayableAmount") ||
        extractTag(monetary, "TaxInclusiveAmount") ||
        "0"
    )
  );

  const checks: ValidationCheck[] = [
    {
      btCode: "BT-24",
      label: "EN 16931 Profile / Guideline URN",
      status: guideline.includes("en16931") ? "pass" : guideline ? "warn" : "fail",
      value: guideline || "Missing",
      detail: guideline.includes("en16931")
        ? "Valid EN 16931 / XRechnung / Factur-X specification URN detected."
        : "Expected urn:cen.eu:en16931:2017 or compliant profile identifier.",
    },
    {
      btCode: "BT-1",
      label: "Invoice Number",
      status: invoiceNumber ? "pass" : "fail",
      value: invoiceNumber || "Missing",
      detail: invoiceNumber ? "Unique invoice identifier present." : "Mandatory BT-1 invoice identifier is missing.",
    },
    {
      btCode: "BT-2",
      label: "Issue Date",
      status: /^\d{8}$/.test(issueDate) || /^\d{4}-\d{2}-\d{2}$/.test(issueDate) ? "pass" : "fail",
      value: issueDate || "Missing",
      detail: issueDate ? "Formatted issue date verified." : "Mandatory BT-2 issue date (YYYYMMDD or YYYY-MM-DD) missing.",
    },
    {
      btCode: "BT-5",
      label: "Invoice Currency Code",
      status: /^[A-Z]{3}$/.test(currency) ? "pass" : "fail",
      value: currency || "Missing",
      detail: /^[A-Z]{3}$/.test(currency) ? "ISO 4217 3-letter currency code valid." : "Missing valid ISO 4217 currency code.",
    },
    {
      btCode: "BT-9",
      label: "Payment Due Date",
      status: dueDate ? "pass" : "warn",
      value: dueDate || "Not specified",
      detail: dueDate ? "Due date present in payment terms." : "Recommended for B2B payment terms & SEPA automation.",
    },
    {
      btCode: "BT-27 / BT-31",
      label: "Seller Name & VAT ID",
      status: sellerName && sellerVat ? "pass" : sellerName ? "warn" : "fail",
      value: [sellerName, sellerVat].filter(Boolean).join(" · ") || "Missing",
      detail:
        sellerName && sellerVat
          ? "Seller legal name and VAT registration present."
          : sellerName
          ? "Seller name present; VAT ID omitted (valid only for VAT-exempt small businesses)."
          : "Mandatory seller party name missing.",
    },
    {
      btCode: "BT-44 / BT-48",
      label: "Buyer Name & VAT ID",
      status: buyerName ? "pass" : "fail",
      value: [buyerName, buyerVat].filter(Boolean).join(" · ") || "Missing",
      detail: buyerName ? "Buyer party identified." : "Mandatory buyer party name missing.",
    },
    {
      btCode: "BG-25 / BT-106",
      label: "Line Items Sum Reconciliation",
      status:
        lineBlocks.length > 0 && Math.abs(lineSum - declaredNet) < 0.02
          ? "pass"
          : lineBlocks.length === 0
          ? "fail"
          : "fail",
      value: `${lineBlocks.length} lines · Sum ${lineSum.toFixed(2)} vs Net ${declaredNet.toFixed(2)}`,
      detail:
        lineBlocks.length > 0 && Math.abs(lineSum - declaredNet) < 0.02
          ? "Line item net total matches header TaxBasisTotalAmount."
          : "Line items missing or sum does not match header net total.",
    },
    {
      btCode: "BT-109 / BT-110 / BT-112",
      label: "Tax & Grand Total Arithmetic",
      status: Math.abs(round2(declaredNet + declaredTax) - declaredGross) < 0.02 && declaredGross > 0 ? "pass" : "fail",
      value: `${declaredNet.toFixed(2)} + ${declaredTax.toFixed(2)} = ${declaredGross.toFixed(2)} ${currency}`,
      detail:
        Math.abs(round2(declaredNet + declaredTax) - declaredGross) < 0.02
          ? "Net + Tax equals GrandTotalAmount within €0.01 tolerance."
          : "Arithmetic mismatch between TaxBasisTotalAmount, TaxTotalAmount, and GrandTotalAmount.",
    },
  ];

  const passCount = checks.filter((c) => c.status === "pass").length;
  const failCount = checks.filter((c) => c.status === "fail").length;
  const warnCount = checks.filter((c) => c.status === "warn").length;

  return {
    format,
    guideline,
    invoiceNumber,
    issueDate,
    dueDate,
    currency,
    sellerName,
    sellerVat,
    buyerName,
    buyerVat,
    lineCount: lineBlocks.length,
    lineSum,
    declaredNet,
    declaredTax,
    declaredGross,
    checks,
    passCount,
    failCount,
    warnCount,
    extractedXml: xml,
  };
}
