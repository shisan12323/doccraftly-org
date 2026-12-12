import {
  AFRelationship,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
} from "pdf-lib";
import { computeTotals, generateEn16931CiiXml, type DocumentPayload } from "@/lib/einvoice-xml";
import {
  buildEpcGiroCodePayload,
  buildSwissQrBillPayload,
  buildZatcaTlvBase64,
  encodeQrMatrix,
} from "@/lib/girocode";

const LATIN_EXT_MAP: Record<string, string> = {
  ą: "a", Ą: "A", ć: "c", Ć: "C", ę: "e", Ę: "E", ł: "l", Ł: "L",
  ń: "n", Ń: "N", ś: "s", Ś: "S", ź: "z", Ź: "Z", ż: "z", Ż: "Z",
  ă: "a", Ă: "A", ș: "s", Ș: "S", ţ: "t", Ţ: "T", ț: "t", Ț: "T",
  č: "c", Č: "C", đ: "d", Đ: "D", š: "s", Š: "S", ž: "z", Ž: "Z",
  ľ: "l", Ľ: "L", ť: "t", Ť: "T", ň: "n", Ň: "N", ŕ: "r", Ŕ: "R",
  ě: "e", Ě: "E", ř: "r", Ř: "R", ů: "u", Ů: "U", ğ: "g", Ğ: "G",
  ı: "i", İ: "I", ş: "s", Ş: "S",
};

