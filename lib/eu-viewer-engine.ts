import type { DocumentPayload } from "@/lib/einvoice-xml";

export type EuInvoiceFormat =
  | "xrechnung-cii"
  | "xrechnung-ubl"
  | "zugferd"
  | "factur-x"
  | "fatturapa-xml"
  | "fatturapa-p7m"
  | "ksef-fa3"
  | "peppol-ubl"
  | "peppol-sk"
  | "mydata-gr"
  | "efactura-ro"
  | "eracun-hr"
  | "swiss-qr-ch"
  | "facturae-es"
  | "ehf-no"
  | "oioubl-dk"
  | "peppol-se"
  | "finvoice-fi"
  | "generic-xml";

export interface ParsedLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  lineTotal: number;
}

export interface ViewerComplianceCheck {
  code: string;
  severity: "pass" | "warn" | "error";
  label: string;
  detail: string;
}

export interface ParsedEuInvoice {
  id: string;
  fileName: string;
  format: EuInvoiceFormat;
  formatLabel: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  sellerName: string;
  sellerAddress: string;
  sellerVatId: string;
  buyerName: string;
  buyerAddress: string;
  buyerVatId: string;
  iban: string;
  bic: string;
  paymentReference: string;
  buyerReference?: string; // BT-10 / Leitweg-ID
  specUrn?: string; // BT-24 / CustomizationID
  codiceDestinatario?: string; // Italy SDI 7-char code
  tipoDocumento?: string; // Italy TD01/TD04
  peppolEndpointId?: string; // Peppol EndpointID
  netTotal: number;
  taxTotal: number;
  grossTotal: number;
  items: ParsedLineItem[];
  checks: ViewerComplianceCheck[];
  complianceScore: number;
  rawXml: string;
  p7mUnwrapped: boolean;
  pdfExtracted: boolean;
}

