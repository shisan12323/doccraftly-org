import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import { computeTotals, generateEn16931CiiXml, type DocumentPayload } from "@/lib/einvoice-xml";
import { buildEpcGiroCodePayload, encodeQrMatrix } from "@/lib/girocode";

// Sanitize text for WinAnsi standard PDF fonts (replaces unsupported non-Latin glyphs cleanly)
function safePdfText(input: string): string {
  return String(input ?? "")
    .replace(/€/g, "EUR ")
    .replace(/¥/g, "JPY ")
    .replace(/£/g, "GBP ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function buildCompliancePdf(
  doc: DocumentPayload,
  options: { watermarked: boolean }
): Promise<{ pdfBytes: Uint8Array; xmlString: string | null }> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const cobalt = rgb(29 / 255, 78 / 255, 216 / 255);
  const teal = rgb(13 / 255, 148 / 255, 136 / 255);
  const ink = rgb(15 / 255, 23 / 255, 42 / 255);
  const muted = rgb(100 / 255, 116 / 255, 139 / 255);
  const border = rgb(226 / 255, 232 / 255, 240 / 255);
  const panelBg = rgb(246 / 255, 248 / 255, 251 / 255);

  const totals = computeTotals(doc);
  const currency = (doc.currency || "EUR").toUpperCase();
  const fmt = (n: number) => `${currency} ${n.toFixed(2)}`;

  let xmlString: string | null = null;

  // Embed real UN/CEFACT CII XML inside the PDF for EU EN 16931 mode (ZUGFeRD 2.3 / Factur-X)
  if (doc.mode === "eu-einvoice") {
    xmlString = generateEn16931CiiXml(doc);
    const xmlBytes = new TextEncoder().encode(xmlString);
    await pdfDoc.attach(xmlBytes, "factur-x.xml", {
      mimeType: "application/xml",
      description: "EN 16931 Cross-Industry Invoice XML (ZUGFeRD 2.3 / Factur-X / XRechnung)",
      creationDate: new Date(),
      modificationDate: new Date(),
    });
  }

  pdfDoc.setTitle(safePdfText(`${doc.docTitle || "Compliance Document"} ${doc.invoiceNumber}`));
  pdfDoc.setAuthor(safePdfText(doc.sellerName || "DocCraftly"));
  pdfDoc.setCreator("DocCraftly Compliance Engine (doccraftly.org)");
  pdfDoc.setProducer("DocCraftly PDF/A-3 Builder");

  const { width, height } = page.getSize();
  const margin = 44;

  // Top accent bar
  page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: cobalt });

  // Header left: Seller
  let y = height - 48;
  page.drawText(safePdfText(doc.sellerName || "Seller Name"), {
    x: margin,
    y,
    size: 16,
    font: fontBold,
    color: ink,
  });
  y -= 16;
  const sellerLines = [
    doc.sellerAddress,
    `${doc.sellerPostal} ${doc.sellerCity}, ${doc.sellerCountry}`.trim(),
    doc.sellerVatId ? `VAT / Tax ID: ${doc.sellerVatId}` : "",
    doc.mode === "japan-invoice" && doc.japanRegNumber ? `Qualified Invoice Reg: ${doc.japanRegNumber}` : "",
    doc.sellerEmail,
  ].filter(Boolean);

  for (const line of sellerLines) {
    page.drawText(safePdfText(line), { x: margin, y, size: 9, font: fontRegular, color: muted });
    y -= 13;
  }

  // Header right: Document title & metadata badge
  const rightX = width - margin - 200;
  let ry = height - 48;
  const badgeLabel =
    doc.mode === "eu-einvoice"
      ? `EN 16931 · ${doc.euProfile.toUpperCase()}`
      : doc.mode === "japan-invoice"
      ? "JAPAN QUALIFIED INVOICE"
      : doc.mode === "commercial-export"
      ? `EXPORT · ${doc.incoterm}`
      : doc.payslipMode === "payslip"
      ? "PAYSLIP STATEMENT"
      : "OFFICIAL RECEIPT";

  page.drawRectangle({ x: rightX, y: ry - 4, width: 200, height: 20, color: panelBg, borderColor: cobalt, borderWidth: 0.8 });
  page.drawText(safePdfText(badgeLabel), { x: rightX + 8, y: ry + 2, size: 8.5, font: fontBold, color: cobalt });

  ry -= 24;
  page.drawText(safePdfText(doc.docTitle || "INVOICE"), { x: rightX, y: ry, size: 15, font: fontBold, color: ink });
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
  page.drawText(safePdfText(`${doc.buyerPostal} ${doc.buyerCity}, ${doc.buyerCountry}`.trim()), {
    x: margin + 12,
    y: cursorY - 47,
    size: 9,
    font: fontRegular,
    color: muted,
  });
  if (doc.buyerVatId) {
    page.drawText(safePdfText(`VAT ID: ${doc.buyerVatId}`), {
      x: margin + 12,
      y: cursorY - 60,
      size: 8.5,
      font: fontRegular,
      color: ink,
    });
  }

  // Right side of info box: Export / Compliance summary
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
      safePdfText(
        `Cartons: ${totals.totalCartons}  Net: ${totals.totalNetWeightKg} kg  Gross: ${totals.totalGrossWeightKg} kg`
      ),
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
    page.drawText(safePdfText(`IBAN: ${doc.iban || "Not provided"}`), {
      x: midX,
      y: cursorY - 22,
      size: 8.5,
      font: fontRegular,
      color: ink,
    });
    page.drawText(safePdfText(`BIC: ${doc.bic || "-"}   Bank: ${doc.bankName || "-"}`), {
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
          : `Ref: ${doc.paymentNote || doc.invoiceNumber}`
      ),
      { x: midX, y: cursorY - 48, size: 8.5, font: fontBold, color: teal }
    );
  }

  cursorY -= 92;

  // Table header
  const tableWidth = width - margin * 2;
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
          { label: "Tax %", x: margin + 395 },
          { label: "Line Total", x: margin + 440 },
        ];

  for (const col of cols) {
    page.drawText(col.label, { x: col.x, y: cursorY + 3, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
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

  for (const b of totals.taxBreakdown) {
    const label = doc.mode === "japan-invoice" ? `Tax ${b.rate}% (on ${b.basis.toFixed(0)}):` : `VAT ${b.rate}% (Basis ${b.basis.toFixed(2)}):`;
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

  // Left side bottom: Real scannable EPC GiroCode QR for EU E-Invoice when IBAN is present
  if (doc.mode === "eu-einvoice" && doc.iban.replace(/\s+/g, "").length >= 12) {
    const giroPayload = buildEpcGiroCodePayload({
      beneficiaryName: doc.sellerName,
      iban: doc.iban,
      bic: doc.bic,
      amountEur: totals.grossTotal,
      remittanceText: doc.paymentNote || doc.invoiceNumber,
    });
    const matrix = encodeQrMatrix(giroPayload);
    const qrBoxSize = 84;
    const cellSize = qrBoxSize / matrix.length;
    const qrX = margin;
    const qrTopY = cursorY + 4;

    page.drawText("EPC GiroCode (SEPA QR)", { x: qrX, y: qrTopY + 8, size: 8, font: fontBold, color: cobalt });
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (matrix[r][c]) {
          page.drawRectangle({
            x: qrX + c * cellSize,
            y: qrTopY - (r + 1) * cellSize,
            width: cellSize + 0.1,
            height: cellSize + 0.1,
            color: ink,
          });
        }
      }
    }
    page.drawText("Scan with EU banking app", { x: qrX, y: qrTopY - qrBoxSize - 11, size: 7.5, font: fontRegular, color: muted });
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
        doc.mode === "eu-einvoice" ? "PDF/A-3 + EN 16931 CII XML" : "Compliance Document"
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
      color: rgb(29 / 255, 78 / 255, 216 / 255),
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

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + name)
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