// Sanitize text for WinAnsi standard PDF fonts while transliterating Central/Eastern EU diacritics cleanly
function safePdfText(input: string): string {
  const mapped = String(input ?? "")
    .replace(/€/g, "EUR ")
    .replace(/¥/g, "JPY ")
    .replace(/£/g, "GBP ")
    .replace(/[ąĄćĆęĘłŁńŃśŚźŹżŻăĂșȘţŢțȚčČđĐšŠžŽľĽťŤňŇŕŔěĚřŘůŮğĞıİşŞ]/g, (ch) => LATIN_EXT_MAP[ch] || ch);
  return mapped
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasNonWinAnsiUnicode(doc: DocumentPayload): boolean {
  const probe = [
    doc.docTitle,
    doc.sellerName,
    doc.sellerAddress,
    doc.sellerCity,
    doc.buyerName,
    doc.buyerAddress,
    doc.buyerCity,
    doc.notes,
    doc.paymentNote,
    ...doc.items.map((i) => i.description),
  ].join(" ");
  return /[^\x00-\xFF]/.test(probe);
}

function formatLocationLine(postal?: string, city?: string, country?: string, existingAddress?: string): string {
  const zipCity = [postal, city].filter(Boolean).join(" ").trim();
  if (!zipCity) {
    // Avoid dangling ", DE" when street address already ends with country code
    if (existingAddress && country && existingAddress.toUpperCase().includes(`, ${country.toUpperCase()}`)) {
      return "";
    }
    return existingAddress ? "" : (country || "");
  }
  return country ? `${zipCity}, ${country}` : zipCity;
}

async function attachPdfA3MetadataAndAf(pdfDoc: PDFDocument, xmlFileName: string, title: string, author: string) {
  await pdfDoc.flush();
  const nowIso = new Date().toISOString();
  const xmpXml = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
      <pdfaid:part>3</pdfaid:part>
      <pdfaid:conformance>B</pdfaid:conformance>
    </rdf:Description>
    <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${title.replace(/[<>&]/g, "")}</rdf:li></rdf:Alt></dc:title>
      <dc:creator><rdf:Seq><rdf:li>${author.replace(/[<>&]/g, "")}</rdf:li></rdf:Seq></dc:creator>
    </rdf:Description>
    <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
      <xmp:CreatorTool>DocCraftly PDF/A-3 Engine</xmp:CreatorTool>
      <xmp:CreateDate>${nowIso}</xmp:CreateDate>
      <xmp:ModifyDate>${nowIso}</xmp:ModifyDate>
    </rdf:Description>
    <rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#">
      <fx:DocumentType>INVOICE</fx:DocumentType>
      <fx:DocumentFileName>${xmlFileName}</fx:DocumentFileName>
      <fx:Version>1.0</fx:Version>
      <fx:ConformanceLevel>EN 16931</fx:ConformanceLevel>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

  const xmpStream = pdfDoc.context.stream(new TextEncoder().encode(xmpXml), {
    Type: "Metadata",
    Subtype: "XML",
  });
  const xmpRef = pdfDoc.context.register(xmpStream);
  pdfDoc.catalog.set(PDFName.of("Metadata"), xmpRef);

  // Add sRGB OutputIntent for PDF/A-3b conformance structure
  const outIntent = pdfDoc.context.obj({
    Type: PDFName.of("OutputIntent"),
    S: PDFName.of("GTS_PDFA1"),
    OutputConditionIdentifier: PDFString.of("sRGB IEC61966-2.1"),
    RegistryName: PDFString.of("http://www.color.org"),
    Info: PDFString.of("sRGB IEC61966-2.1"),
  });
  const outIntents = PDFArray.withContext(pdfDoc.context);
  outIntents.push(pdfDoc.context.register(outIntent));
  pdfDoc.catalog.set(PDFName.of("OutputIntents"), outIntents);

  // Link embedded file specs in Catalog /AF array with /AFRelationship /Alternative
  const namesDict = pdfDoc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  const embeddedFiles = namesDict?.lookupMaybe(PDFName.of("EmbeddedFiles"), PDFDict);
  const namesArr = embeddedFiles?.lookupMaybe(PDFName.of("Names"), PDFArray);
  if (namesArr && namesArr.size() >= 2) {
    const afArr = PDFArray.withContext(pdfDoc.context);
    for (let i = 1; i < namesArr.size(); i += 2) {
      const refOrDict = namesArr.get(i);
      const fsDict = pdfDoc.context.lookupMaybe(refOrDict, PDFDict);
      if (fsDict) {
        fsDict.set(PDFName.of("AFRelationship"), PDFName.of("Alternative"));
      }
      afArr.push(refOrDict);
    }
    pdfDoc.catalog.set(PDFName.of("AF"), afArr);
  }
}

function resolveQrForDocument(
  doc: DocumentPayload,
  grossTotal: number,
  taxTotal: number
): { title: string; subtitle: string; matrix: boolean[][]; swissCross?: boolean; darkHex?: string } | null {
  const std = (doc.regionalStandard || "").toUpperCase();
  const currency = (doc.currency || "EUR").toUpperCase();

  if (doc.mode === "regional-tax" && (std.includes("SWISS") || std.includes("QR-BILL") || doc.sellerCountry === "CH")) {
    const payload = buildSwissQrBillPayload({
      iban: doc.iban || "CH9300762011623852957",
      creditorName: doc.sellerName,
      creditorStreet: doc.sellerAddress,
      creditorPostal: doc.sellerPostal || "8001",
      creditorCity: doc.sellerCity || "Zuerich",
      creditorCountry: doc.sellerCountry || "CH",
      amount: grossTotal,
      currency: currency === "EUR" ? "EUR" : "CHF",
      debtorName: doc.buyerName,
      debtorPostal: doc.buyerPostal,
      debtorCity: doc.buyerCity,
      unstructuredMessage: doc.paymentNote || doc.invoiceNumber,
    });
    return {
      title: "SIX Swiss QR-Bill (ISO 20022)",
      subtitle: `Scan with Swiss e-banking (${currency})`,
      matrix: encodeQrMatrix(payload),
      swissCross: true,
      darkHex: "#000000",
    };
  }

  if (doc.mode === "regional-tax" && (std.includes("ZATCA") || doc.sellerCountry === "SA")) {
    const tlv = buildZatcaTlvBase64({
      sellerName: doc.sellerName,
      vatNumber: doc.sellerVatId || "310122393500003",
      timestampIso: `${doc.issueDate || "2026-12-10"}T12:00:00Z`,
      invoiceTotal: grossTotal,
      vatTotal: taxTotal,
    });
    return {
      title: "ZATCA Fatoora TLV QR (Tags 1-5)",
      subtitle: "Scan with ZATCA Fatoora QR app",
      matrix: encodeQrMatrix(tlv),
      darkHex: "#064e3b",
    };
  }

  if (doc.mode === "eu-einvoice" && currency === "EUR" && doc.iban.replace(/\s+/g, "").length >= 12) {
    const giroPayload = buildEpcGiroCodePayload({
      beneficiaryName: doc.sellerName,
      iban: doc.iban,
      bic: doc.bic,
      amountEur: grossTotal,
      remittanceText: doc.paymentNote || doc.invoiceNumber,
    });
    return {
      title: "EPC GiroCode (SEPA QR)",
      subtitle: "Scan with EU banking app",
      matrix: encodeQrMatrix(giroPayload),
      darkHex: "#0f172a",
    };
  }

  return null;
}

/**
 * Browser-side high-DPI Unicode Canvas renderer for CJK / Arabic / Greek / Eastern-EU invoices
 * so Japanese, Arabic, Greek, Polish, Romanian, Croatian, and Slovak glyphs NEVER turn into spaces.
 */
async function renderUnicodeA4CanvasPng(
  doc: DocumentPayload,
  options: { watermarked: boolean }
): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const totals = computeTotals(doc);
  const currency = (doc.currency || "EUR").toUpperCase();
  const fmt = (n: number) => `${currency} ${n.toFixed(2)}`;
  const fontFam = '"Noto Sans JP", "Hiragino Sans", "PingFang SC", "Noto Sans Arabic", "Noto Sans", system-ui, -apple-system, sans-serif';
  const margin = 84;

  // White background + top accent bar
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(0, 0, W, 20);

  // Seller header
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 32px ${fontFam}`;
  ctx.fillText(doc.sellerName || "Seller Name", margin, 96);

  const sellerLoc = formatLocationLine(doc.sellerPostal, doc.sellerCity, doc.sellerCountry, doc.sellerAddress);
  const sellerLines = [
    doc.sellerAddress,
    sellerLoc,
    doc.sellerVatId ? `Tax / VAT ID: ${doc.sellerVatId}` : "",
    doc.mode === "japan-invoice" && doc.japanRegNumber ? `適格請求書発行事業者登録番号: ${doc.japanRegNumber}` : "",
    doc.sellerEmail,
  ].filter(Boolean);

  ctx.fillStyle = "#475569";
  ctx.font = `400 18px ${fontFam}`;
  let ly = 132;
  for (const line of sellerLines) {
    ctx.fillText(line, margin, ly, 620);
    ly += 27;
  }

  // Right badge & meta
  const rightX = W - margin - 420;
  const badgeLabel =
    doc.mode === "eu-einvoice"
      ? `EN 16931 · ${doc.euProfile.toUpperCase()}`
      : doc.mode === "japan-invoice"
      ? "JAPAN QUALIFIED INVOICE · 適格請求書"
      : doc.mode === "regional-tax"
      ? doc.regionalStandard || "REGIONAL TAX INVOICE"
      : doc.mode === "commercial-export"
      ? `EXPORT · ${doc.incoterm}`
      : doc.payslipMode === "payslip"
      ? "PAYSLIP STATEMENT"
      : "OFFICIAL RECEIPT";

  ctx.fillStyle = "#f1f5f9";
  ctx.strokeStyle = "#1d4ed8";
  ctx.lineWidth = 2;
  ctx.fillRect(rightX, 64, 420, 40);
  ctx.strokeRect(rightX, 64, 420, 40);
  ctx.fillStyle = "#1d4ed8";
  ctx.font = `700 17px ${fontFam}`;
  ctx.fillText(badgeLabel, rightX + 14, 90, 392);

  ctx.fillStyle = "#0f172a";
  ctx.font = `700 28px ${fontFam}`;
  ctx.fillText(doc.docTitle || "INVOICE", rightX, 144, 420);

  let ry = 178;
  const metaRows: [string, string][] = [
    ["Document No:", doc.invoiceNumber || "INV-2026-0001"],
    ["Issue Date:", doc.issueDate || ""],
    ["Due Date:", doc.dueDate || ""],
    ["Currency:", currency],
  ];
  if (doc.buyerReference) metaRows.push(["Reference:", doc.buyerReference]);
  if (doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" && doc.payPeriod) {
    metaRows.push(["Pay Period:", doc.payPeriod]);
  }
  for (const [k, v] of metaRows) {
    ctx.fillStyle = "#64748b";
    ctx.font = `700 17px ${fontFam}`;
    ctx.fillText(k, rightX, ry);
    ctx.fillStyle = "#0f172a";
    ctx.font = `400 17px ${fontFam}`;
    ctx.fillText(v, rightX + 145, ry, 275);
    ry += 25;
  }

  let curY = Math.max(ly, ry) + 26;
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(margin, curY);
  ctx.lineTo(W - margin, curY);
  ctx.stroke();
  curY += 28;

  // Buyer + Compliance panel
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#e2e8f0";
  ctx.fillRect(margin, curY, W - margin * 2, 160);
  ctx.strokeRect(margin, curY, W - margin * 2, 160);

  ctx.fillStyle = "#1d4ed8";
  ctx.font = `700 16px ${fontFam}`;
  ctx.fillText(doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? "EMPLOYEE / RECIPIENT" : "BILL TO / BUYER", margin + 22, curY + 30);
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 22px ${fontFam}`;
  ctx.fillText(doc.buyerName || "Buyer Name", margin + 22, curY + 62, 500);
  ctx.fillStyle = "#475569";
  ctx.font = `400 18px ${fontFam}`;
  const buyerLoc = formatLocationLine(doc.buyerPostal, doc.buyerCity, doc.buyerCountry, doc.buyerAddress);
  if (doc.buyerAddress) ctx.fillText(doc.buyerAddress, margin + 22, curY + 90, 500);
  if (buyerLoc) ctx.fillText(buyerLoc, margin + 22, curY + 116, 500);
  if (doc.buyerVatId) {
    ctx.fillStyle = "#0f172a";
    ctx.fillText(`Tax / VAT ID: ${doc.buyerVatId}`, margin + 22, curY + 142, 500);
  }

  const midX = margin + 550;
  ctx.fillStyle = "#0d9488";
  ctx.font = `700 16px ${fontFam}`;
  if (doc.mode === "japan-invoice") {
    ctx.fillText("QUALIFIED INVOICE SYSTEM (NTA · インボイス制度)", midX, curY + 30);
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 19px ${fontFam}`;
    ctx.fillText(`登録番号: ${doc.japanRegNumber || "T1234567890123"}`, midX, curY + 62, 480);
    ctx.fillStyle = "#475569";
    ctx.font = `400 17px ${fontFam}`;
    ctx.fillText("消費税率別内訳: 軽減税率 8% / 標準税率 10%", midX, curY + 92, 480);
    ctx.fillText(doc.japanDocType === "receipt" ? "種別: 領収書 (Ryoshusho)" : "種別: 適格請求書 (Tekikaku Seikyusho)", midX, curY + 120, 480);
  } else {
    ctx.fillText("PAYMENT & SETTLEMENT", midX, curY + 30);
    ctx.fillStyle = "#0f172a";
    ctx.font = `400 18px ${fontFam}`;
    ctx.fillText(`Account / IBAN: ${doc.iban || "Not provided"}`, midX, curY + 62, 490);
    ctx.fillStyle = "#475569";
    ctx.fillText(`BIC / Bank: ${doc.bic || "-"} · ${doc.bankName || "-"}`, midX, curY + 92, 490);
    ctx.fillStyle = "#0d9488";
    ctx.font = `700 17px ${fontFam}`;
    ctx.fillText(doc.paymentNote ? `Ref: ${doc.paymentNote}` : `Ref: ${doc.invoiceNumber}`, midX, curY + 124, 490);
  }

  curY += 196;

  // Table Header
  const tw = W - margin * 2;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(margin, curY, tw, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 17px ${fontFam}`;
  ctx.fillText("Description / 品目・摘要", margin + 16, curY + 28);
  ctx.fillText("Qty", margin + 570, curY + 28);
  ctx.fillText("Unit Price", margin + 660, curY + 28);
  ctx.fillText(doc.taxLabel ? `${doc.taxLabel} %` : "Tax %", margin + 810, curY + 28);
  ctx.fillText("Line Total", margin + 910, curY + 28);
  curY += 44;

  // Rows
  for (let i = 0; i < doc.items.length && curY < 1180; i++) {
    const item = doc.items[i];
    const lineNet = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
    if (i % 2 === 1) {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(margin, curY, tw, 42);
    }
    ctx.fillStyle = "#0f172a";
    ctx.font = `400 18px ${fontFam}`;
    ctx.fillText(item.description || `Item ${i + 1}`, margin + 16, curY + 27, 535);
    ctx.fillText(String(item.quantity), margin + 570, curY + 27);
    ctx.fillText(Number(item.unitPrice).toFixed(2), margin + 660, curY + 27);
    const rate = doc.smallBusinessExempt || doc.reverseCharge ? 0 : item.taxRate;
    ctx.fillStyle = "#475569";
    ctx.fillText(`${rate}%`, margin + 810, curY + 27);
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 18px ${fontFam}`;
    ctx.fillText(fmt(lineNet), margin + 910, curY + 27, 155);
    curY += 42;
  }

  curY += 24;
  ctx.strokeStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.moveTo(margin, curY);
  ctx.lineTo(W - margin, curY);
  ctx.stroke();
  curY += 32;

  // Optional QR bottom-left
  const qr = resolveQrForDocument(doc, totals.grossTotal, totals.taxTotal);
  if (qr) {
    const qSize = 190;
    const cell = qSize / qr.matrix.length;
    ctx.fillStyle = "#1d4ed8";
    ctx.font = `700 16px ${fontFam}`;
    ctx.fillText(qr.title, margin, curY + 14);
    const qy = curY + 26;
    ctx.fillStyle = qr.darkHex || "#0f172a";
    for (let r = 0; r < qr.matrix.length; r++) {
      for (let c = 0; c < qr.matrix.length; c++) {
        if (qr.matrix[r][c]) {
          ctx.fillRect(margin + c * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
    if (qr.swissCross) {
      const box = Math.round(qSize * 0.14);
      const cx = margin + qSize / 2;
      const cy = qy + qSize / 2;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - box / 2 - 3, cy - box / 2 - 3, box + 6, box + 6);
      ctx.fillStyle = "#000000";
      ctx.fillRect(cx - box / 2, cy - box / 2, box, box);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - box * 0.31, cy - box * 0.11, box * 0.62, box * 0.22);
      ctx.fillRect(cx - box * 0.11, cy - box * 0.31, box * 0.22, box * 0.62);
    }
    ctx.fillStyle = "#64748b";
    ctx.font = `400 15px ${fontFam}`;
    ctx.fillText(qr.subtitle, margin, qy + qSize + 24);
  }

  // Totals right
  const sumX = W - margin - 430;
  let sy = curY + 16;
  ctx.fillStyle = "#475569";
  ctx.font = `400 19px ${fontFam}`;
  ctx.fillText("Subtotal (Net):", sumX, sy);
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 19px ${fontFam}`;
  ctx.fillText(fmt(totals.netTotal), sumX + 235, sy);
  sy += 32;

  const taxWord = doc.taxLabel || (doc.mode === "japan-invoice" ? "消費税" : "VAT");
  for (const b of totals.taxBreakdown) {
    ctx.fillStyle = "#475569";
    ctx.font = `400 18px ${fontFam}`;
    ctx.fillText(`${taxWord} ${b.rate}% (${b.basis.toFixed(2)}):`, sumX, sy);
    ctx.fillStyle = "#0f172a";
    ctx.fillText(fmt(b.tax), sumX + 235, sy);
    sy += 30;
  }

  if (doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" && totals.deductionsTotal > 0) {
    ctx.fillStyle = "#475569";
    ctx.font = `400 18px ${fontFam}`;
    ctx.fillText("Total Deductions:", sumX, sy);
    ctx.fillStyle = "#0f172a";
    ctx.fillText(`-${fmt(totals.deductionsTotal)}`, sumX + 235, sy);
    sy += 30;
  }

  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(sumX - 12, sy - 6, 442, 50);
  const finalLabel = doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? "NET PAYABLE:" : "GRAND TOTAL:";
  const finalAmount = doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? totals.netPay : totals.grossTotal;
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 21px ${fontFam}`;
  ctx.fillText(finalLabel, sumX + 4, sy + 27);
  ctx.fillText(fmt(finalAmount), sumX + 225, sy + 27);

  // Notes & Footer
  if (doc.notes) {
    ctx.fillStyle = "#475569";
    ctx.font = `400 17px ${fontFam}`;
    ctx.fillText(`Notes: ${doc.notes}`, margin, H - 140, W - margin * 2);
  }
  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(margin, H - 90);
  ctx.lineTo(W - margin, H - 90);
  ctx.stroke();
  ctx.fillStyle = "#64748b";
  ctx.font = `400 16px ${fontFam}`;
  ctx.fillText(`Generated locally by DocCraftly (doccraftly.org) · ${doc.invoiceNumber} · Unicode Compliance PDF`, margin, H - 56);

  if (options.watermarked) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((-32 * Math.PI) / 180);
    ctx.fillStyle = "rgba(29, 78, 216, 0.14)";
    ctx.font = `800 68px ${fontFam}`;
    ctx.textAlign = "center";
    ctx.fillText("DOCCRAFTLY DRAFT WATERMARK", 0, 0);
    ctx.restore();
  }

  const dataUrl = canvas.toDataURL("image/png");
  const base64 = dataUrl.split(",")[1] || "";
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function buildCompliancePdf(
  doc: DocumentPayload,
  options: { watermarked: boolean }
): Promise<{ pdfBytes: Uint8Array; xmlString: string | null }> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const totals = computeTotals(doc);
  const currency = (doc.currency || "EUR").toUpperCase();
  const fmt = (n: number) => `${currency} ${n.toFixed(2)}`;

  let xmlString: string | null = null;

  // Embed real UN/CEFACT CII XML inside the PDF ONLY for EU EN 16931 mode (ZUGFeRD 2.3 / Factur-X)
  if (doc.mode === "eu-einvoice") {
    xmlString = generateEn16931CiiXml(doc);
    const xmlBytes = new TextEncoder().encode(xmlString);
    await pdfDoc.attach(xmlBytes, "factur-x.xml", {
      mimeType: "application/xml",
      description: "EN 16931 Cross-Industry Invoice XML (ZUGFeRD 2.3 / Factur-X / XRechnung)",
      creationDate: new Date(),
      modificationDate: new Date(),
      afRelationship: AFRelationship.Alternative,
    });
    await attachPdfA3MetadataAndAf(
      pdfDoc,
      "factur-x.xml",
      safePdfText(`${doc.docTitle || "Compliance Document"} ${doc.invoiceNumber}`),
      safePdfText(doc.sellerName || "DocCraftly")
    );
  }

  pdfDoc.setTitle(safePdfText(`${doc.docTitle || "Compliance Document"} ${doc.invoiceNumber}`));
  pdfDoc.setAuthor(safePdfText(doc.sellerName || "DocCraftly"));
  pdfDoc.setCreator("DocCraftly Compliance Engine (doccraftly.org)");
  pdfDoc.setProducer(doc.mode === "eu-einvoice" ? "DocCraftly PDF/A-3b Builder" : "DocCraftly PDF Builder");

  // If document contains CJK / Arabic / Greek / Eastern EU Unicode in browser, render full high-DPI Unicode page!
  if (hasNonWinAnsiUnicode(doc) && typeof document !== "undefined") {
    const pngBytes = await renderUnicodeA4CanvasPng(doc, options);
    if (pngBytes) {
      const pngImage = await pdfDoc.embedPng(pngBytes);
      page.drawImage(pngImage, { x: 0, y: 0, width: 595.28, height: 841.89 });
      const pdfBytes = await pdfDoc.save();
      return { pdfBytes, xmlString };
    }
  }

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const cobalt = rgb(29 / 255, 78 / 255, 216 / 255);
  const teal = rgb(13 / 255, 148 / 255, 136 / 255);
  const ink = rgb(15 / 255, 23 / 255, 42 / 255);
  const muted = rgb(100 / 255, 116 / 255, 139 / 255);
  const border = rgb(226 / 255, 232 / 255, 240 / 255);
  const panelBg = rgb(246 / 255, 248 / 255, 251 / 255);

  const { width, height } = page.getSize();
  const margin = 44;

  // Top accent bar
  page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: cobalt });

  // Dedicated IRS Form 1099-NEC / W-9 Contractor Statement Layout
  if (doc.documentType === "1099-nec") {
    let y = height - 44;
    page.drawRectangle({ x: margin, y: y - 22, width: width - margin * 2, height: 34, color: rgb(15 / 255, 23 / 255, 42 / 255) });
    page.drawText("IRS FORM 1099-NEC SUMMARY & INDEPENDENT CONTRACTOR STATEMENT", {
      x: margin + 12,
      y: y - 10,
      size: 11,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    y -= 44;

    // Payer & Recipient Grid
    const halfW = (width - margin * 2 - 12) / 2;
    page.drawRectangle({ x: margin, y: y - 92, width: halfW, height: 96, color: panelBg, borderColor: border, borderWidth: 0.8 });
    page.drawText("PAYER (CLIENT) DETAILS", { x: margin + 10, y: y - 12, size: 8, font: fontBold, color: cobalt });
    page.drawText(safePdfText(doc.buyerName || "Payer Company"), { x: margin + 10, y: y - 28, size: 10.5, font: fontBold, color: ink });
    page.drawText(safePdfText(doc.buyerAddress || ""), { x: margin + 10, y: y - 42, size: 8.8, font: fontRegular, color: muted });
    page.drawText(safePdfText(formatLocationLine(doc.buyerPostal, doc.buyerCity, doc.buyerCountry, doc.buyerAddress)), {
      x: margin + 10,
      y: y - 55,
      size: 8.8,
      font: fontRegular,
      color: muted,
    });
    page.drawText(safePdfText(`Payer TIN / EIN: ${doc.buyerVatId || "On File"}`), { x: margin + 10, y: y - 72, size: 8.8, font: fontBold, color: ink });

    const rx = margin + halfW + 12;
    page.drawRectangle({ x: rx, y: y - 92, width: halfW, height: 96, color: panelBg, borderColor: border, borderWidth: 0.8 });
    page.drawText("RECIPIENT (CONTRACTOR · FORM W-9)", { x: rx + 10, y: y - 12, size: 8, font: fontBold, color: teal });
    page.drawText(safePdfText(doc.sellerName || "Contractor LLC"), { x: rx + 10, y: y - 28, size: 10.5, font: fontBold, color: ink });
    page.drawText(safePdfText(doc.sellerAddress || ""), { x: rx + 10, y: y - 42, size: 8.8, font: fontRegular, color: muted });
    page.drawText(safePdfText(formatLocationLine(doc.sellerPostal, doc.sellerCity, doc.sellerCountry, doc.sellerAddress)), {
      x: rx + 10,
      y: y - 55,
      size: 8.8,
      font: fontRegular,
      color: muted,
    });
    page.drawText(safePdfText(`Recipient TIN / EIN: ${doc.sellerVatId || "W-9 Required"}`), { x: rx + 10, y: y - 72, size: 8.8, font: fontBold, color: ink });

    y -= 114;

    // Official Box 1 & Box 4 Highlights
    page.drawRectangle({ x: margin, y: y - 54, width: halfW, height: 58, color: rgb(239 / 255, 246 / 255, 255 / 255), borderColor: cobalt, borderWidth: 1 });
    page.drawText("BOX 1 · NONEMPLOYEE COMPENSATION (USD)", { x: margin + 10, y: y - 14, size: 8, font: fontBold, color: cobalt });
    page.drawText(`$${totals.grossTotal.toFixed(2)}`, { x: margin + 10, y: y - 38, size: 18, font: fontBold, color: ink });

    page.drawRectangle({ x: rx, y: y - 54, width: halfW, height: 58, color: panelBg, borderColor: border, borderWidth: 0.8 });
    page.drawText("BOX 4 · FEDERAL INCOME TAX WITHHELD / STATUS", { x: rx + 10, y: y - 14, size: 8, font: fontBold, color: muted });
    page.drawText(`$${totals.deductionsTotal.toFixed(2)}  (${totals.grossTotal >= 600 ? "1099-NEC Reportable >= $600" : "Below $600 Threshold"})`, {
      x: rx + 10,
      y: y - 36,
      size: 10.5,
      font: fontBold,
      color: ink,
    });
    y -= 76;

    // Itemized Services Table
    const tw = width - margin * 2;
    page.drawRectangle({ x: margin, y: y - 4, width: tw, height: 22, color: ink });
    page.drawText("Service / Deliverable Description", { x: margin + 8, y: y + 3, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText("Qty / Hrs", { x: margin + 300, y: y + 3, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText("Rate (USD)", { x: margin + 365, y: y + 3, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText("Amount", { x: margin + 438, y: y + 3, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
    y -= 22;

    for (let i = 0; i < doc.items.length && y > 180; i++) {
      const it = doc.items[i];
      const lineAmt = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
      if (i % 2 === 1) page.drawRectangle({ x: margin, y: y - 5, width: tw, height: 20, color: panelBg });
      page.drawText(safePdfText(it.description).slice(0, 52), { x: margin + 8, y, size: 8.8, font: fontRegular, color: ink });
      page.drawText(String(it.quantity), { x: margin + 300, y, size: 8.8, font: fontRegular, color: ink });
      page.drawText(`$${Number(it.unitPrice).toFixed(2)}`, { x: margin + 365, y, size: 8.8, font: fontRegular, color: ink });
      page.drawText(`$${lineAmt.toFixed(2)}`, { x: margin + 438, y, size: 8.8, font: fontBold, color: ink });
      y -= 20;
    }

    y -= 18;
    page.drawText(safePdfText(`ACH / Wire Settlement: ${doc.iban || "Provided separately"} · ${doc.bankName || ""}`), {
      x: margin,
      y,
      size: 8.8,
      font: fontBold,
      color: ink,
    });
    y -= 16;
    page.drawText(
      "W-9 Compliance Notice: Statement prepared for IRS Form 1099-NEC reconciliation & Schedule C records (not an official IRS e-file copy).",
      { x: margin, y, size: 8, font: fontRegular, color: muted }
    );

    if (options.watermarked) {
      page.drawText("DOCCRAFTLY DRAFT WATERMARK", {
        x: 90,
        y: 320,
        size: 32,
        font: fontBold,
        color: cobalt,
        opacity: 0.14,
        rotate: degrees(34),
      });
    }
    const pdfBytes = await pdfDoc.save();
    return { pdfBytes, xmlString: null };
  }

  // Header left: Optional Company Logo + Seller
  let y = height - 48;
  if (doc.sellerLogoDataUrl && /^data:image\/(png|jpeg|jpg);base64,/i.test(doc.sellerLogoDataUrl)) {
    try {
      const isPng = /^data:image\/png;base64,/i.test(doc.sellerLogoDataUrl);
      const b64 = doc.sellerLogoDataUrl.split(",")[1] || "";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
      const scaled = embedded.scaleToFit(108, 34);
      page.drawImage(embedded, { x: margin, y: y - scaled.height + 10, width: scaled.width, height: scaled.height });
      y -= scaled.height + 8;
    } catch {
      // ignore invalid logo image
    }
  }
  page.drawText(safePdfText(doc.sellerName || "Seller Name"), {
    x: margin,
    y,
    size: 16,
    font: fontBold,
    color: ink,
  });
  y -= 16;
  const sellerLoc = formatLocationLine(doc.sellerPostal, doc.sellerCity, doc.sellerCountry, doc.sellerAddress);
  const sellerLines = [
    doc.sellerAddress,
    sellerLoc,
    doc.sellerVatId ? `${doc.taxLabel ? `${doc.taxLabel} / Tax ID` : "VAT / Tax ID"}: ${doc.sellerVatId}` : "",
    doc.mode === "japan-invoice" && doc.japanRegNumber ? `Qualified Invoice Reg: ${doc.japanRegNumber}` : "",
    doc.sellerEmail,
  ].filter(Boolean);

  for (const line of sellerLines) {
    page.drawText(safePdfText(line), { x: margin, y, size: 9, font: fontRegular, color: muted });
    y -= 13;
  }

  // Header right: Document title & metadata badge
  const rightX = width - margin - 205;
  let ry = height - 48;
  const badgeLabel =
    doc.mode === "eu-einvoice"
      ? `EN 16931 · ${doc.euProfile.toUpperCase()}`
      : doc.mode === "japan-invoice"
      ? "JAPAN QUALIFIED INVOICE"
      : doc.mode === "regional-tax"
      ? doc.regionalStandard || "REGIONAL TAX INVOICE"
      : doc.mode === "commercial-export"
      ? `EXPORT · ${doc.incoterm}`
      : doc.payslipMode === "payslip"
      ? "PAYSLIP STATEMENT"
      : "OFFICIAL RECEIPT";

  page.drawRectangle({ x: rightX, y: ry - 4, width: 205, height: 20, color: panelBg, borderColor: cobalt, borderWidth: 0.8 });
  page.drawText(safePdfText(badgeLabel).slice(0, 34), { x: rightX + 8, y: ry + 2, size: 8.3, font: fontBold, color: cobalt });

  ry -= 24;
  page.drawText(safePdfText(doc.docTitle || "INVOICE").slice(0, 26), { x: rightX, y: ry, size: 14, font: fontBold, color: ink });
  ry -= 16;
  const metaRows: [string, string][] = [
    ["Document No:", doc.invoiceNumber || "INV-2026-0001"],
    ["Issue Date:", doc.issueDate || ""],
    ["Due Date:", doc.dueDate || ""],
    ["Currency:", currency],
  ];
  if (doc.buyerReference) metaRows.push(["Buyer Ref:", doc.buyerReference]);
  if (doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" && doc.payPeriod) {
    metaRows.push(["Pay Period:", doc.payPeriod]);
  }
  for (const [k, v] of metaRows) {
    page.drawText(safePdfText(k), { x: rightX, y: ry, size: 8.5, font: fontBold, color: muted });
    page.drawText(safePdfText(v), { x: rightX + 78, y: ry, size: 8.5, font: fontRegular, color: ink });
    ry -= 12.5;
  }

  // Divider
  let cursorY = Math.min(y, ry) - 14;
  page.drawLine({ start: { x: margin, y: cursorY }, end: { x: width - margin, y: cursorY }, thickness: 1, color: border });
  cursorY -= 18;

  // Buyer & Trade Details box
  page.drawRectangle({
    x: margin,
    y: cursorY - 68,
    width: width - margin * 2,
    height: 76,
    color: panelBg,
    borderColor: border,
    borderWidth: 0.75,
  });

  page.drawText(
    doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? "EMPLOYEE / RECIPIENT" : "BILL TO / BUYER",
    { x: margin + 12, y: cursorY - 6, size: 8, font: fontBold, color: cobalt }
  );
  page.drawText(safePdfText(doc.buyerName || "Buyer Name"), {
    x: margin + 12,
    y: cursorY - 20,
    size: 10.5,
    font: fontBold,
    color: ink,
  });
  page.drawText(safePdfText(doc.buyerAddress || ""), { x: margin + 12, y: cursorY - 34, size: 9, font: fontRegular, color: muted });
  const buyerLoc = formatLocationLine(doc.buyerPostal, doc.buyerCity, doc.buyerCountry, doc.buyerAddress);
  if (buyerLoc) {
    page.drawText(safePdfText(buyerLoc), {
      x: margin + 12,
      y: cursorY - 47,
      size: 9,
      font: fontRegular,
      color: muted,
    });
  }
  if (doc.buyerVatId) {
    page.drawText(safePdfText(`Tax / VAT ID: ${doc.buyerVatId}`), {
      x: margin + 12,
      y: cursorY - 60,
      size: 8.5,
      font: fontRegular,
      color: ink,
    });
  }

  // Right side of info box
  const midX = margin + 275;
  if (doc.mode === "commercial-export") {
    page.drawText("EXPORT & CUSTOMS DETAILS", { x: midX, y: cursorY - 6, size: 8, font: fontBold, color: teal });
    page.drawText(safePdfText(`Incoterm: ${doc.incoterm}   Origin: ${doc.countryOfOrigin || "DE"}`), {
      x: midX,
      y: cursorY - 22,
      size: 8.5,
      font: fontRegular,
      color: ink,
    });
    page.drawText(safePdfText(`Port of Loading: ${doc.portOfLoading || "Hamburg"}`), {
      x: midX,
      y: cursorY - 35,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(safePdfText(`Port of Discharge: ${doc.portOfDischarge || "New York"}`), {
      x: midX,
      y: cursorY - 48,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(
      safePdfText(`Cartons: ${totals.totalCartons}  Net: ${totals.totalNetWeightKg} kg  Gross: ${totals.totalGrossWeightKg} kg`),
      { x: midX, y: cursorY - 61, size: 8.5, font: fontBold, color: ink }
    );
  } else if (doc.mode === "japan-invoice") {
    page.drawText("QUALIFIED INVOICE SYSTEM (NTA)", { x: midX, y: cursorY - 6, size: 8, font: fontBold, color: teal });
    page.drawText(safePdfText(`Registration No: ${doc.japanRegNumber || "T1234567890123"}`), {
      x: midX,
      y: cursorY - 22,
      size: 9,
      font: fontBold,
      color: ink,
    });
    page.drawText("Tax split: 8% Reduced & 10% Standard Consumption Tax", {
      x: midX,
      y: cursorY - 36,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(safePdfText(`Type: ${doc.japanDocType === "receipt" ? "Ryoshusho Receipt" : "Tekikaku Seikyusho"}`), {
      x: midX,
      y: cursorY - 49,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
  } else {
    page.drawText("PAYMENT & COMPLIANCE", { x: midX, y: cursorY - 6, size: 8, font: fontBold, color: teal });
    page.drawText(safePdfText(`Account / IBAN: ${doc.iban || "Not provided"}`).slice(0, 44), {
      x: midX,
      y: cursorY - 22,
      size: 8.5,
      font: fontRegular,
      color: ink,
    });
    page.drawText(safePdfText(`BIC: ${doc.bic || "-"}   Bank: ${doc.bankName || "-"}`).slice(0, 44), {
      x: midX,
      y: cursorY - 35,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
    page.drawText(
      safePdfText(
        doc.mode === "eu-einvoice"
          ? "Embedded XML: factur-x.xml (EN 16931 CII)"
          : doc.mode === "regional-tax"
          ? `Standard: ${doc.regionalStandard || "Regional Tax Invoice"}`
          : `Ref: ${doc.paymentNote || doc.invoiceNumber}`
      ).slice(0, 44),
      { x: midX, y: cursorY - 48, size: 8.5, font: fontBold, color: teal }
    );
  }

  cursorY -= 92;

  // Table header
  const tableWidth = width - margin * 2;
  const taxColLabel = doc.taxLabel ? `${doc.taxLabel} %` : "Tax %";
  page.drawRectangle({ x: margin, y: cursorY - 4, width: tableWidth, height: 22, color: ink });
  const cols =
    doc.mode === "commercial-export"
      ? [
          { label: "Description & HS Code", x: margin + 8 },
          { label: "Qty", x: margin + 250 },
          { label: "Unit Price", x: margin + 300 },
          { label: "Net/Gross kg", x: margin + 372 },
          { label: "Line Total", x: margin + 440 },
        ]
      : [
          { label: "Description", x: margin + 8 },
          { label: "Qty", x: margin + 275 },
          { label: "Unit Price", x: margin + 325 },
          { label: taxColLabel, x: margin + 390 },
          { label: "Line Total", x: margin + 440 },
        ];

  for (const col of cols) {
    page.drawText(safePdfText(col.label), { x: col.x, y: cursorY + 3, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  }
  cursorY -= 20;

  // Table rows
  for (let i = 0; i < doc.items.length && cursorY > 210; i++) {
    const item = doc.items[i];
    const lineNet = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
    if (i % 2 === 1) {
      page.drawRectangle({ x: margin, y: cursorY - 5, width: tableWidth, height: 20, color: panelBg });
    }
    const desc =
      doc.mode === "commercial-export" && item.hsCode
        ? `${item.description} [HS ${item.hsCode}]`
        : item.description;
    page.drawText(safePdfText(desc).slice(0, 48), { x: cols[0].x, y: cursorY, size: 8.8, font: fontRegular, color: ink });
    page.drawText(String(item.quantity), { x: cols[1].x, y: cursorY, size: 8.8, font: fontRegular, color: ink });
    page.drawText(Number(item.unitPrice).toFixed(2), { x: cols[2].x, y: cursorY, size: 8.8, font: fontRegular, color: ink });
    if (doc.mode === "commercial-export") {
      page.drawText(`${item.netWeightKg || 0}/${item.grossWeightKg || 0}`, {
        x: cols[3].x,
        y: cursorY,
        size: 8.5,
        font: fontRegular,
        color: muted,
      });
    } else {
      const rate = doc.smallBusinessExempt || doc.reverseCharge ? 0 : item.taxRate;
      page.drawText(`${rate}%`, { x: cols[3].x, y: cursorY, size: 8.8, font: fontRegular, color: muted });
    }
    page.drawText(fmt(lineNet), { x: cols[4].x, y: cursorY, size: 8.8, font: fontBold, color: ink });
    cursorY -= 20;
  }

  page.drawLine({ start: { x: margin, y: cursorY + 6 }, end: { x: width - margin, y: cursorY + 6 }, thickness: 0.8, color: border });
  cursorY -= 12;

  // Totals block on the right
  const sumX = width - margin - 210;
  let sy = cursorY;
  page.drawText("Subtotal (Net):", { x: sumX, y: sy, size: 9, font: fontRegular, color: muted });
  page.drawText(fmt(totals.netTotal), { x: sumX + 115, y: sy, size: 9, font: fontBold, color: ink });
  sy -= 15;

  const taxName = doc.taxLabel || (doc.mode === "japan-invoice" ? "Tax" : "VAT");
  for (const b of totals.taxBreakdown) {
    const label = `${taxName} ${b.rate}% (Basis ${b.basis.toFixed(2)}):`;
    page.drawText(safePdfText(label), { x: sumX, y: sy, size: 8.5, font: fontRegular, color: muted });
    page.drawText(fmt(b.tax), { x: sumX + 115, y: sy, size: 8.5, font: fontRegular, color: ink });
    sy -= 14;
  }

  if (doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" && totals.deductionsTotal > 0) {
    page.drawText("Total Deductions:", { x: sumX, y: sy, size: 9, font: fontRegular, color: muted });
    page.drawText(`-${fmt(totals.deductionsTotal)}`, { x: sumX + 115, y: sy, size: 9, font: fontRegular, color: ink });
    sy -= 15;
  }

  page.drawRectangle({ x: sumX - 6, y: sy - 6, width: 216, height: 24, color: cobalt });
  const finalLabel = doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? "NET PAYABLE:" : "GRAND TOTAL:";
  const finalAmount = doc.mode === "receipt-payslip" && doc.payslipMode === "payslip" ? totals.netPay : totals.grossTotal;
  page.drawText(finalLabel, { x: sumX + 4, y: sy + 2, size: 10, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText(fmt(finalAmount), { x: sumX + 110, y: sy + 2, size: 10, font: fontBold, color: rgb(1, 1, 1) });

  // Bottom-left QR code (SEPA GiroCode for EUR EN 16931, Swiss QR-Bill for CH, ZATCA TLV for SA)
  const qr = resolveQrForDocument(doc, totals.grossTotal, totals.taxTotal);
  if (qr) {
    const qrBoxSize = 90;
    const cellSize = qrBoxSize / qr.matrix.length;
    const qrX = margin;
    const qrTopY = cursorY + 4;
    const qrColor = qr.darkHex === "#064e3b" ? rgb(6 / 255, 78 / 255, 59 / 255) : ink;

    page.drawText(safePdfText(qr.title), { x: qrX, y: qrTopY + 8, size: 8, font: fontBold, color: cobalt });
    for (let r = 0; r < qr.matrix.length; r++) {
      for (let c = 0; c < qr.matrix.length; c++) {
        if (qr.matrix[r][c]) {
          page.drawRectangle({
            x: qrX + c * cellSize,
            y: qrTopY - (r + 1) * cellSize,
            width: cellSize + 0.1,
            height: cellSize + 0.1,
            color: qrColor,
          });
        }
      }
    }
    if (qr.swissCross) {
      const box = qrBoxSize * 0.14;
      const cx = qrX + qrBoxSize / 2;
      const cy = qrTopY - qrBoxSize / 2;
      page.drawRectangle({ x: cx - box / 2 - 1.5, y: cy - box / 2 - 1.5, width: box + 3, height: box + 3, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: cx - box / 2, y: cy - box / 2, width: box, height: box, color: rgb(0, 0, 0) });
      page.drawRectangle({ x: cx - box * 0.31, y: cy - box * 0.11, width: box * 0.62, height: box * 0.22, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: cx - box * 0.11, y: cy - box * 0.31, width: box * 0.22, height: box * 0.62, color: rgb(1, 1, 1) });
    }
    page.drawText(safePdfText(qr.subtitle), { x: qrX, y: qrTopY - qrBoxSize - 11, size: 7.5, font: fontRegular, color: muted });
  }

  // Notes & Legal footer
  let footerY = 78;
  if (doc.smallBusinessExempt) {
    page.drawText("Tax Notice: VAT exempt small business pursuant to Section 19 UStG (Kleinunternehmerregelung).", {
      x: margin,
      y: footerY,
      size: 8.5,
      font: fontBold,
      color: ink,
    });
    footerY -= 14;
  } else if (doc.reverseCharge) {
    page.drawText("Tax Notice: Reverse Charge applies (EU VAT Directive Art. 196). VAT payable by recipient.", {
      x: margin,
      y: footerY,
      size: 8.5,
      font: fontBold,
      color: ink,
    });
    footerY -= 14;
  }

  if (doc.notes) {
    page.drawText(safePdfText(`Notes: ${doc.notes}`).slice(0, 105), {
      x: margin,
      y: footerY,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
  }

  page.drawLine({ start: { x: margin, y: 42 }, end: { x: width - margin, y: 42 }, thickness: 0.6, color: border });
  page.drawText(
    safePdfText(
      `Generated with DocCraftly (doccraftly.org) · ${doc.invoiceNumber} · ${
        doc.mode === "eu-einvoice"
          ? "PDF/A-3b + EN 16931 CII XML"
          : doc.mode === "regional-tax"
          ? doc.regionalStandard || "Regional Tax Compliance PDF"
          : "Compliance Document"
      }`
    ),
    { x: margin, y: 26, size: 7.8, font: fontRegular, color: muted }
  );

  // Diagonal watermark if free draft export
  if (options.watermarked) {
    page.drawText("DOCCRAFTLY DRAFT WATERMARK", {
      x: 90,
      y: 320,
      size: 32,
      font: fontBold,
      color: cobalt,
      opacity: 0.14,
      rotate: degrees(34),
    });
  }

  const pdfBytes = await pdfDoc.save();
  return { pdfBytes, xmlString };
}

// --- Pure TypeScript Store-Mode ZIP Archive Builder (for PDF + XML Batch Export) ---

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function createZipArchive(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = new TextEncoder().encode(file.name);
    const data = file.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of [...localParts, ...centralParts, eocd]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}