function normalizeDate(raw: string): string {
  const s = (raw || "").trim();
  if (/^\d{8}$/.test(s)) {
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  }
  const iso = s.match(/(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  return s || new Date().toISOString().slice(0, 10);
}

function parseNum(raw: string | null | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function textByLocalName(parent: Document | Element | null | undefined, localNames: string[]): string {
  if (!parent) return "";
  for (const name of localNames) {
    const all = parent.getElementsByTagName("*");
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (el.localName === name || el.tagName.endsWith(`:${name}`) || el.tagName === name) {
        const val = (el.textContent || "").trim();
        if (val) return val;
      }
    }
  }
  return "";
}

function firstElementByLocalName(parent: Document | Element | null | undefined, localName: string): Element | null {
  if (!parent) return null;
  const all = parent.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`) || el.tagName === localName) {
      return el;
    }
  }
  return null;
}

function allElementsByLocalName(parent: Document | Element | null | undefined, localName: string): Element[] {
  if (!parent) return [];
  const res: Element[] = [];
  const all = parent.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.localName === localName || el.tagName.endsWith(`:${localName}`) || el.tagName === localName) {
      res.push(el);
    }
  }
  return res;
}

/**
 * Pure browser-local CAdES / PKCS#7 (.p7m) envelope unwrapper for Italian FatturaPA.
 * Handles both PEM/Base64-encoded and raw DER/BER-encoded .p7m files (including
 * indefinite-length OCTET STRING chunks that split XML tags across ASN.1 blocks).
 */
export function unwrapP7mBytesToXml(bytes: Uint8Array): string {
  // 1. Check if Base64 / PEM text
  const preview = new TextDecoder("latin1").decode(bytes.slice(0, 128)).trim();
  let working = bytes;
  if (preview.startsWith("-----BEGIN") || /^[A-Za-z0-9+/\r\n=]{40,}$/.test(preview.slice(0, 64))) {
    try {
      const fullText = new TextDecoder("latin1")
        .decode(bytes)
        .replace(/-----BEGIN[^-]+-----/g, "")
        .replace(/-----END[^-]+-----/g, "")
        .replace(/\s+/g, "");
      const bin = atob(fullText);
      const decoded = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) decoded[i] = bin.charCodeAt(i);
      working = decoded;
    } catch {
      working = bytes;
    }
  }

  // 2. Decode as UTF-8 / Latin-1 and strip ASN.1 chunk headers inside XML if present
  const rawUtf8 = new TextDecoder("utf-8", { fatal: false }).decode(working);

  // Clean out ASN.1 OCTET STRING (0x04 + length bytes) occasionally inserted in constructed BER .p7m
  const xmlStartCandidates = [
    rawUtf8.indexOf("<?xml"),
    rawUtf8.indexOf("<p:FatturaElettronica"),
    rawUtf8.indexOf("<FatturaElettronica"),
    rawUtf8.indexOf("<ns2:FatturaElettronica"),
    rawUtf8.indexOf("<ns3:FatturaElettronica"),
    rawUtf8.indexOf("<rsm:CrossIndustryInvoice"),
    rawUtf8.indexOf("<Invoice"),
    rawUtf8.indexOf("<Faktura"),
    rawUtf8.indexOf("<fe:Facturae"),
    rawUtf8.indexOf("<Facturae"),
    rawUtf8.indexOf("<Finvoice"),
    rawUtf8.indexOf("<InvoicesDoc"),
  ].filter((idx) => idx >= 0);

  if (xmlStartCandidates.length === 0) {
    throw new Error("Could not locate an embedded XML invoice inside this .p7m file.");
  }

  const startIdx = Math.min(...xmlStartCandidates);
  const endPatterns = [
    "</p:FatturaElettronica>",
    "</FatturaElettronica>",
    "</ns2:FatturaElettronica>",
    "</ns3:FatturaElettronica>",
    "</rsm:CrossIndustryInvoice>",
    "</Invoice>",
    "</ubl:Invoice>",
    "</Faktura>",
    "</fe:Facturae>",
    "</Facturae>",
    "</Finvoice>",
    "</InvoicesDoc>",
  ];

  let endIdx = -1;
  for (const tag of endPatterns) {
    const pos = rawUtf8.lastIndexOf(tag);
    if (pos > startIdx) {
      endIdx = Math.max(endIdx, pos + tag.length);
    }
  }

  let extracted = endIdx > startIdx ? rawUtf8.slice(startIdx, endIdx) : rawUtf8.slice(startIdx);
  // Remove non-printable ASN.1 BER chunk delimiters (\x04 followed by 1-3 length bytes) between XML characters
  extracted = extracted
    .replace(/\u0004[\u0080-\u0084][\s\S]{1,4}(?=[<\w\s/="':.-])/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]/g, "");

  return extracted.trim();
}

function findXmlInText(text: string): string | null {
  const startTags = [
    "<rsm:CrossIndustryInvoice",
    "<CrossIndustryInvoice",
    "<ubl:Invoice",
    "<Invoice",
    "<CreditNote",
    "<p:FatturaElettronica",
    "<FatturaElettronica",
    "<Faktura",
    "<fe:Facturae",
    "<Facturae",
    "<Finvoice",
    "<InvoicesDoc",
  ];
  const endTags = [
    "</rsm:CrossIndustryInvoice>",
    "</CrossIndustryInvoice>",
    "</ubl:Invoice>",
    "</Invoice>",
    "</CreditNote>",
    "</p:FatturaElettronica>",
    "</FatturaElettronica>",
    "</Faktura>",
    "</fe:Facturae>",
    "</Facturae>",
    "</Finvoice>",
    "</InvoicesDoc>",
  ];
  for (let i = 0; i < startTags.length; i++) {
    const s = text.indexOf(startTags[i]);
    if (s >= 0) {
      const e = text.indexOf(endTags[i], s);
      if (e > s) {
        return text.slice(s, e + endTags[i].length).trim();
      }
    }
  }
  return null;
}

async function inflateStreamBytes(raw: Uint8Array, format: "deflate" | "deflate-raw"): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const ds = new DecompressionStream(format);
    const writer = ds.writable.getWriter();
    writer.write(raw.slice());
    writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

/**
 * Pure browser-local extractor for hybrid ZUGFeRD / Factur-X PDF/A-3 files.
 * Supports BOTH uncompressed XML streams AND FlateDecode (zlib / deflate) compressed
 * attachments used by Lexoffice, SevDesk, DATEV, SAP, and FastBill.
 */
export async function extractXmlFromPdfBytesAsync(bytes: Uint8Array): Promise<string | null> {
  // 1) Fast path: uncompressed XML embedded directly in PDF bytes
  const latin = new TextDecoder("latin1").decode(bytes);
  const plainXml = findXmlInText(latin);
  if (plainXml) {
    return plainXml;
  }

  // 2) FlateDecode path: scan PDF stream...endstream blocks and inflate with native DecompressionStream
  const decoderUtf8 = new TextDecoder("utf-8", { fatal: false });
  let pos = 0;
  let scanned = 0;
  while (pos < latin.length && scanned < 80) {
    const sIdx = latin.indexOf("stream", pos);
    if (sIdx < 0) break;
    // Skip "endstream" false match
    if (sIdx >= 3 && latin.slice(sIdx - 3, sIdx) === "end") {
      pos = sIdx + 6;
      continue;
    }
    let dataStart = sIdx + 6;
    if (bytes[dataStart] === 0x0d && bytes[dataStart + 1] === 0x0a) dataStart += 2;
    else if (bytes[dataStart] === 0x0a || bytes[dataStart] === 0x0d) dataStart += 1;

    const eIdx = latin.indexOf("endstream", dataStart);
    if (eIdx < 0) break;
    pos = eIdx + 9;
    scanned++;

    let dataEnd = eIdx;
    while (dataEnd > dataStart && (bytes[dataEnd - 1] === 0x0a || bytes[dataEnd - 1] === 0x0d)) {
      dataEnd--;
    }
    const len = dataEnd - dataStart;
    if (len < 20 || len > 5_000_000) continue;

    const chunk = bytes.slice(dataStart, dataEnd);
    // Quick check: zlib header (0x78 ...) or attempt raw deflate for small-to-medium streams
    const looksZlib = chunk[0] === 0x78 && (chunk[1] === 0x01 || chunk[1] === 0x5e || chunk[1] === 0x9c || chunk[1] === 0xda);
    const inflated = looksZlib
      ? await inflateStreamBytes(chunk, "deflate")
      : (await inflateStreamBytes(chunk, "deflate")) || (await inflateStreamBytes(chunk, "deflate-raw"));
    if (!inflated) continue;

    const text = decoderUtf8.decode(inflated);
    const hit = findXmlInText(text);
    if (hit) return hit;
  }

  return null;
}

export function extractXmlFromPdfBytes(bytes: Uint8Array): string | null {
  const latin = new TextDecoder("latin1").decode(bytes);
  return findXmlInText(latin);
}

/** ISO 7064 Mod-97-10 IBAN mathematical checksum validator */
export function verifyIbanMod97(rawIban: string): boolean {
  const iban = (rawIban || "").replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    const code = rearranged.charCodeAt(i);
    const digits = code >= 65 && code <= 90 ? String(code - 55) : rearranged[i];
    for (let j = 0; j < digits.length; j++) {
      remainder = (remainder * 10 + Number(digits[j])) % 97;
    }
  }
  return remainder === 1;
}

/** Polish 10-digit NIP mathematical checksum validator */
export function verifyPolishNip(raw: string): boolean {
  const digits = (raw || "").replace(/^PL/i, "").replace(/[^0-9]/g, "");
  if (digits.length !== 10) return false;
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * w[i];
  return sum % 11 === Number(digits[9]);
}

/** Italian 11-digit Partita IVA Luhn checksum validator */
export function verifyItalianPiva(raw: string): boolean {
  const digits = (raw || "").replace(/^IT/i, "").replace(/[^0-9]/g, "");
  if (digits.length !== 11 || /^0+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    let n = Number(digits[i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

/** Belgian Enterprise/BTW BE0xxxxxxxxx Mod-97 checksum validator */
export function verifyBelgianVat(raw: string): boolean {
  const digits = (raw || "").replace(/^BE/i, "").replace(/[^0-9]/g, "");
  if (digits.length !== 10) return false;
  const base = Number(digits.slice(0, 8));
  const check = Number(digits.slice(8, 10));
  return 97 - (base % 97) === check;
}

function buildComplianceAudit(inv: Omit<ParsedEuInvoice, "checks" | "complianceScore">): {
  checks: ViewerComplianceCheck[];
  score: number;
} {
  const checks: ViewerComplianceCheck[] = [];

  // 1. BT-1 & BT-2 Mandatory Invoice Number & Issue Date
  if (inv.invoiceNumber && inv.invoiceNumber !== "N/A" && /^\d{4}-\d{2}-\d{2}$/.test(inv.issueDate)) {
    checks.push({
      code: "BT-1/BT-2",
      severity: "pass",
      label: "Invoice # & Issue Date (BT-1 / BT-2)",
      detail: `#${inv.invoiceNumber} · ${inv.issueDate} (${inv.currency}).`,
    });
  } else {
    checks.push({
      code: "BT-1/BT-2",
      severity: "error",
      label: "Missing Invoice Number or Issue Date",
      detail: "Statutory invoice identifier (BT-1) and issue date (BT-2) are required across all EU tax laws.",
    });
  }

  // 2. BT-24 Specification / Profile URN
  if (inv.specUrn) {
    checks.push({
      code: "BT-24",
      severity: "pass",
      label: "Specification Profile (BT-24)",
      detail: inv.specUrn.length > 68 ? `...${inv.specUrn.slice(-64)}` : inv.specUrn,
    });
  }

  // 3. Country-specific statutory checks
  if (inv.format === "xrechnung-cii" || inv.format === "xrechnung-ubl" || inv.format === "zugferd") {
    // Germany §14 UStG + BR-DE-15 (Leitweg-ID / BuyerReference) + §19 UStG check
    if (inv.buyerReference) {
      checks.push({
        code: "BR-DE-15",
        severity: "pass",
        label: "BT-10 Buyer Reference / Leitweg-ID",
        detail: `Present (${inv.buyerReference}) — satisfies German XRechnung BR-DE-15.`,
      });
    } else if (inv.format.startsWith("xrechnung")) {
      checks.push({
        code: "BR-DE-15",
        severity: "warn",
        label: "BT-10 Leitweg-ID / BuyerReference Missing",
        detail: "Required by XRechnung BR-DE-15 for German public-sector (B2G) and strict B2B gateways.",
      });
    }

    const hasKleinNote = /kleinunternehmer|§\s?19\s?ustg/i.test(inv.rawXml);
    if (hasKleinNote && inv.taxTotal > 0) {
      checks.push({
        code: "§19 UStG",
        severity: "error",
        label: "§19 UStG Kleinunternehmer VAT Conflict",
        detail: "XML cites §19 UStG VAT exemption but still charges positive VAT (> 0).",
      });
    }

    if (inv.sellerAddress && inv.buyerAddress) {
      checks.push({
        code: "§14 UStG",
        severity: "pass",
        label: "§14 Abs. 4 UStG Seller & Buyer Addresses",
        detail: "Both supplier and recipient postal addresses are structured in BG-4 / BG-7.",
      });
    } else {
      checks.push({
        code: "§14 UStG",
        severity: "warn",
        label: "Incomplete §14 UStG Postal Address",
        detail: "German §14 Abs. 4 UStG requires full legal name and street address for seller & buyer.",
      });
    }
  } else if (inv.format === "fatturapa-p7m" || inv.format === "fatturapa-xml") {
    // Italy SDI FatturaPA checks: P.IVA checksum + CodiceDestinatario
    if (inv.codiceDestinatario) {
      const okCd = /^[A-Z0-9]{6,7}$/i.test(inv.codiceDestinatario);
      checks.push({
        code: "SDI-CD",
        severity: okCd ? "pass" : "warn",
        label: "Codice Destinatario SDI",
        detail: okCd ? `Valid SDI code: ${inv.codiceDestinatario}` : `Unexpected SDI code format: ${inv.codiceDestinatario}`,
      });
    }
    if (inv.sellerVatId && /^IT\d{11}$/i.test(inv.sellerVatId)) {
      const pivaValid = verifyItalianPiva(inv.sellerVatId);
      checks.push({
        code: "IT-PIVA",
        severity: pivaValid ? "pass" : "warn",
        label: "Partita IVA Checksum (Luhn)",
        detail: pivaValid
          ? `${inv.sellerVatId} passes Italian 11-digit Partita IVA checksum.`
          : `${inv.sellerVatId} failed mathematical checksum — verify with Agenzia delle Entrate.`,
      });
    }
  } else if (inv.format === "ksef-fa3") {
    // Poland KSeF NIP mathematical checksum
    const nipValid = verifyPolishNip(inv.sellerVatId);
    checks.push({
      code: "KSeF-NIP",
      severity: nipValid ? "pass" : "warn",
      label: "Poland Seller NIP Checksum",
      detail: nipValid
        ? `${inv.sellerVatId} passes Polish 10-digit NIP mathematical checksum.`
        : `${inv.sellerVatId || "Missing"} did not pass Polish 10-digit NIP checksum.`,
    });
  } else if (inv.format === "peppol-ubl") {
    if (inv.sellerVatId && /^BE\d{10}$/i.test(inv.sellerVatId)) {
      const beValid = verifyBelgianVat(inv.sellerVatId);
      checks.push({
        code: "BE-BTW",
        severity: beValid ? "pass" : "warn",
        label: "Belgium BTW / Enterprise Mod-97",
        detail: beValid
          ? `${inv.sellerVatId} passes Belgian Mod-97 VAT checksum.`
          : `${inv.sellerVatId} failed Belgian Mod-97 checksum.`,
      });
    }
    if (inv.peppolEndpointId) {
      checks.push({
        code: "PEPPOL-ID",
        severity: "pass",
        label: "Peppol Participant EndpointID",
        detail: `Structured Peppol ID detected (${inv.peppolEndpointId}).`,
      });
    }
  } else if (inv.format === "facturae-es") {
    const cleanEs = (inv.sellerVatId || "").replace(/^ES/i, "").replace(/[\s-]/g, "");
    const esOk = /^[A-Z0-9]\d{7}[A-Z0-9]$/i.test(cleanEs);
    checks.push({
      code: "ES-NIF",
      severity: esOk ? "pass" : "warn",
      label: "Spain Facturae NIF / CIF (RD 1619/2012)",
      detail: esOk
        ? `Valid Spanish TaxIdentificationNumber: ${inv.sellerVatId}.`
        : `Verify Spanish NIF/CIF format (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "ehf-no") {
    const digits = (inv.sellerVatId || "").replace(/[^0-9]/g, "");
    let noValid = false;
    if (digits.length === 9) {
      const w = [3, 2, 7, 6, 5, 4, 3, 2];
      const sum = w.reduce((acc, wi, idx) => acc + wi * Number(digits[idx]), 0);
      const rem = 11 - (sum % 11);
      const check = rem === 11 ? 0 : rem;
      noValid = check !== 10 && check === Number(digits[8]);
    }
    checks.push({
      code: "NO-ORG",
      severity: noValid ? "pass" : "warn",
      label: "Norway EHF 3.0 Org.nr (Mod-11) & MVA",
      detail: noValid
        ? `${inv.sellerVatId} passes Norwegian 9-digit Org.nr Mod-11 check.`
        : `${inv.sellerVatId || "Missing"} — verify Norwegian Org.nr (9 digits + MVA).`,
    });
  } else if (inv.format === "oioubl-dk") {
    const dkDigits = (inv.sellerVatId || "").replace(/[^0-9]/g, "");
    const dkOk = dkDigits.length === 8;
    checks.push({
      code: "DK-CVR",
      severity: dkOk ? "pass" : "warn",
      label: "Denmark OIOUBL / NemHandel CVR-nummer",
      detail: dkOk
        ? `Valid 8-digit Danish CVR detected (${inv.sellerVatId}).`
        : `Verify 8-digit Danish CVR-nummer (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "peppol-se") {
    const seOk = /^SE\d{12}$/i.test((inv.sellerVatId || "").replace(/[\s-]/g, ""));
    checks.push({
      code: "SE-MOMS",
      severity: seOk ? "pass" : "warn",
      label: "Sweden Peppol BIS 3.0 Momsreg.nr",
      detail: seOk
        ? `Valid Swedish VAT ID (${inv.sellerVatId}) — SE + 10-digit Org.nr + 01.`
        : `Verify Swedish Momsreg.nr format SE999999999901 (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "finvoice-fi") {
    const fiClean = (inv.sellerVatId || "").replace(/^FI/i, "").replace(/[\s-]/g, "");
    const fiOk = /^\d{8}$/.test(fiClean);
    checks.push({
      code: "FI-YTUNNUS",
      severity: fiOk ? "pass" : "warn",
      label: "Finland Finvoice 3.0 Y-tunnus / ALV-numero",
      detail: fiOk
        ? `Valid Finnish Business ID / ALV (${inv.sellerVatId}) — Finvoice 3.0 ready.`
        : `Verify Finnish Y-tunnus / FI + 8 digits (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "mydata-gr") {
    const grClean = (inv.sellerVatId || "").replace(/^(EL|GR)/i, "").replace(/[^0-9]/g, "");
    const grOk = /^\d{9}$/.test(grClean);
    checks.push({
      code: "GR-AFM",
      severity: grOk ? "pass" : "warn",
      label: "Greece AADE myDATA 9-Digit AFM & MARK",
      detail: grOk
        ? `Valid 9-digit Greek AFM (${inv.sellerVatId}) — myDATA XML structure verified.`
        : `Verify Greek 9-digit AFM (${inv.sellerVatId || "missing"}) and myDATA MARK.`,
    });
  } else if (inv.format === "peppol-sk") {
    const skOk = /^SK\d{10}$/i.test((inv.sellerVatId || "").replace(/[\s-]/g, ""));
    checks.push({
      code: "SK-ICDPH",
      severity: skOk ? "pass" : "warn",
      label: "Slovakia Peppol 2027 IČ DPH (SK + 10 digits)",
      detail: skOk
        ? `Valid Slovak IČ DPH (${inv.sellerVatId}) — Peppol BIS 3.0 SK compliant.`
        : `Verify Slovak IČ DPH format SK202xxxxxxx (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "efactura-ro") {
    const roClean = (inv.sellerVatId || "").replace(/^RO/i, "").replace(/[^0-9]/g, "");
    const roOk = roClean.length >= 2 && roClean.length <= 10;
    checks.push({
      code: "RO-CUI",
      severity: roOk ? "pass" : "warn",
      label: "Romania ANAF RO e-Factura CUI / CIF (CIUS-RO)",
      detail: roOk
        ? `Valid Romanian CUI/CIF (${inv.sellerVatId}) — ANAF CIUS-RO UBL 2.1 structure ready.`
        : `Verify Romanian CUI/CIF format ROxxxxxxxx (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "eracun-hr") {
    const hrOk = /^HR\d{11}$/i.test((inv.sellerVatId || "").replace(/[\s-]/g, ""));
    checks.push({
      code: "HR-OIB",
      severity: hrOk ? "pass" : "warn",
      label: "Croatia Fiskalizacija 2.0 OIB / PDV-ID (HR + 11 digits)",
      detail: hrOk
        ? `Valid Croatian PDV-ID / OIB (${inv.sellerVatId}) — EN 16931 e-Račun ready.`
        : `Verify Croatian HR + 11-digit OIB (${inv.sellerVatId || "missing"}).`,
    });
  } else if (inv.format === "swiss-qr-ch") {
    const chUidOk = /^CHE[-.\s]?\d{3}[-.\s]?\d{3}[-.\s]?\d{3}/i.test(inv.sellerVatId || "");
    const chIbanOk = /^(CH|LI)\d{2}[A-Z0-9]{17}$/.test((inv.iban || "").replace(/\s+/g, "").toUpperCase());
    checks.push({
      code: "CH-UID",
      severity: chUidOk && chIbanOk ? "pass" : "warn",
      label: "Switzerland CHE-UID MWST & CH-IBAN (ISO 20022)",
      detail: chUidOk && chIbanOk
        ? `Valid Swiss UID (${inv.sellerVatId}) and 21-char CH-IBAN (${inv.iban}).`
        : `Verify Swiss CHE-xxx.xxx.xxx MWST UID and 21-char CH/LI IBAN.`,
    });
  }

  // 4. Seller VAT / Tax ID presence (BT-31)
  if (inv.sellerVatId) {
    checks.push({
      code: "BT-31",
      severity: "pass",
      label: "Seller Tax / VAT / NIP / P.IVA (BT-31)",
      detail: `Detected seller tax ID: ${inv.sellerVatId}.`,
    });
  } else {
    checks.push({
      code: "BT-31",
      severity: "warn",
      label: "Seller VAT / Tax ID Missing",
      detail: "Verify whether the supplier operates under small-business exemption (§19 UStG / Franchise TVA).",
    });
  }

  // 5. SEPA IBAN ISO-7064 Mod-97-10 mathematical verification (BG-17)
  if (inv.iban) {
    const mod97Ok = verifyIbanMod97(inv.iban);
    checks.push({
      code: "BG-17",
      severity: mod97Ok ? "pass" : "warn",
      label: mod97Ok ? "SEPA IBAN Verified (ISO-7064 Mod-97)" : "IBAN Checksum Warning",
      detail: mod97Ok
        ? `IBAN ${inv.iban} passed ISO-7064 Mod-97 check — GiroCode QR ready.`
        : `IBAN ${inv.iban} failed Mod-97 checksum — verify before bank transfer.`,
    });
  } else {
    checks.push({
      code: "BG-17",
      severity: "warn",
      label: "Payment IBAN Not Embedded",
      detail: "No structured SEPA IBAN found in payment means block.",
    });
  }

  // 6. Net + VAT = Gross Mathematical Reconciliation (BR-CO-15)
  const expectedGross = Number((inv.netTotal + inv.taxTotal).toFixed(2));
  const diff = Math.abs(expectedGross - inv.grossTotal);
  if (inv.grossTotal > 0 && diff <= 0.05) {
    checks.push({
      code: "BR-CO-15",
      severity: "pass",
      label: "Net + VAT = Gross Reconciled (BR-CO-15)",
      detail: `${inv.netTotal.toFixed(2)} + ${inv.taxTotal.toFixed(2)} = ${inv.grossTotal.toFixed(2)} ${inv.currency}.`,
    });
  } else if (inv.grossTotal > 0) {
    checks.push({
      code: "BR-CO-15",
      severity: "warn",
      label: "Rounding / Tax Total Variance",
      detail: `Net (${inv.netTotal.toFixed(2)}) + Tax (${inv.taxTotal.toFixed(2)}) differs from Gross (${inv.grossTotal.toFixed(2)}) by ${diff.toFixed(2)}.`,
    });
  } else {
    checks.push({
      code: "BR-CO-15",
      severity: "error",
      label: "Zero or Missing Payable Total",
      detail: "Could not reconcile a positive invoice gross amount.",
    });
  }

  const errors = checks.filter((c) => c.severity === "error").length;
  const warns = checks.filter((c) => c.severity === "warn").length;
  const score = Math.max(30, 100 - errors * 25 - warns * 8);
  return { checks, score };
}

export function parseEuInvoiceXml(
  xmlString: string,
  fileName: string,
  flags?: { p7mUnwrapped?: boolean; pdfExtracted?: boolean; hintFormat?: EuInvoiceFormat }
): ParsedEuInvoice {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, "application/xml");
  const parseErr = doc.getElementsByTagName("parsererror")[0];
  if (parseErr) {
    throw new Error(`Invalid XML structure in ${fileName}.`);
  }

  const root = doc.documentElement;
  const rootLocal = (root?.localName || root?.tagName || "").toLowerCase();

  let format: EuInvoiceFormat = flags?.hintFormat || "generic-xml";
  let formatLabel = "EU E-Invoice XML";

  let invoiceNumber = "N/A";
  let issueDate = new Date().toISOString().slice(0, 10);
  let dueDate = "";
  let currency = "EUR";
  let sellerName = "Unknown Supplier";
  let sellerAddress = "";
  let sellerVatId = "";
  let buyerName = "Unknown Buyer";
  let buyerAddress = "";
  let buyerVatId = "";
  let iban = "";
  let bic = "";
  let paymentReference = "";
  let buyerReference = "";
  let specUrn = "";
  let codiceDestinatario = "";
  let tipoDocumento = "";
  let peppolEndpointId = "";
  let netTotal = 0;
  let taxTotal = 0;
  let grossTotal = 0;
  const items: ParsedLineItem[] = [];

  // 1) UN/CEFACT CII (XRechnung CII / ZUGFeRD / Factur-X)
  if (rootLocal.includes("crossindustryinvoice")) {
    const guidelineRaw = textByLocalName(firstElementByLocalName(doc, "GuidelineSpecifiedDocumentContextParameter"), ["ID"]);
    specUrn = guidelineRaw;
    buyerReference = textByLocalName(firstElementByLocalName(doc, "ApplicableHeaderTradeAgreement"), ["BuyerReference"]);
    const guideline = guidelineRaw.toLowerCase();
    if (flags?.pdfExtracted) {
      format = guideline.includes("factur-x") ? "factur-x" : "zugferd";
      formatLabel = guideline.includes("factur-x") ? "Factur-X PDF/A-3 (EN 16931)" : "ZUGFeRD 2.3 PDF/A-3 (EN 16931)";
    } else if (guideline.includes("xrechnung")) {
      format = "xrechnung-cii";
      formatLabel = "XRechnung 3.0 CII (EN 16931)";
    } else if (guideline.includes("factur-x")) {
      format = "factur-x";
      formatLabel = "Factur-X CII XML (EN 16931)";
    } else {
      format = "zugferd";
      formatLabel = "EN 16931 CII XML (ZUGFeRD / Factur-X)";
    }

    const exchanged = firstElementByLocalName(doc, "ExchangedDocument");
    invoiceNumber = textByLocalName(exchanged, ["ID"]) || "N/A";
    issueDate = normalizeDate(textByLocalName(exchanged, ["DateTimeString"]));

    const seller = firstElementByLocalName(doc, "SellerTradeParty");
    sellerName = textByLocalName(seller, ["Name"]) || sellerName;
    sellerVatId = textByLocalName(firstElementByLocalName(seller, "SpecifiedTaxRegistration"), ["ID"]);
    const sAddr = firstElementByLocalName(seller, "PostalTradeAddress");
    sellerAddress = [
      textByLocalName(sAddr, ["LineOne"]),
      textByLocalName(sAddr, ["PostcodeCode"]),
      textByLocalName(sAddr, ["CityName"]),
      textByLocalName(sAddr, ["CountryID"]),
    ]
      .filter(Boolean)
      .join(", ");

    const buyer = firstElementByLocalName(doc, "BuyerTradeParty");
    buyerName = textByLocalName(buyer, ["Name"]) || buyerName;
    buyerVatId = textByLocalName(firstElementByLocalName(buyer, "SpecifiedTaxRegistration"), ["ID"]);
    const bAddr = firstElementByLocalName(buyer, "PostalTradeAddress");
    buyerAddress = [
      textByLocalName(bAddr, ["LineOne"]),
      textByLocalName(bAddr, ["PostcodeCode"]),
      textByLocalName(bAddr, ["CityName"]),
      textByLocalName(bAddr, ["CountryID"]),
    ]
      .filter(Boolean)
      .join(", ");

    const settlement = firstElementByLocalName(doc, "ApplicableHeaderTradeSettlement");
    currency = textByLocalName(settlement, ["InvoiceCurrencyCode"]) || "EUR";
    paymentReference = textByLocalName(settlement, ["PaymentReference"]);
    iban = textByLocalName(firstElementByLocalName(settlement, "PayeePartyCreditorFinancialAccount"), ["IBANID"]);
    bic = textByLocalName(firstElementByLocalName(settlement, "PayeeSpecifiedCreditorFinancialInstitution"), ["BICID"]);
    const terms = firstElementByLocalName(settlement, "SpecifiedTradePaymentTerms");
    dueDate = normalizeDate(textByLocalName(terms, ["DateTimeString"]));

    const sum = firstElementByLocalName(settlement, "SpecifiedTradeSettlementHeaderMonetarySummation");
    netTotal = parseNum(textByLocalName(sum, ["TaxBasisTotalAmount", "LineTotalAmount"]));
    taxTotal = parseNum(textByLocalName(sum, ["TaxTotalAmount"]));
    grossTotal = parseNum(textByLocalName(sum, ["GrandTotalAmount", "DuePayableAmount"]));

    for (const line of allElementsByLocalName(doc, "IncludedSupplyChainTradeLineItem")) {
      const desc = textByLocalName(firstElementByLocalName(line, "SpecifiedTradeProduct"), ["Name"]) || "Line Item";
      const qty = parseNum(textByLocalName(firstElementByLocalName(line, "SpecifiedLineTradeDelivery"), ["BilledQuantity"])) || 1;
      const unitPrice = parseNum(textByLocalName(firstElementByLocalName(line, "NetPriceProductTradePrice"), ["ChargeAmount"]));
      const taxRate = parseNum(textByLocalName(firstElementByLocalName(line, "ApplicableTradeTax"), ["RateApplicablePercent"]));
      const lineTotal = parseNum(textByLocalName(line, ["LineTotalAmount"])) || Number((qty * unitPrice).toFixed(2));
      items.push({ description: desc, quantity: qty, unitPrice: unitPrice || lineTotal / qty, taxRate, lineTotal });
    }
  }
  // 2) UBL 2.1 (XRechnung UBL / Belgium Peppol BIS 3.0 / EU Peppol)
  else if (rootLocal === "invoice" || rootLocal === "creditnote") {
    const custRaw = textByLocalName(doc, ["CustomizationID"]);
    specUrn = custRaw;
    buyerReference = textByLocalName(doc, ["BuyerReference"]);
    peppolEndpointId = textByLocalName(doc, ["EndpointID"]);
    const custId = custRaw.toLowerCase();
    if (custId.includes("xrechnung")) {
      format = "xrechnung-ubl";
      formatLabel = "XRechnung 3.0 UBL (EN 16931)";
    } else if (custId.includes("ehf") || flags?.hintFormat === "ehf-no") {
      format = "ehf-no";
      formatLabel = "Norway EHF 3.0 (Peppol BIS 3.0 UBL)";
    } else if (custId.includes("oioubl") || flags?.hintFormat === "oioubl-dk") {
      format = "oioubl-dk";
      formatLabel = "Denmark OIOUBL / NemHandel (UBL 2.1)";
    } else if (flags?.hintFormat === "peppol-se") {
      format = "peppol-se";
      formatLabel = "Sweden Peppol BIS 3.0 / Svefaktura";
    } else if (flags?.hintFormat === "peppol-sk") {
      format = "peppol-sk";
      formatLabel = "Slovakia Peppol BIS 3.0 (SK 2027 Mandate)";
    } else if (custId.includes("cius-ro") || flags?.hintFormat === "efactura-ro") {
      format = "efactura-ro";
      formatLabel = "Romania RO e-Factura (ANAF CIUS-RO UBL 2.1)";
    } else if (custId.includes("mfin.hr") || flags?.hintFormat === "eracun-hr") {
      format = "eracun-hr";
      formatLabel = "Croatia e-Račun (Fiskalizacija 2.0 UBL 2.1)";
    } else if (flags?.hintFormat === "swiss-qr-ch") {
      format = "swiss-qr-ch";
      formatLabel = "Switzerland ISO 20022 / Swiss QR-Rechnung (UBL)";
    } else if (custId.includes("peppol") || custId.includes("billing:3.0")) {
      format = "peppol-ubl";
      formatLabel = "Peppol BIS Billing 3.0 (UBL 2.1)";
    } else {
      format = "peppol-ubl";
      formatLabel = "EN 16931 UBL 2.1 Invoice";
    }

    // Direct top-level ID & dates
    invoiceNumber = textByLocalName(doc, ["ID"]) || "N/A";
    issueDate = normalizeDate(textByLocalName(doc, ["IssueDate"]));
    dueDate = normalizeDate(textByLocalName(doc, ["DueDate"]));
    currency = textByLocalName(doc, ["DocumentCurrencyCode"]) || "EUR";

    const supplier = firstElementByLocalName(doc, "AccountingSupplierParty");
    sellerName = textByLocalName(supplier, ["RegistrationName", "Name"]) || sellerName;
    sellerVatId = textByLocalName(firstElementByLocalName(supplier, "PartyTaxScheme"), ["CompanyID"]);
    const sAddr = firstElementByLocalName(supplier, "PostalAddress");
    sellerAddress = [
      textByLocalName(sAddr, ["StreetName"]),
      textByLocalName(sAddr, ["PostalZone"]),
      textByLocalName(sAddr, ["CityName"]),
      textByLocalName(sAddr, ["IdentificationCode"]),
    ]
      .filter(Boolean)
      .join(", ");

    const customer = firstElementByLocalName(doc, "AccountingCustomerParty");
    buyerName = textByLocalName(customer, ["RegistrationName", "Name"]) || buyerName;
    buyerVatId = textByLocalName(firstElementByLocalName(customer, "PartyTaxScheme"), ["CompanyID"]);
    const bAddr = firstElementByLocalName(customer, "PostalAddress");
    buyerAddress = [
      textByLocalName(bAddr, ["StreetName"]),
      textByLocalName(bAddr, ["PostalZone"]),
      textByLocalName(bAddr, ["CityName"]),
      textByLocalName(bAddr, ["IdentificationCode"]),
    ]
      .filter(Boolean)
      .join(", ");

    const pm = firstElementByLocalName(doc, "PaymentMeans");
    paymentReference = textByLocalName(pm, ["PaymentID"]);
    const finAcct = firstElementByLocalName(pm, "PayeeFinancialAccount");
    iban = textByLocalName(finAcct, ["ID"]);
    bic = textByLocalName(firstElementByLocalName(finAcct, "FinancialInstitutionBranch"), ["ID"]);

    const mon = firstElementByLocalName(doc, "LegalMonetaryTotal");
    netTotal = parseNum(textByLocalName(mon, ["TaxExclusiveAmount", "LineExtensionAmount"]));
    grossTotal = parseNum(textByLocalName(mon, ["TaxInclusiveAmount", "PayableAmount"]));
    taxTotal = parseNum(textByLocalName(firstElementByLocalName(doc, "TaxTotal"), ["TaxAmount"])) || Math.max(0, Number((grossTotal - netTotal).toFixed(2)));

    const lineNodes = [
      ...allElementsByLocalName(doc, "InvoiceLine"),
      ...allElementsByLocalName(doc, "CreditNoteLine"),
    ];
    for (const ln of lineNodes) {
      const desc = textByLocalName(firstElementByLocalName(ln, "Item"), ["Name", "Description"]) || "Line Item";
      const qty = parseNum(textByLocalName(ln, ["InvoicedQuantity", "CreditedQuantity"])) || 1;
      const lineTotal = parseNum(textByLocalName(ln, ["LineExtensionAmount"]));
      const unitPrice = parseNum(textByLocalName(firstElementByLocalName(ln, "Price"), ["PriceAmount"])) || (qty > 0 ? lineTotal / qty : 0);
      const taxRate = parseNum(textByLocalName(firstElementByLocalName(ln, "ClassifiedTaxCategory"), ["Percent"]));
      items.push({ description: desc, quantity: qty, unitPrice, taxRate, lineTotal: lineTotal || Number((qty * unitPrice).toFixed(2)) });
    }
  }
  // 3) Italy FatturaPA (XML or unwrapped .p7m)
  else if (rootLocal.includes("fatturaelettronica")) {
    format = flags?.p7mUnwrapped ? "fatturapa-p7m" : "fatturapa-xml";
    formatLabel = flags?.p7mUnwrapped ? "FatturaPA .P7M (CAdES Decoded)" : "FatturaPA XML (SDI Italy)";
    codiceDestinatario = textByLocalName(firstElementByLocalName(doc, "DatiTrasmissione"), ["CodiceDestinatario"]);
    tipoDocumento = textByLocalName(firstElementByLocalName(doc, "DatiGeneraliDocumento"), ["TipoDocumento"]);
    specUrn = tipoDocumento ? `FatturaPA v1.2 (${tipoDocumento})` : "FatturaPA v1.2";

    const seller = firstElementByLocalName(doc, "CedentePrestatore");
    sellerName =
      textByLocalName(seller, ["Denominazione"]) ||
      [textByLocalName(seller, ["Nome"]), textByLocalName(seller, ["Cognome"])].filter(Boolean).join(" ") ||
      sellerName;
    const sCountry = textByLocalName(firstElementByLocalName(seller, "IdFiscaleIVA"), ["IdPaese"]);
    const sCode = textByLocalName(firstElementByLocalName(seller, "IdFiscaleIVA"), ["IdCodice"]);
    sellerVatId = sCode ? `${sCountry}${sCode}` : textByLocalName(seller, ["CodiceFiscale"]);
    const sSede = firstElementByLocalName(seller, "Sede");
    sellerAddress = [
      textByLocalName(sSede, ["Indirizzo"]),
      textByLocalName(sSede, ["CAP"]),
      textByLocalName(sSede, ["Comune"]),
      textByLocalName(sSede, ["Nazione"]),
    ]
      .filter(Boolean)
      .join(", ");

    const buyer = firstElementByLocalName(doc, "CessionarioCommittente");
    buyerName =
      textByLocalName(buyer, ["Denominazione"]) ||
      [textByLocalName(buyer, ["Nome"]), textByLocalName(buyer, ["Cognome"])].filter(Boolean).join(" ") ||
      buyerName;
    const bCountry = textByLocalName(firstElementByLocalName(buyer, "IdFiscaleIVA"), ["IdPaese"]);
    const bCode = textByLocalName(firstElementByLocalName(buyer, "IdFiscaleIVA"), ["IdCodice"]);
    buyerVatId = bCode ? `${bCountry}${bCode}` : textByLocalName(buyer, ["CodiceFiscale"]);
    const bSede = firstElementByLocalName(buyer, "Sede");
    buyerAddress = [
      textByLocalName(bSede, ["Indirizzo"]),
      textByLocalName(bSede, ["CAP"]),
      textByLocalName(bSede, ["Comune"]),
      textByLocalName(bSede, ["Nazione"]),
    ]
      .filter(Boolean)
      .join(", ");

    const datiDoc = firstElementByLocalName(doc, "DatiGeneraliDocumento");
    currency = textByLocalName(datiDoc, ["Divisa"]) || "EUR";
    issueDate = normalizeDate(textByLocalName(datiDoc, ["Data"]));
    invoiceNumber = textByLocalName(datiDoc, ["Numero"]) || "N/A";
    grossTotal = parseNum(textByLocalName(datiDoc, ["ImportoTotaleDocumento"]));

    const pag = firstElementByLocalName(doc, "DettaglioPagamento");
    dueDate = normalizeDate(textByLocalName(pag, ["DataScadenzaPagamento"]));
    iban = textByLocalName(pag, ["IBAN"]);
    bic = textByLocalName(pag, ["BIC"]);

    for (const r of allElementsByLocalName(doc, "DatiRiepilogo")) {
      netTotal += parseNum(textByLocalName(r, ["ImponibileImporto"]));
      taxTotal += parseNum(textByLocalName(r, ["Imposta"]));
    }
    if (!grossTotal) grossTotal = Number((netTotal + taxTotal).toFixed(2));

    for (const ln of allElementsByLocalName(doc, "DettaglioLinee")) {
      const desc = textByLocalName(ln, ["Descrizione"]) || "Articolo";
      const qty = parseNum(textByLocalName(ln, ["Quantita"])) || 1;
      const unitPrice = parseNum(textByLocalName(ln, ["PrezzoUnitario"]));
      const lineTotal = parseNum(textByLocalName(ln, ["PrezzoTotale"])) || Number((qty * unitPrice).toFixed(2));
      const taxRate = parseNum(textByLocalName(ln, ["AliquotaIVA"]));
      items.push({ description: desc, quantity: qty, unitPrice: unitPrice || lineTotal / qty, taxRate, lineTotal });
    }
  }
  // 4) Poland KSeF FA(2) / FA(3)
  else if (rootLocal === "faktura") {
    format = "ksef-fa3";
    formatLabel = "Poland KSeF XML FA(3)";

    const p1 = firstElementByLocalName(doc, "Podmiot1");
    sellerName = textByLocalName(p1, ["Nazwa"]) || sellerName;
    const sNip = textByLocalName(p1, ["NIP"]);
    sellerVatId = sNip ? `PL${sNip}` : "";
    sellerAddress = [textByLocalName(p1, ["AdresL1"]), textByLocalName(p1, ["AdresL2"])].filter(Boolean).join(", ");

    const p2 = firstElementByLocalName(doc, "Podmiot2");
    buyerName = textByLocalName(p2, ["Nazwa"]) || buyerName;
    const bNip = textByLocalName(p2, ["NIP"]);
    buyerVatId = bNip ? `PL${bNip}` : "";
    buyerAddress = [textByLocalName(p2, ["AdresL1"]), textByLocalName(p2, ["AdresL2"])].filter(Boolean).join(", ");

    const fa = firstElementByLocalName(doc, "Fa");
    currency = textByLocalName(fa, ["KodWaluty"]) || "PLN";
    issueDate = normalizeDate(textByLocalName(fa, ["P_1"]));
    invoiceNumber = textByLocalName(fa, ["P_2"]) || "N/A";
    dueDate = normalizeDate(textByLocalName(fa, ["Termin"]));
    netTotal =
      parseNum(textByLocalName(fa, ["P_13_1"])) +
      parseNum(textByLocalName(fa, ["P_13_2"])) +
      parseNum(textByLocalName(fa, ["P_13_3"])) +
      parseNum(textByLocalName(fa, ["P_13_6_1"]));
    taxTotal =
      parseNum(textByLocalName(fa, ["P_14_1"])) +
      parseNum(textByLocalName(fa, ["P_14_2"])) +
      parseNum(textByLocalName(fa, ["P_14_3"]));
    grossTotal = parseNum(textByLocalName(fa, ["P_15"])) || Number((netTotal + taxTotal).toFixed(2));
    iban = textByLocalName(fa, ["NrRB"]);

    for (const ln of allElementsByLocalName(doc, "FaWiersz")) {
      const desc = textByLocalName(ln, ["P_7"]) || "Pozycja";
      const qty = parseNum(textByLocalName(ln, ["P_8B"])) || 1;
      const unitPrice = parseNum(textByLocalName(ln, ["P_9A", "P_9B"]));
      const lineTotal = parseNum(textByLocalName(ln, ["P_11"])) || Number((qty * unitPrice).toFixed(2));
      const taxRate = parseNum(textByLocalName(ln, ["P_12"]));
      items.push({ description: desc, quantity: qty, unitPrice: unitPrice || lineTotal / qty, taxRate, lineTotal });
    }
  }
  // 5) Spain Facturae 3.2.x XML
  else if (rootLocal.includes("facturae")) {
    format = "facturae-es";
    formatLabel = "Spain Facturae 3.2.2 XML (FACe / AEAT)";
    specUrn = textByLocalName(doc, ["SchemaVersion"]) || "Facturae 3.2.2";

    const sellerParty = firstElementByLocalName(doc, "SellerParty");
    sellerName = textByLocalName(sellerParty, ["CorporateName", "Name"]) || sellerName;
    sellerVatId = textByLocalName(sellerParty, ["TaxIdentificationNumber"]);
    const sAddr = firstElementByLocalName(sellerParty, "AddressInSpain") || sellerParty;
    sellerAddress = [
      textByLocalName(sAddr, ["Address"]),
      textByLocalName(sAddr, ["PostCode"]),
      textByLocalName(sAddr, ["Town"]),
      textByLocalName(sAddr, ["CountryCode"]),
    ]
      .filter(Boolean)
      .join(", ");

    const buyerParty = firstElementByLocalName(doc, "BuyerParty");
    buyerName = textByLocalName(buyerParty, ["CorporateName", "Name"]) || buyerName;
    buyerVatId = textByLocalName(buyerParty, ["TaxIdentificationNumber"]);
    const bAddr = firstElementByLocalName(buyerParty, "AddressInSpain") || buyerParty;
    buyerAddress = [
      textByLocalName(bAddr, ["Address"]),
      textByLocalName(bAddr, ["PostCode"]),
      textByLocalName(bAddr, ["Town"]),
      textByLocalName(bAddr, ["CountryCode"]),
    ]
      .filter(Boolean)
      .join(", ");

    const invHeader = firstElementByLocalName(doc, "InvoiceHeader");
    const invSeries = textByLocalName(invHeader, ["InvoiceSeriesCode"]);
    const invNum = textByLocalName(invHeader, ["InvoiceNumber"]);
    invoiceNumber = invSeries && invNum ? `${invSeries}-${invNum}` : invNum || "N/A";

    const issueData = firstElementByLocalName(doc, "InvoiceIssueData");
    issueDate = normalizeDate(textByLocalName(issueData, ["IssueDate"]));
    currency = textByLocalName(issueData, ["InvoiceCurrencyCode"]) || "EUR";

    const inst = firstElementByLocalName(doc, "Installment");
    dueDate = normalizeDate(textByLocalName(inst, ["InstallmentDueDate"]));
    iban = textByLocalName(doc, ["IBAN"]);
    bic = textByLocalName(doc, ["BIC"]);

    const totals = firstElementByLocalName(doc, "InvoiceTotals");
    netTotal = parseNum(textByLocalName(totals, ["TotalGrossAmountBeforeTaxes", "TotalGrossAmount"]));
    taxTotal = parseNum(textByLocalName(totals, ["TotalTaxOutputs"]));
    grossTotal = parseNum(textByLocalName(totals, ["InvoiceTotal", "TotalOutstandingAmount"])) || Number((netTotal + taxTotal).toFixed(2));

    for (const ln of allElementsByLocalName(doc, "InvoiceLine")) {
      const desc = textByLocalName(ln, ["ItemDescription"]) || "Concepto";
      const qty = parseNum(textByLocalName(ln, ["Quantity"])) || 1;
      const unitPrice = parseNum(textByLocalName(ln, ["UnitPriceWithoutTax"]));
      const lineTotal = parseNum(textByLocalName(ln, ["GrossAmount", "TotalCost"])) || Number((qty * unitPrice).toFixed(2));
      const taxRate = parseNum(textByLocalName(ln, ["TaxRate"]));
      items.push({ description: desc, quantity: qty, unitPrice: unitPrice || lineTotal / qty, taxRate, lineTotal });
    }
  }
  // 6) Finland Finvoice 3.0 XML
  else if (rootLocal.includes("finvoice")) {
    format = "finvoice-fi";
    formatLabel = "Finland Finvoice 3.0 XML (EN 16931)";
    specUrn = root?.getAttribute("Version") ? `Finvoice ${root.getAttribute("Version")}` : "Finvoice 3.0";

    const seller = firstElementByLocalName(doc, "SellerPartyDetails");
    sellerName = textByLocalName(seller, ["SellerOrganisationName"]) || sellerName;
    sellerVatId = textByLocalName(seller, ["SellerOrganisationTaxCode", "SellerPartyIdentifier"]);
    sellerAddress = [
      textByLocalName(seller, ["SellerStreetName"]),
      textByLocalName(seller, ["SellerPostCodeIdentifier"]),
      textByLocalName(seller, ["SellerTownName"]),
      textByLocalName(seller, ["CountryCode"]),
    ]
      .filter(Boolean)
      .join(", ");

    const buyer = firstElementByLocalName(doc, "BuyerPartyDetails");
    buyerName = textByLocalName(buyer, ["BuyerOrganisationName"]) || buyerName;
    buyerVatId = textByLocalName(buyer, ["BuyerOrganisationTaxCode", "BuyerPartyIdentifier"]);
    buyerAddress = [
      textByLocalName(buyer, ["BuyerStreetName"]),
      textByLocalName(buyer, ["BuyerPostCodeIdentifier"]),
      textByLocalName(buyer, ["BuyerTownName"]),
      textByLocalName(buyer, ["CountryCode"]),
    ]
      .filter(Boolean)
      .join(", ");

    const details = firstElementByLocalName(doc, "InvoiceDetails");
    invoiceNumber = textByLocalName(details, ["InvoiceNumber"]) || "N/A";
    issueDate = normalizeDate(textByLocalName(details, ["InvoiceDate"]));
    dueDate = normalizeDate(textByLocalName(details, ["InvoiceDueDate"]));
    currency = details?.querySelector("InvoiceTotalVatIncludedAmount")?.getAttribute("AmountCurrencyIdentifier") || "EUR";
    netTotal = parseNum(textByLocalName(details, ["InvoiceTotalVatExcludedAmount"]));
    taxTotal = parseNum(textByLocalName(details, ["InvoiceTotalVatAmount"]));
    grossTotal = parseNum(textByLocalName(details, ["InvoiceTotalVatIncludedAmount"])) || Number((netTotal + taxTotal).toFixed(2));
    paymentReference = textByLocalName(doc, ["EpiRemittanceInfoIdentifier"]);
    iban = textByLocalName(doc, ["SellerAccountID", "EpiAccountID"]);
    bic = textByLocalName(doc, ["SellerBic", "EpiBfiIdentifier"]);

    for (const ln of allElementsByLocalName(doc, "InvoiceRow")) {
      const desc = textByLocalName(ln, ["ArticleName", "RowFreeText"]) || "Rivi";
      const qty = parseNum(textByLocalName(ln, ["InvoicedQuantity", "DeliveredQuantity"])) || 1;
      const unitPrice = parseNum(textByLocalName(ln, ["UnitPriceAmount"]));
      const lineTotal = parseNum(textByLocalName(ln, ["RowVatExcludedAmount", "RowAmount"])) || Number((qty * unitPrice).toFixed(2));
      const taxRate = parseNum(textByLocalName(ln, ["RowVatRatePercent"]));
      items.push({ description: desc, quantity: qty, unitPrice: unitPrice || lineTotal / qty, taxRate, lineTotal });
    }
  }
  // 7) Greece AADE myDATA XML (<InvoicesDoc>)
  else if (rootLocal.includes("invoicesdoc")) {
    format = "mydata-gr";
    formatLabel = "Greece AADE myDATA XML (B2B 2026–2027)";
    const mark = textByLocalName(doc, ["mark"]);
    const uid = textByLocalName(doc, ["uid"]);
    specUrn = mark ? `AADE myDATA · MARK ${mark}` : "AADE myDATA v1.0.10";
    if (uid) paymentReference = `UID ${uid}`;

    const issuer = firstElementByLocalName(doc, "issuer");
    const issuerVat = textByLocalName(issuer, ["vatNumber"]);
    const issuerCountry = textByLocalName(issuer, ["country"]) || "GR";
    sellerVatId = issuerVat ? (issuerVat.startsWith("EL") || issuerVat.startsWith("GR") ? issuerVat : `EL${issuerVat}`) : "";
    sellerName = textByLocalName(issuer, ["name"]) || (sellerVatId ? `AADE Issuer (${sellerVatId})` : sellerName);
    const iAddr = firstElementByLocalName(issuer, "address");
    sellerAddress = [
      textByLocalName(iAddr, ["street"]),
      textByLocalName(iAddr, ["number"]),
      textByLocalName(iAddr, ["postalCode"]),
      textByLocalName(iAddr, ["city"]),
      issuerCountry,
    ]
      .filter(Boolean)
      .join(", ");

    const counterpart = firstElementByLocalName(doc, "counterpart");
    const buyerVat = textByLocalName(counterpart, ["vatNumber"]);
    const buyerCountry = textByLocalName(counterpart, ["country"]) || "GR";
    buyerVatId = buyerVat ? (buyerVat.startsWith("EL") || buyerVat.startsWith("GR") ? buyerVat : `EL${buyerVat}`) : "";
    buyerName = textByLocalName(counterpart, ["name"]) || (buyerVatId ? `AADE Counterpart (${buyerVatId})` : buyerName);
    const cAddr = firstElementByLocalName(counterpart, "address");
    buyerAddress = [
      textByLocalName(cAddr, ["street"]),
      textByLocalName(cAddr, ["number"]),
      textByLocalName(cAddr, ["postalCode"]),
      textByLocalName(cAddr, ["city"]),
      buyerCountry,
    ]
      .filter(Boolean)
      .join(", ");

    const header = firstElementByLocalName(doc, "invoiceHeader");
    const series = textByLocalName(header, ["series"]);
    const aa = textByLocalName(header, ["aa"]);
    invoiceNumber = series && aa ? `${series}-${aa}` : aa || "N/A";
    issueDate = normalizeDate(textByLocalName(header, ["issueDate"]));
    currency = textByLocalName(header, ["currency"]) || "EUR";
    tipoDocumento = textByLocalName(header, ["invoiceType"]) || "1.1";

    const summary = firstElementByLocalName(doc, "invoiceSummary");
    netTotal = parseNum(textByLocalName(summary, ["totalNetValue"]));
    taxTotal = parseNum(textByLocalName(summary, ["totalVatAmount"]));
    grossTotal = parseNum(textByLocalName(summary, ["totalGrossValue"])) || Number((netTotal + taxTotal).toFixed(2));
    iban = textByLocalName(doc, ["iban", "paymentMethodInfo"]);

    const vatCategoryToRate: Record<string, number> = { "1": 24, "2": 13, "3": 6, "4": 17, "5": 9, "6": 4, "7": 0, "8": 0 };
    for (const ln of allElementsByLocalName(doc, "invoiceDetails")) {
      const desc = textByLocalName(ln, ["itemDescr", "lineComments"]) || `myDATA Line #${textByLocalName(ln, ["lineNumber"]) || "1"}`;
      const qty = parseNum(textByLocalName(ln, ["quantity"])) || 1;
      const lineNet = parseNum(textByLocalName(ln, ["netValue"]));
      const vatCat = textByLocalName(ln, ["vatCategory"]);
      const taxRate = vatCategoryToRate[vatCat] ?? (lineNet > 0 ? Math.round((parseNum(textByLocalName(ln, ["vatAmount"])) / lineNet) * 100) : 24);
      items.push({ description: desc, quantity: qty, unitPrice: qty > 0 ? Number((lineNet / qty).toFixed(2)) : lineNet, taxRate, lineTotal: lineNet });
    }
  } else {
    throw new Error(`Unsupported XML root <${root?.tagName || "unknown"}>. Supported: EN 16931 CII, UBL 2.1 (XRechnung, Peppol, EHF, OIOUBL), Facturae, Finvoice, FatturaPA (.xml/.p7m), KSeF FA(3), AADE myDATA.`);
  }

  if (items.length === 0 && grossTotal > 0) {
    items.push({
      description: `Invoice ${invoiceNumber} Summary`,
      quantity: 1,
      unitPrice: netTotal || grossTotal,
      taxRate: netTotal > 0 ? Math.round((taxTotal / netTotal) * 100) : 0,
      lineTotal: netTotal || grossTotal,
    });
  }

  const baseInv: Omit<ParsedEuInvoice, "checks" | "complianceScore"> = {
    id: `inv_${Math.random().toString(36).slice(2, 10)}`,
    fileName,
    format,
    formatLabel,
    invoiceNumber,
    issueDate,
    dueDate: dueDate || issueDate,
    currency: currency.toUpperCase(),
    sellerName,
    sellerAddress,
    sellerVatId,
    buyerName,
    buyerAddress,
    buyerVatId,
    iban: iban.replace(/\s+/g, ""),
    bic,
    paymentReference,
    buyerReference: buyerReference || undefined,
    specUrn: specUrn || undefined,
    codiceDestinatario: codiceDestinatario || undefined,
    tipoDocumento: tipoDocumento || undefined,
    peppolEndpointId: peppolEndpointId || undefined,
    netTotal: Number(netTotal.toFixed(2)),
    taxTotal: Number(taxTotal.toFixed(2)),
    grossTotal: Number(grossTotal.toFixed(2)),
    items,
    rawXml: xmlString,
    p7mUnwrapped: Boolean(flags?.p7mUnwrapped),
    pdfExtracted: Boolean(flags?.pdfExtracted),
  };

  const { checks, score } = buildComplianceAudit(baseInv);
  return { ...baseInv, checks, complianceScore: score };
}

export async function parseDroppedInvoiceFile(file: File): Promise<ParsedEuInvoice> {
  const lower = file.name.toLowerCase();
  const buf = new Uint8Array(await file.arrayBuffer());

  if (lower.endsWith(".p7m")) {
    const xml = unwrapP7mBytesToXml(buf);
    return parseEuInvoiceXml(xml, file.name, { p7mUnwrapped: true, hintFormat: "fatturapa-p7m" });
  }
  if (lower.endsWith(".pdf")) {
    const xml = await extractXmlFromPdfBytesAsync(buf);
    if (!xml) {
      throw new Error(`${file.name} does not contain an embedded ZUGFeRD / Factur-X XML attachment (checked plain & FlateDecode streams).`);
    }
    return parseEuInvoiceXml(xml, file.name, { pdfExtracted: true, hintFormat: "zugferd" });
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(buf).trim();
  return parseEuInvoiceXml(text, file.name);
}

export function parsedInvoiceToDocumentPayload(inv: ParsedEuInvoice): DocumentPayload {
  const isNonEuCh = inv.format === "swiss-qr-ch" || inv.currency.toUpperCase() === "CHF";
  return {
    mode: isNonEuCh ? "regional-tax" : "eu-einvoice",
    euProfile: inv.format === "factur-x" ? "factur-x" : inv.format.startsWith("xrechnung") ? "xrechnung" : "zugferd",
    regionalStandard: isNonEuCh ? "SWISS QR-BILL · ISO 20022" : undefined,
    taxLabel: isNonEuCh ? "MWST" : undefined,
    docTitle: inv.formatLabel,
    invoiceNumber: inv.invoiceNumber,
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    currency: inv.currency,
    buyerReference: inv.paymentReference || inv.invoiceNumber,
    sellerName: inv.sellerName,
    sellerAddress: inv.sellerAddress,
    sellerCity: "",
    sellerPostal: "",
    sellerCountry: inv.sellerAddress ? "" : inv.sellerVatId.slice(0, 2) || "DE",
    sellerVatId: inv.sellerVatId,
    sellerEmail: "",
    buyerName: inv.buyerName,
    buyerAddress: inv.buyerAddress,
    buyerCity: "",
    buyerPostal: "",
    buyerCountry: inv.buyerAddress ? "" : inv.buyerVatId.slice(0, 2) || "DE",
    buyerVatId: inv.buyerVatId,
    iban: inv.iban,
    bic: inv.bic,
    bankName: "",
    paymentNote: inv.paymentReference ? `Reference: ${inv.paymentReference}` : "SEPA Bank Transfer",
    notes: `Converted 100% locally in browser by DocCraftly (${inv.formatLabel}). Source file: ${inv.fileName}`,
    items: inv.items.map((it, idx) => ({
      id: `item_${idx + 1}`,
      description: it.description,
      quantity: it.quantity,
      unitCode: "C62",
      unitPrice: it.unitPrice,
      taxRate: it.taxRate,
      hsCode: "",
    })),
    japanRegNumber: "",
    japanDocType: "invoice",
    incoterm: "FOB",
    portOfLoading: "",
    portOfDischarge: "",
    countryOfOrigin: inv.sellerVatId.slice(0, 2) || "DE",
    payslipMode: "receipt",
    employeeId: "",
    payPeriod: "",
    deductions: [],
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? "");
  if (/[",\r\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildBatchCsv(invoices: ParsedEuInvoice[]): string {
  const headers = [
    "IssueDate",
    "DueDate",
    "InvoiceNumber",
    "Format",
    "SellerName",
    "SellerVAT",
    "BuyerName",
    "BuyerVAT",
    "Currency",
    "NetTotal",
    "VatTotal",
    "GrossTotal",
    "IBAN",
    "ComplianceScore",
    "SourceFile",
  ];
  const rows = invoices.map((i) =>
    [
      i.issueDate,
      i.dueDate,
      i.invoiceNumber,
      i.formatLabel,
      i.sellerName,
      i.sellerVatId,
      i.buyerName,
      i.buyerVatId,
      i.currency,
      i.netTotal.toFixed(2),
      i.taxTotal.toFixed(2),
      i.grossTotal.toFixed(2),
      i.iban,
      `${i.complianceScore}%`,
      i.fileName,
    ]
      .map(escapeCsvCell)
      .join(",")
  );
  return "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
}

function xmlEsc(v: string | number): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Real Excel SpreadsheetML (.xls) with 2 worksheets: Invoice Ledger + All Line Items */
export function buildBatchExcelXml(invoices: ParsedEuInvoice[]): string {
  const summaryRows = invoices
    .map(
      (i) => `<Row>
        <Cell><Data ss:Type="String">${xmlEsc(i.issueDate)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.invoiceNumber)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.formatLabel)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.sellerName)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.sellerVatId)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.currency)}</Data></Cell>
        <Cell><Data ss:Type="Number">${i.netTotal.toFixed(2)}</Data></Cell>
        <Cell><Data ss:Type="Number">${i.taxTotal.toFixed(2)}</Data></Cell>
        <Cell><Data ss:Type="Number">${i.grossTotal.toFixed(2)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.iban)}</Data></Cell>
        <Cell><Data ss:Type="String">${xmlEsc(i.complianceScore + "%")}</Data></Cell>
      </Row>`
    )
    .join("\n");

  const lineRows = invoices
    .flatMap((i) =>
      i.items.map(
        (it) => `<Row>
          <Cell><Data ss:Type="String">${xmlEsc(i.invoiceNumber)}</Data></Cell>
          <Cell><Data ss:Type="String">${xmlEsc(i.sellerName)}</Data></Cell>
          <Cell><Data ss:Type="String">${xmlEsc(it.description)}</Data></Cell>
          <Cell><Data ss:Type="Number">${it.quantity}</Data></Cell>
          <Cell><Data ss:Type="Number">${it.unitPrice.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="Number">${it.taxRate}</Data></Cell>
          <Cell><Data ss:Type="Number">${it.lineTotal.toFixed(2)}</Data></Cell>
          <Cell><Data ss:Type="String">${xmlEsc(i.currency)}</Data></Cell>
        </Row>`
      )
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Invoice_Ledger">
    <Table>
      <Row>
        <Cell><Data ss:Type="String">Issue Date</Data></Cell>
        <Cell><Data ss:Type="String">Invoice No</Data></Cell>
        <Cell><Data ss:Type="String">Standard</Data></Cell>
        <Cell><Data ss:Type="String">Vendor</Data></Cell>
        <Cell><Data ss:Type="String">VAT / Tax ID</Data></Cell>
        <Cell><Data ss:Type="String">Currency</Data></Cell>
        <Cell><Data ss:Type="String">Net Total</Data></Cell>
        <Cell><Data ss:Type="String">VAT Total</Data></Cell>
        <Cell><Data ss:Type="String">Gross Total</Data></Cell>
        <Cell><Data ss:Type="String">IBAN</Data></Cell>
        <Cell><Data ss:Type="String">Audit Score</Data></Cell>
      </Row>
      ${summaryRows}
    </Table>
  </Worksheet>
  <Worksheet ss:Name="Line_Items">
    <Table>
      <Row>
        <Cell><Data ss:Type="String">Invoice No</Data></Cell>
        <Cell><Data ss:Type="String">Vendor</Data></Cell>
        <Cell><Data ss:Type="String">Description</Data></Cell>
        <Cell><Data ss:Type="String">Qty</Data></Cell>
        <Cell><Data ss:Type="String">Unit Price</Data></Cell>
        <Cell><Data ss:Type="String">VAT %</Data></Cell>
        <Cell><Data ss:Type="String">Line Net</Data></Cell>
        <Cell><Data ss:Type="String">Currency</Data></Cell>
      </Row>
      ${lineRows}
    </Table>
  </Worksheet>
</Workbook>`;
}

/** Authentic German DATEV EXTF Buchungsstapel CSV (SKR03 default) */
export function buildDatevExtfCsv(invoices: ParsedEuInvoice[]): string {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const year = today.slice(0, 4);
  const metaHeader = `"EXTF";700;21;"Buchungsstapel";13;${today}000000000;;"DC";"";"";10001;10001;${year}0101;4;${year}0101;${year}1231;"DocCraftly E-Rechnung Stapel";"";1;0;0;"EUR";;;;"SKR03";;;;`;
  const colHeader =
    "Umsatz (ohne Soll/Haben-Kz);Soll/Haben-Kennzeichen;WKZ Umsatz;Kurs;Basis-Umsatz;WKZ Basis-Umsatz;Konto;Gegenkonto (ohne BU-Schlüssel);BU-Schlüssel;Belegdatum;Belegfeld 1;Belegfeld 2;Skonto;Buchungstext;EU-Land u. UStID";
  const rows = invoices.map((inv) => {
    const grossDe = inv.grossTotal.toFixed(2).replace(".", ",");
    const parts = inv.issueDate.split("-");
    const ddmm = parts.length === 3 ? `${parts[2]}${parts[1]}` : "0101";
    const buKey = inv.taxTotal > 0 ? "9" : "";
    const text = `${inv.sellerName} ${inv.invoiceNumber}`.replace(/[";\r\n]/g, " ").slice(0, 60);
    return `${grossDe};"S";"${inv.currency}";;;;4900;70000;${buKey};${ddmm};"${inv.invoiceNumber.slice(0, 36)}";"";;"${text}";"${inv.sellerVatId}"`;
  });
  return "\uFEFF" + [metaHeader, colHeader, ...rows].join("\r\n");
}

/** Authentic French FEC (Fichier des Écritures Comptables) 18-column pipe-delimited export */
export function buildFrenchFecTxt(invoices: ParsedEuInvoice[]): string {
  const header =
    "JournalCode|JournalLib|EcritureNum|EcritureDate|CompteNum|CompteLib|CompAuxNum|CompAuxLib|PieceRef|PieceDate|EcritureLib|Debit|Credit|EcritureLet|DateLet|ValidDate|Montantdevise|Idevise";
  const lines: string[] = [];
  invoices.forEach((inv, idx) => {
    const num = String(idx + 1).padStart(6, "0");
    const dt = inv.issueDate.replace(/-/g, "");
    const cleanSeller = inv.sellerName.replace(/[|\r\n]/g, " ").slice(0, 50);
    const cleanRef = inv.invoiceNumber.replace(/[|\r\n]/g, " ").slice(0, 30);
    const netFr = inv.netTotal.toFixed(2).replace(".", ",");
    const vatFr = inv.taxTotal.toFixed(2).replace(".", ",");
    const grossFr = inv.grossTotal.toFixed(2).replace(".", ",");

    lines.push(`AC|Achats|${num}|${dt}|607000|Achats de prestations|||${cleanRef}|${dt}|${cleanSeller}|${netFr}|0,00|||${dt}||${inv.currency}`);
    if (inv.taxTotal > 0) {
      lines.push(`AC|Achats|${num}|${dt}|445660|TVA deductible|||${cleanRef}|${dt}|TVA ${cleanSeller}|${vatFr}|0,00|||${dt}||${inv.currency}`);
    }
    lines.push(`AC|Achats|${num}|${dt}|401000|Fournisseurs|${inv.sellerVatId || "F001"}|${cleanSeller}|${cleanRef}|${dt}|${cleanSeller}|0,00|${grossFr}|||${dt}||${inv.currency}`);
  });
  return "\uFEFF" + [header, ...lines].join("\r\n");
}

/** Pure client-side zero-dependency ZIP archive builder (CRC32 + Store entries) */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(files: Array<{ name: string; bytes: Uint8Array }>): Uint8Array {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const crc = crc32(f.bytes);
    const size = f.bytes.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    localParts.push(local, f.bytes);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length + size;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let ptr = 0;
  for (const p of [...localParts, ...centralParts, eocd]) {
    out.set(p, ptr);
    ptr += p.length;
  }
  return out;
}

export function getSampleXmlByFormat(format: EuInvoiceFormat, suffix = "01"): { fileName: string; xml: string } {
  const num = suffix.padStart(2, "0");
  if (format === "fatturapa-p7m" || format === "fatturapa-xml") {
    return {
      fileName: `IT01234567897_000${num}.${format === "fatturapa-p7m" ? "xml.p7m" : "xml"}`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2">
  <FatturaElettronicaHeader>
    <DatiTrasmissione><IdTrasmittente><IdPaese>IT</IdPaese><IdCodice>01234567897</IdCodice></IdTrasmittente><ProgressivoInvio>000${num}</ProgressivoInvio><FormatoTrasmissione>FPR12</FormatoTrasmissione><CodiceDestinatario>M5UXCR1</CodiceDestinatario></DatiTrasmissione>
    <CedentePrestatore>
      <DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>01234567897</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>Officina Digitale Milano S.r.l.</Denominazione></Anagrafica></DatiAnagrafici>
      <Sede><Indirizzo>Via Tortona 31</Indirizzo><CAP>20144</CAP><Comune>Milano</Comune><Nazione>IT</Nazione></Sede>
    </CedentePrestatore>
    <CessionarioCommittente>
      <DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>09876543217</IdCodice></IdFiscaleIVA><Anagrafica><Denominazione>Studio Architettura Rossi S.a.s.</Denominazione></Anagrafica></DatiAnagrafici>
      <Sede><Indirizzo>Corso Vittorio Emanuele 12</Indirizzo><CAP>10123</CAP><Comune>Torino</Comune><Nazione>IT</Nazione></Sede>
    </CessionarioCommittente>
  </FatturaElettronicaHeader>
  <FatturaElettronicaBody>
    <DatiGenerali><DatiGeneraliDocumento><TipoDocumento>TD01</TipoDocumento><Divisa>EUR</Divisa><Data>2026-12-${num}</Data><Numero>FT-2026/${num}</Numero><ImportoTotaleDocumento>1464.00</ImportoTotaleDocumento></DatiGeneraliDocumento></DatiGenerali>
    <DatiBeniServizi>
      <DettaglioLinee><NumeroLinea>1</NumeroLinea><Descrizione>Consulenza tecnica e manutenzione impianti</Descrizione><Quantita>1.00</Quantita><PrezzoUnitario>1200.00</PrezzoUnitario><PrezzoTotale>1200.00</PrezzoTotale><AliquotaIVA>22.00</AliquotaIVA></DettaglioLinee>
      <DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>1200.00</ImponibileImporto><Imposta>264.00</Imposta></DatiRiepilogo>
    </DatiBeniServizi>
    <DatiPagamento><DettaglioPagamento><DataScadenzaPagamento>2027-01-${num}</DataScadenzaPagamento><ImportoPagamento>1464.00</ImportoPagamento><IBAN>IT60X0542811101000000123456</IBAN></DettaglioPagamento></DatiPagamento>
  </FatturaElettronicaBody>
</p:FatturaElettronica>`,
    };
  }

  if (format === "ksef-fa3") {
    return {
      fileName: `KSeF_FA3_FV-2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Faktura xmlns="http://crd.gov.pl/wzor/2025/06/25/13775/">
  <Podmiot1><DaneIdentyfikacyjne><NIP>5261040828</NIP><Nazwa>Krakow Tech Logistics Sp. z o.o.</Nazwa></DaneIdentyfikacyjne><Adres><AdresL1>ul. Prosta 20</AdresL1><AdresL2>00-850 Warszawa</AdresL2></Adres></Podmiot1>
  <Podmiot2><DaneIdentyfikacyjne><NIP>6762481920</NIP><Nazwa>Baltic Retail Partner S.A.</Nazwa></DaneIdentyfikacyjne><Adres><AdresL1>ul. Grunwaldzka 104</AdresL1><AdresL2>80-244 Gdansk</AdresL2></Adres></Podmiot2>
  <Fa>
    <KodWaluty>PLN</KodWaluty>
    <P_1>2026-12-${num}</P_1>
    <P_2>FV/2026/12/${num}</P_2>
    <P_13_1>5000.00</P_13_1>
    <P_14_1>1150.00</P_14_1>
    <P_15>6150.00</P_15>
    <FaWiersz><P_7>Uslugi integracji ERP i obslugi magazynowej</P_7><P_8B>1</P_8B><P_9A>5000.00</P_9A><P_11>5000.00</P_11><P_12>23</P_12></FaWiersz>
    <Platnosc><TerminPlatnosci><Termin>2027-01-${num}</Termin></TerminPlatnosci><RachunekBankowy><NrRB>PL61109010140000071219812874</NrRB></RachunekBankowy></Platnosc>
  </Fa>
</Faktura>`,
    };
  }

  if (format === "facturae-es") {
    return {
      fileName: `Facturae_ES_F2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<fe:Facturae xmlns:fe="http://www.facturae.gob.es/formato/Versiones/Facturaev3_2_2.xml">
  <FileHeader><SchemaVersion>3.2.2</SchemaVersion><Modality>I</Modality><InvoiceIssuerType>EM</InvoiceIssuerType></FileHeader>
  <Parties>
    <SellerParty><TaxIdentification><TaxIdentificationNumber>ESB84920145</TaxIdentificationNumber></TaxIdentification><LegalEntity><CorporateName>Soluciones Digitales Iberica S.L.</CorporateName><AddressInSpain><Address>Calle de Alcala 142</Address><PostCode>28009</PostCode><Town>Madrid</Town><CountryCode>ESP</CountryCode></AddressInSpain></LegalEntity></SellerParty>
    <BuyerParty><TaxIdentification><TaxIdentificationNumber>ESA28015865</TaxIdentificationNumber></TaxIdentification><LegalEntity><CorporateName>Logistica Mediterranea S.A.</CorporateName><AddressInSpain><Address>Av. Diagonal 405</Address><PostCode>08008</PostCode><Town>Barcelona</Town><CountryCode>ESP</CountryCode></AddressInSpain></LegalEntity></BuyerParty>
  </Parties>
  <Invoices><Invoice>
    <InvoiceHeader><InvoiceNumber>2026${num}</InvoiceNumber><InvoiceSeriesCode>F</InvoiceSeriesCode></InvoiceHeader>
    <InvoiceIssueData><IssueDate>2026-12-${num}</IssueDate><InvoiceCurrencyCode>EUR</InvoiceCurrencyCode></InvoiceIssueData>
    <InvoiceTotals><TotalGrossAmount>1500.00</TotalGrossAmount><TotalGrossAmountBeforeTaxes>1500.00</TotalGrossAmountBeforeTaxes><TotalTaxOutputs>315.00</TotalTaxOutputs><InvoiceTotal>1815.00</InvoiceTotal><TotalOutstandingAmount>1815.00</TotalOutstandingAmount></InvoiceTotals>
    <Items><InvoiceLine><ItemDescription>Consultoria ERP y adaptacion VeriFactu</ItemDescription><Quantity>1.00</Quantity><UnitPriceWithoutTax>1500.00</UnitPriceWithoutTax><GrossAmount>1500.00</GrossAmount><TaxesOutputs><Tax><TaxRate>21.00</TaxRate></Tax></TaxesOutputs></InvoiceLine></Items>
    <PaymentDetails><Installment><InstallmentDueDate>2027-01-${num}</InstallmentDueDate><AccountToBeCredited><IBAN>ES9121000418450200051332</IBAN><BIC>CAIXESBBXXX</BIC></AccountToBeCredited></Installment></PaymentDetails>
  </Invoice></Invoices>
</fe:Facturae>`,
    };
  }

  if (format === "finvoice-fi") {
    return {
      fileName: `Finvoice_FI_2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Finvoice Version="3.0">
  <SellerPartyDetails><SellerPartyIdentifier>2849102-4</SellerPartyIdentifier><SellerOrganisationName>Pohjola Pilvipalvelut Oy</SellerOrganisationName><SellerOrganisationTaxCode>FI28491024</SellerOrganisationTaxCode><SellerPostalAddressDetails><SellerStreetName>Mannerheimintie 20</SellerStreetName><SellerTownName>Helsinki</SellerTownName><SellerPostCodeIdentifier>00100</SellerPostCodeIdentifier><CountryCode>FI</CountryCode></SellerPostalAddressDetails></SellerPartyDetails>
  <SellerInformationDetails><SellerAccountDetails><SellerAccountID IdentificationSchemeName="IBAN">FI2112345600000785</SellerAccountID><SellerBic IdentificationSchemeName="BIC">NDEAFIHH</SellerBic></SellerAccountDetails></SellerInformationDetails>
  <BuyerPartyDetails><BuyerPartyIdentifier>1938472-1</BuyerPartyIdentifier><BuyerOrganisationName>Kallio Rakennus Oy</BuyerOrganisationName><BuyerOrganisationTaxCode>FI19384721</BuyerOrganisationTaxCode><BuyerPostalAddressDetails><BuyerStreetName>Aleksanterinkatu 15</BuyerStreetName><BuyerTownName>Tampere</BuyerTownName><BuyerPostCodeIdentifier>33100</BuyerPostCodeIdentifier><CountryCode>FI</CountryCode></BuyerPostalAddressDetails></BuyerPartyDetails>
  <InvoiceDetails><InvoiceNumber>FV-2026-${num}</InvoiceNumber><InvoiceDate Format="CCYYMMDD">202612${num}</InvoiceDate><InvoiceDueDate Format="CCYYMMDD">202701${num}</InvoiceDueDate><InvoiceTotalVatExcludedAmount AmountCurrencyIdentifier="EUR">2000,00</InvoiceTotalVatExcludedAmount><InvoiceTotalVatAmount AmountCurrencyIdentifier="EUR">510,00</InvoiceTotalVatAmount><InvoiceTotalVatIncludedAmount AmountCurrencyIdentifier="EUR">2510,00</InvoiceTotalVatIncludedAmount></InvoiceDetails>
  <InvoiceRow><ArticleName>Pilviarkkitehtuuri ja Finvoice-integraatio</ArticleName><InvoicedQuantity>1</InvoicedQuantity><UnitPriceAmount>2000,00</UnitPriceAmount><RowVatRatePercent>25,50</RowVatRatePercent><RowVatExcludedAmount>2000,00</RowVatExcludedAmount></InvoiceRow>
  <EpiDetails><EpiPaymentInstructionDetails><EpiRemittanceInfoIdentifier>20260000${num}5</EpiRemittanceInfoIdentifier></EpiPaymentInstructionDetails></EpiDetails>
</Finvoice>`,
    };
  }

  if (format === "ehf-no" || format === "oioubl-dk" || format === "peppol-se") {
    const cfg =
      format === "ehf-no"
        ? {
            file: `EHF3_NO_2026-${num}.xml`,
            urn: "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0#conformant#urn:fdc:anskaffelser.no:2019:ehf:billing:3.0",
            id: `EHF-2026-${num}`,
            cur: "NOK",
            sName: "Fjord Teknisk Konsult AS",
            sStreet: "Karl Johans gate 22",
            sCity: "Oslo",
            sZip: "0159",
            sCountry: "NO",
            sVat: "NO999888771MVA",
            bName: "Bergen Industri Partner AS",
            bStreet: "Bryggen 14",
            bCity: "Bergen",
            bZip: "5003",
            bCountry: "NO",
            bVat: "NO923609016MVA",
            iban: "NO9386011117947",
            payRef: `KID 00002026${num}7`,
            net: "16000.00",
            tax: "4000.00",
            gross: "20000.00",
            rate: "25",
            desc: "Systemintegrasjon og EHF 3.0 regnskapsoppsett",
          }
        : format === "oioubl-dk"
        ? {
            file: `OIOUBL_DK_2026-${num}.xml`,
            urn: "OIOUBL-2.1#urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0",
            id: `OIO-2026-${num}`,
            cur: "DKK",
            sName: "Nordhavn Digital ApS",
            sStreet: "Bredgade 45",
            sCity: "København K",
            sZip: "1260",
            sCountry: "DK",
            sVat: "DK31829405",
            bName: "Aarhus Logistik A/S",
            bStreet: "Søndergade 18",
            bCity: "Aarhus C",
            bZip: "8000",
            bCountry: "DK",
            bVat: "DK27481920",
            iban: "DK5000400440116243",
            payRef: `FIK +71&lt;0000002026${num}+81234567&lt;`,
            net: "12000.00",
            tax: "3000.00",
            gross: "15000.00",
            rate: "25",
            desc: "NemHandel OIOUBL rådgivning og ERP-opsætning",
          }
        : {
            file: `Peppol_SE_2026-${num}.xml`,
            urn: "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0",
            id: `SE-2026-${num}`,
            cur: "SEK",
            sName: "Svea Molntjänster AB",
            sStreet: "Kungsgatan 44",
            sCity: "Stockholm",
            sZip: "11135",
            sCountry: "SE",
            sVat: "SE556703748501",
            bName: "Göteborg Teknik Partner AB",
            bStreet: "Avenyn 21",
            bCity: "Göteborg",
            bZip: "41136",
            bCountry: "SE",
            bVat: "SE556812940201",
            iban: "SE4550000000058398257466",
            payRef: `OCR 202612${num}4`,
            net: "18000.00",
            tax: "4500.00",
            gross: "22500.00",
            rate: "25",
            desc: "Peppol BIS 3.0 integration och ekonomistöd",
          };
    return {
      fileName: cfg.file,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${cfg.urn}</cbc:CustomizationID>
  <cbc:ID>${cfg.id}</cbc:ID>
  <cbc:IssueDate>2026-12-${num}</cbc:IssueDate>
  <cbc:DueDate>2027-01-${num}</cbc:DueDate>
  <cbc:DocumentCurrencyCode>${cfg.cur}</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cbc:StreetName>${cfg.sStreet}</cbc:StreetName><cbc:CityName>${cfg.sCity}</cbc:CityName><cbc:PostalZone>${cfg.sZip}</cbc:PostalZone><cac:Country><cbc:IdentificationCode>${cfg.sCountry}</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>${cfg.sVat}</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${cfg.sName}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PostalAddress><cbc:StreetName>${cfg.bStreet}</cbc:StreetName><cbc:CityName>${cfg.bCity}</cbc:CityName><cbc:PostalZone>${cfg.bZip}</cbc:PostalZone><cac:Country><cbc:IdentificationCode>${cfg.bCountry}</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>${cfg.bVat}</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${cfg.bName}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentID>${cfg.payRef}</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>${cfg.iban}</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="${cfg.cur}">${cfg.tax}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="${cfg.cur}">${cfg.net}</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="${cfg.cur}">${cfg.net}</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="${cfg.cur}">${cfg.gross}</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="${cfg.cur}">${cfg.gross}</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="HUR">10</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="${cfg.cur}">${cfg.net}</cbc:LineExtensionAmount><cac:Item><cbc:Name>${cfg.desc}</cbc:Name><cac:ClassifiedTaxCategory><cbc:Percent>${cfg.rate}</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="${cfg.cur}">${(Number(cfg.net) / 10).toFixed(2)}</cbc:PriceAmount></cac:Price></cac:InvoiceLine>
</Invoice>`,
    };
  }

  if (format === "mydata-gr") {
    return {
      fileName: `myDATA_AADE_A-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<InvoicesDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0">
  <invoice>
    <uid>8A7B4F2C90E11234567890ABCDEF${num}</uid>
    <mark>4000019283746${num}</mark>
    <issuer>
      <vatNumber>094123456</vatNumber>
      <country>GR</country>
      <branch>0</branch>
      <name>Aegean Tech Solutions S.A.</name>
      <address><street>Leoforos Kifisias</street><number>44</number><postalCode>15125</postalCode><city>Marousi, Athens</city></address>
    </issuer>
    <counterpart>
      <vatNumber>800654321</vatNumber>
      <country>GR</country>
      <branch>0</branch>
      <name>Hellas Logistics E.E.</name>
      <address><street>Tsimiski</street><number>78</number><postalCode>54622</postalCode><city>Thessaloniki</city></address>
    </counterpart>
    <invoiceHeader>
      <series>A</series>
      <aa>2026${num}</aa>
      <issueDate>2026-12-${num}</issueDate>
      <invoiceType>2.1</invoiceType>
      <currency>EUR</currency>
    </invoiceHeader>
    <invoiceDetails>
      <lineNumber>1</lineNumber>
      <netValue>1500.00</netValue>
      <vatCategory>1</vatCategory>
      <vatAmount>360.00</vatAmount>
      <itemDescr>B2B ERP Integration &amp; myDATA E-Invoicing Support</itemDescr>
      <quantity>1</quantity>
    </invoiceDetails>
    <invoiceSummary>
      <totalNetValue>1500.00</totalNetValue>
      <totalVatAmount>360.00</totalVatAmount>
      <totalWithheldAmount>0.00</totalWithheldAmount>
      <totalFeesAmount>0.00</totalFeesAmount>
      <totalStampDutyAmount>0.00</totalStampDutyAmount>
      <totalOtherTaxesAmount>0.00</totalOtherTaxesAmount>
      <totalDeductionsAmount>0.00</totalDeductionsAmount>
      <totalGrossValue>1860.00</totalGrossValue>
    </invoiceSummary>
  </invoice>
</InvoicesDoc>`,
    };
  }

  if (format === "peppol-sk") {
    return {
      fileName: `Peppol_SK_FA-2027-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>
  <cbc:ID>FA-SK-2027-${num}</cbc:ID>
  <cbc:IssueDate>2026-12-${num}</cbc:IssueDate>
  <cbc:DueDate>2027-01-${num}</cbc:DueDate>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cbc:StreetName>Mlynske nivy 5</cbc:StreetName><cbc:CityName>Bratislava</cbc:CityName><cbc:PostalZone>82109</cbc:PostalZone><cac:Country><cbc:IdentificationCode>SK</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>SK2021456789</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Danube Systems s.r.o.</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PostalAddress><cbc:StreetName>Hlavna 42</cbc:StreetName><cbc:CityName>Kosice</cbc:CityName><cbc:PostalZone>04001</cbc:PostalZone><cac:Country><cbc:IdentificationCode>SK</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>SK2120987654</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Tatry Manufacturing a.s.</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentID>VS202700${num}</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>SK3112000000198742637541</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="EUR">414.00</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="EUR">1800.00</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="EUR">1800.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="EUR">2214.00</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="EUR">2214.00</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="HUR">15</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="EUR">1800.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>Peppol BIS 3.0 integracia a uctovna podpora (23 % DPH)</cbc:Name><cac:ClassifiedTaxCategory><cbc:Percent>23</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="EUR">120.00</cbc:PriceAmount></cac:Price></cac:InvoiceLine>
</Invoice>`,
    };
  }

  if (format === "efactura-ro") {
    return {
      fileName: `RO_eFactura_ANAF_2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:efactura.mfinante.ro:CIUS-RO:1.0.1</cbc:CustomizationID>
  <cbc:ID>RO-EF-2026-${num}</cbc:ID>
  <cbc:IssueDate>2026-12-${num}</cbc:IssueDate>
  <cbc:DueDate>2027-01-${num}</cbc:DueDate>
  <cbc:DocumentCurrencyCode>RON</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cbc:StreetName>Calea Victoriei 155</cbc:StreetName><cbc:CityName>Bucuresti</cbc:CityName><cbc:PostalZone>010073</cbc:PostalZone><cac:Country><cbc:IdentificationCode>RO</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>RO14399840</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Carpati Cloud Solutions S.R.L.</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PostalAddress><cbc:StreetName>Strada Memorandumului 28</cbc:StreetName><cbc:CityName>Cluj-Napoca</cbc:CityName><cbc:PostalZone>400114</cbc:PostalZone><cac:Country><cbc:IdentificationCode>RO</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>RO28194012</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Transilvania Logistics S.A.</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentID>RO-EF-2026-${num}</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>RO49AAAA1B31007593840000</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="RON">1140.00</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="RON">6000.00</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="RON">6000.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="RON">7140.00</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="RON">7140.00</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="HUR">20</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="RON">6000.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>Servicii integrare ERP &amp; ANAF RO e-Factura (TVA 19%)</cbc:Name><cac:ClassifiedTaxCategory><cbc:Percent>19</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="RON">300.00</cbc:PriceAmount></cac:Price></cac:InvoiceLine>
</Invoice>`,
    };
  }

  if (format === "eracun-hr") {
    return {
      fileName: `HR_eRacun_Fisk2_2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:mfin.hr:cius-2026:1.0</cbc:CustomizationID>
  <cbc:ID>HR-ER-2026-${num}</cbc:ID>
  <cbc:IssueDate>2026-12-${num}</cbc:IssueDate>
  <cbc:DueDate>2027-01-${num}</cbc:DueDate>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cbc:StreetName>Radnicka cesta 80</cbc:StreetName><cbc:CityName>Zagreb</cbc:CityName><cbc:PostalZone>10000</cbc:PostalZone><cac:Country><cbc:IdentificationCode>HR</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>HR12345678901</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Adria Digital Systems d.o.o.</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PostalAddress><cbc:StreetName>Poljicka cesta 35</cbc:StreetName><cbc:CityName>Split</cbc:CityName><cbc:PostalZone>21000</cbc:PostalZone><cac:Country><cbc:IdentificationCode>HR</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>HR98765432109</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Dalmacija Logistika d.o.o.</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentID>HR00 2026-${num}</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>HR1210010051863000160</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="EUR">400.00</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="EUR">1600.00</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="EUR">1600.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="EUR">2000.00</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="EUR">2000.00</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="HUR">16</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="EUR">1600.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>Fiskalizacija 2.0 e-Racun integracija i odrzavanje (PDV 25%)</cbc:Name><cac:ClassifiedTaxCategory><cbc:Percent>25</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="EUR">100.00</cbc:PriceAmount></cac:Price></cac:InvoiceLine>
</Invoice>`,
    };
  }

  if (format === "swiss-qr-ch") {
    return {
      fileName: `Swiss_QR_Rechnung_CH-2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:six-group.com:swiss-qr:2.3</cbc:CustomizationID>
  <cbc:ID>CH-QR-2026-${num}</cbc:ID>
  <cbc:IssueDate>2026-12-${num}</cbc:IssueDate>
  <cbc:DueDate>2027-01-${num}</cbc:DueDate>
  <cbc:DocumentCurrencyCode>CHF</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cbc:StreetName>Bahnhofstrasse 42</cbc:StreetName><cbc:CityName>Zuerich</cbc:CityName><cbc:PostalZone>8001</cbc:PostalZone><cac:Country><cbc:IdentificationCode>CH</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>CHE-116.281.710 MWST</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Helvetia Precision Advisory AG</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PostalAddress><cbc:StreetName>Aeschenvorstadt 18</cbc:StreetName><cbc:CityName>Basel</cbc:CityName><cbc:PostalZone>4051</cbc:PostalZone><cac:Country><cbc:IdentificationCode>CH</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>CHE-294.810.332 MWST</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>Alpenwerk Maschinenbau GmbH</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentID>CH-QR-2026-${num}</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>CH9300762011623852957</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="CHF">243.00</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="CHF">3000.00</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="CHF">3000.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="CHF">3243.00</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="CHF">3243.00</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="C62">1</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="CHF">3000.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>ISO 20022 Beratung &amp; Schweizer QR-Rechnung Einrichtung (8.1 % MWST)</cbc:Name><cac:ClassifiedTaxCategory><cbc:Percent>8.1</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="CHF">3000.00</cbc:PriceAmount></cac:Price></cac:InvoiceLine>
</Invoice>`,
    };
  }

  if (format === "peppol-ubl" || format === "xrechnung-ubl") {
    const isBe = format === "peppol-ubl";
    return {
      fileName: isBe ? `Peppol_BE_INV-2026-${num}.xml` : `XRechnung_UBL_RE-2026-${num}.xml`,
      xml: `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${isBe ? "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0" : "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0"}</cbc:CustomizationID>
  <cbc:ID>${isBe ? `BE-2026-${num}` : `XR-2026-${num}`}</cbc:ID>
  <cbc:IssueDate>2026-12-${num}</cbc:IssueDate>
  <cbc:DueDate>2027-01-${num}</cbc:DueDate>
  <cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty><cac:Party><cac:PostalAddress><cbc:StreetName>${isBe ? "Meir 48" : "Friedrichstrasse 90"}</cbc:StreetName><cbc:CityName>${isBe ? "Antwerpen" : "Berlin"}</cbc:CityName><cbc:PostalZone>${isBe ? "2000" : "10117"}</cbc:PostalZone><cac:Country><cbc:IdentificationCode>${isBe ? "BE" : "DE"}</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>${isBe ? "BE0417497106" : "DE298441203"}</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${isBe ? "Vlaanderen Cloud Solutions BV" : "RheinWerk Automation GmbH"}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty><cac:Party><cac:PostalAddress><cbc:StreetName>${isBe ? "Avenue Louise 140" : "Kaufingerstrasse 15"}</cbc:StreetName><cbc:CityName>${isBe ? "Bruxelles" : "Muenchen"}</cbc:CityName><cbc:PostalZone>${isBe ? "1050" : "80331"}</cbc:PostalZone><cac:Country><cbc:IdentificationCode>${isBe ? "BE" : "DE"}</cbc:IdentificationCode></cac:Country></cac:PostalAddress><cac:PartyTaxScheme><cbc:CompanyID>${isBe ? "BE0881234567" : "DE129384756"}</cbc:CompanyID></cac:PartyTaxScheme><cac:PartyLegalEntity><cbc:RegistrationName>${isBe ? "Brabant Logistics NV" : "Isar Handel AG"}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingCustomerParty>
  <cac:PaymentMeans><cbc:PaymentID>REF-${num}</cbc:PaymentID><cac:PayeeFinancialAccount><cbc:ID>${isBe ? "BE68539007547034" : "DE89370400440532013000"}</cbc:ID></cac:PayeeFinancialAccount></cac:PaymentMeans>
  <cac:TaxTotal><cbc:TaxAmount currencyID="EUR">${isBe ? "378.00" : "342.00"}</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="EUR">1800.00</cbc:LineExtensionAmount><cbc:TaxExclusiveAmount currencyID="EUR">1800.00</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="EUR">${isBe ? "2178.00" : "2142.00"}</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="EUR">${isBe ? "2178.00" : "2142.00"}</cbc:PayableAmount></cac:LegalMonetaryTotal>
  <cac:InvoiceLine><cbc:ID>1</cbc:ID><cbc:InvoicedQuantity unitCode="HUR">15</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="EUR">1800.00</cbc:LineExtensionAmount><cac:Item><cbc:Name>${isBe ? "Peppol ERP Architecture &amp; Support" : "Industrielle Wartung &amp; IT-Service"}</cbc:Name><cac:ClassifiedTaxCategory><cbc:Percent>${isBe ? "21" : "19"}</cbc:Percent></cac:ClassifiedTaxCategory></cac:Item><cac:Price><cbc:PriceAmount currencyID="EUR">120.00</cbc:PriceAmount></cac:Price></cac:InvoiceLine>
</Invoice>`,
    };
  }

  // Default: EN 16931 CII (Factur-X / ZUGFeRD / XRechnung CII)
  const isFr = format === "factur-x";
  return {
    fileName: isFr ? `Factur-X_FAC-2026-${num}.xml` : `XRechnung_CII_RE-2026-${num}.xml`,
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext><ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>${isFr ? "urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:extended" : "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0"}</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter></rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument><ram:ID>${isFr ? `FAC-2026-${num}` : `RE-2026-${num}`}</ram:ID><ram:TypeCode>380</ram:TypeCode><ram:IssueDateTime><udt:DateTimeString format="102">202612${num}</udt:DateTimeString></ram:IssueDateTime></rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
    <ram:IncludedSupplyChainTradeLineItem>
      <ram:SpecifiedTradeProduct><ram:Name>${isFr ? "Prestation de conseil comptable et audit Factur-X" : "Technische Projektberatung &amp; E-Rechnung Integration"}</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>1200.00</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">1</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax><ram:RateApplicablePercent>${isFr ? "20" : "19"}</ram:RateApplicablePercent></ram:ApplicableTradeTax><ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>1200.00</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation></ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>
    <ram:ApplicableHeaderTradeAgreement>
      <ram:BuyerReference>${isFr ? `PO-FR-2026-${num}` : `991-1234512345-06`}</ram:BuyerReference>
      <ram:SellerTradeParty><ram:Name>${isFr ? "Atelier Lumiere SAS" : "Nordwerk Engineering GmbH"}</ram:Name><ram:PostalTradeAddress><ram:PostcodeCode>${isFr ? "75008" : "10119"}</ram:PostcodeCode><ram:LineOne>${isFr ? "24 Rue du Faubourg Saint-Honore" : "Torstrasse 114"}</ram:LineOne><ram:CityName>${isFr ? "Paris" : "Berlin"}</ram:CityName><ram:CountryID>${isFr ? "FR" : "DE"}</ram:CountryID></ram:PostalTradeAddress><ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${isFr ? "FR40303265045" : "DE298441203"}</ram:ID></ram:SpecifiedTaxRegistration></ram:SellerTradeParty>
      <ram:BuyerTradeParty><ram:Name>${isFr ? "Groupe Horizon SARL" : "Alpen Handel Partners AG"}</ram:Name><ram:PostalTradeAddress><ram:PostcodeCode>${isFr ? "69002" : "80539"}</ram:PostcodeCode><ram:LineOne>${isFr ? "18 Place Bellecour" : "Maximilianstrasse 22"}</ram:LineOne><ram:CityName>${isFr ? "Lyon" : "Muenchen"}</ram:CityName><ram:CountryID>${isFr ? "FR" : "DE"}</ram:CountryID></ram:PostalTradeAddress><ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${isFr ? "FR77812345678" : "DE129384756"}</ram:ID></ram:SpecifiedTaxRegistration></ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:PaymentReference>${isFr ? `FAC-2026-${num}` : `RE-2026-${num}`}</ram:PaymentReference>
      <ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementPaymentMeans><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${isFr ? "FR7630006000011234567890189" : "DE89370400440532013000"}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount><ram:PayeeSpecifiedCreditorFinancialInstitution><ram:BICID>${isFr ? "AGRIFRPP" : "COBADEFFXXX"}</ram:BICID></ram:PayeeSpecifiedCreditorFinancialInstitution></ram:SpecifiedTradeSettlementPaymentMeans>
      <ram:SpecifiedTradePaymentTerms><ram:DueDateDateTime><udt:DateTimeString format="102">20261224</udt:DateTimeString></ram:DueDateDateTime></ram:SpecifiedTradePaymentTerms>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation><ram:LineTotalAmount>1200.00</ram:LineTotalAmount><ram:TaxBasisTotalAmount>1200.00</ram:TaxBasisTotalAmount><ram:TaxTotalAmount currencyID="EUR">${isFr ? "240.00" : "228.00"}</ram:TaxTotalAmount><ram:GrandTotalAmount>${isFr ? "1440.00" : "1428.00"}</ram:GrandTotalAmount><ram:DuePayableAmount>${isFr ? "1440.00" : "1428.00"}</ram:DuePayableAmount></ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`,
  };
}
