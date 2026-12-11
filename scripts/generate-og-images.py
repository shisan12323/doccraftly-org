#!/usr/bin/env python3
"""
Generate 31 unique 1200x630 Nordic Ledger Cobalt & Crisp Slate PNG illustrations
for DocCraftly (doccraftly.org): home.png, pricing.png, about.png, and all 28
template pages in public/og/templates/<slug>.png.
"""

import hashlib
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OG_DIR = ROOT / "public" / "og"
TPL_DIR = OG_DIR / "templates"
OG_DIR.mkdir(parents=True, exist_ok=True)
TPL_DIR.mkdir(parents=True, exist_ok=True)

W, H = 1200, 630

FONT_CANDIDATES_BOLD = [
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]
FONT_CANDIDATES_REG = [
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]
FONT_CANDIDATES_MONO = [
    "/System/Library/Fonts/Supplemental/Courier New Bold.ttf",
    "/System/Library/Fonts/Menlo.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
]


def load_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                continue
    return ImageFont.load_default()


FONT_BRAND = load_font(FONT_CANDIDATES_BOLD, 26)
FONT_BADGE = load_font(FONT_CANDIDATES_BOLD, 19)
FONT_H1 = load_font(FONT_CANDIDATES_BOLD, 44)
FONT_SUB = load_font(FONT_CANDIDATES_REG, 22)
FONT_CARD_TITLE = load_font(FONT_CANDIDATES_BOLD, 20)
FONT_CARD_BODY = load_font(FONT_CANDIDATES_REG, 17)
FONT_MONO = load_font(FONT_CANDIDATES_MONO, 15)

PALETTES = {
    "eu": ("#1d4ed8", "#0d9488", "#eff6ff", "#0f172a"),
    "val": ("#0d9488", "#1d4ed8", "#f0fdfa", "#0f172a"),
    "jp": ("#1e40af", "#0f766e", "#eef2ff", "#0f172a"),
    "exp": ("#0369a1", "#0d9488", "#f0f9ff", "#0f172a"),
    "rec": ("#1d4ed8", "#334155", "#f1f5f9", "#0f172a"),
    "vat": ("#2563eb", "#0d9488", "#eff6ff", "#0f172a"),
}

PAGES = [
    ("home", "eu", "EU EN 16931 · ZUGFeRD 2.3 · XRechnung 3.0 · Japan Invoice", "DocCraftly Compliance Workbench", "PDF/A-3 + Embedded CII XML, EPC GiroCode SEPA QR & Export Docs", "DC-2026-1042", ["factur-x.xml EMBEDDED", "EPC069-12 GIROCODE QR", "BT-1..BT-112 VERIFIED", "28 GLOBAL TEMPLATES"]),
    ("pricing", "vat", "ZERO SUBSCRIPTIONS · PERMANENT CREDITS", "One-Time Credit Packs", "Starter $19 (25) · Business $39 (100) · Tax Desk $79 (300)", "PACK-2026", ["STARTER · $19 / 25 CREDITS", "BUSINESS · $39 / 100 CREDITS", "TAX DESK · $79 / 300 CREDITS", "7-DAY MONEY-BACK GUARANTEE"]),
    ("about", "val", "PRIVACY-FIRST · BROWSER-NATIVE ENGINE", "Built for Statutory Invoicing", "Local PDF/A-3, XML Validation & Private Cloudflare R2 Archiving", "ABOUT-DC", ["100% LOCAL BROWSER ENGINE", "EN 16931 UN/CEFACT CII", "JAPAN NTA T+13 TAX SPLIT", "INCOTERMS 2020 EXPORT"]),
]

TEMPLATES = [
    ("zugferd-invoice-generator", "eu", "ZUGFeRD 2.3 · EN 16931", "ZUGFeRD 2.3 Invoice Generator", "Hybrid PDF/A-3 + Embedded factur-x.xml + EPC GiroCode QR", "ZG-2026-01", ["urn:cen.eu:en16931:2017", "factur-x.xml Attached", "SEPA GiroCode QR", "German B2B 2025-2027"]),
    ("xrechnung-xml-generator", "eu", "XRechnung 3.0 · KoSIT", "XRechnung 3.0 XML Generator", "Pure UN/CEFACT CII XML with Mandatory Leitweg-ID (BT-10)", "XR-2026-02", ["KoSIT XRechnung 3.0 URN", "Leitweg-ID BT-10 Ready", "BT-34 Seller URI Email", "ZRE & OZG-RE Compatible"]),
    ("factur-x-invoice-maker", "eu", "Factur-X 1.07 · France", "Factur-X Invoice Maker", "French Hybrid PDF/A-3 Ready for Chorus Pro & PDP 2026", "FX-2026-03", ["Factur-X EN 16931 XML", "TVA 20% / 10% / 5.5%", "Chorus Pro & PDP Ready", "SEPA IBAN + QR Block"]),
    ("en-16931-einvoice-validator", "val", "EN 16931 · CII & UBL", "EN 16931 E-Invoice Validator", "Local Browser XML & PDF/A-3 Attachment Extractor & Reader", "VAL-2026-04", ["Extracts PDF/A-3 XML", "Checks BT-1, BT-2, BT-5", "Line Sum Reconciliation", "Zero Server Uploads"]),
    ("girocode-sepa-qr-invoice", "eu", "EPC069-12 · SEPA QR", "GiroCode SEPA QR Invoice", "Scannable BCD v002 EUR Transfer QR Code on Every Invoice", "GC-2026-05", ["EPC069-12 BCD v002", "ISO/IEC 18004 Level M", "Live Vector SVG + PDF", "EU Banking App Ready"]),
    ("kleinunternehmer-rechnung-19-ustg", "eu", "§ 19 UStG · 0% MwSt", "Kleinunternehmer Rechnung", "German Small Business VAT-Exempt Invoice + Category E XML", "KU-2026-06", ["0% VAT Locked", "§ 19 UStG Legal Clause", "XML CategoryCode E", "Steuernummer + GiroCode"]),
    ("german-rechnung-vorlage-pdf", "eu", "§ 14 UStG · 19% & 7%", "German Rechnung Vorlage PDF", "Audit-Proof German Invoice with Mixed 19% & 7% MwSt Split", "DE-2026-07", ["All § 14 UStG Fields", "19% & 7% MwSt Split", "ZUGFeRD Hybrid XML", "GoBD Friendly PDF/A-3"]),
    ("french-facture-electronique-2026", "eu", "DGFiP 2026 · Factur-X", "Facture Electronique 2026", "Compliant French B2B Electronic Invoice with Embedded XML", "FR-2026-08", ["DGFiP 2026 Mandate", "SIREN & TVA Intra-EU", "Embedded factur-x.xml", "Autoliquidation Support"]),
    ("japan-qualified-invoice-maker", "jp", "適格請求書 · NTA", "Japan Qualified Invoice Maker", "T+13-Digit Registration Check & 8% / 10% Consumption Tax", "JP-2026-09", ["T+13 Digit Live Check", "8% Reduced Tax Bucket", "10% Standard Tax Bucket", "JPY Qualified PDF"]),
    ("japan-ryoshusho-receipt-generator", "jp", "適格領収書 · Ryoshusho", "Japan Ryoshusho Receipt", "Qualified Simplified Tax Receipt with 8% & 10% Split", "RC-2026-10", ["Qualified Receipt Format", "T+13 Issuer Validation", "8% & 10% Tax Totals", "Corporate Expense Ready"]),
    ("commercial-invoice-export-pdf", "exp", "Incoterms 2020 · HS", "Commercial Invoice Export", "Customs Invoice with HS Codes, Incoterms & Gross/Net Weights", "CI-2026-11", ["6-10 Digit HS Codes", "FOB / CIF / DDP / EXW", "Net & Gross Weight kg", "DHL / FedEx / Ocean"]),
    ("export-packing-list-generator", "exp", "Freight & Customs", "Export Packing List Generator", "Carton Counts, HS Codes & Port-to-Port Weight Manifest", "PL-2026-12", ["Auto Carton Totals", "Net & Gross kg Sum", "Port Loading/Discharge", "Bill of Lading Match"]),
    ("proforma-invoice-template", "exp", "Pre-Shipment · Trade", "Proforma Invoice Template", "Advance Deposit, Letter of Credit & Customs Pre-Clearance", "PF-2026-13", ["Clear Proforma Header", "Incoterms & Origin", "Wire Deposit Details", "Multi-Currency Totals"]),
    ("freelance-invoice-generator", "vat", "Freelance · Global", "Freelance Invoice Generator", "Hourly, Daily & Fixed-Fee Client Billing with Optional XML", "FL-2026-14", ["HUR / DAY / Fixed Units", "Multi-Currency EUR/USD", "VAT or 0% Exempt", "SEPA GiroCode Included"]),
    ("contractor-timesheet-invoice", "vat", "Time & Materials", "Contractor Timesheet Invoice", "Itemized Weekly Hours, PO References & Tax Automation", "CT-2026-15", ["Decimal Hours Support", "Buyer PO Ref (BT-10)", "Multi-Rate T&M Lines", "Enterprise AP Ready"]),
    ("credit-note-gutschrift-maker", "eu", "Gutschrift · Avoir", "Credit Note & Gutschrift", "Audit-Proof Invoice Adjustments & VAT Reversals in PDF/XML", "CN-2026-16", ["Unique Credit Number", "Original Invoice Ref", "Exact VAT Reversal", "EU Audit Compliant"]),
    ("purchase-order-generator", "exp", "B2B Procurement", "Purchase Order (PO) Generator", "Formal Vendor POs with SKU Pricing, Incoterms & Delivery", "PO-2026-17", ["Unique PO Numbering", "3-Way Match Ready", "Incoterms & Port Terms", "Multi-Currency Spend"]),
    ("delivery-note-lieferschein", "exp", "Lieferschein · POD", "Delivery Note & Lieferschein", "Physical Dispatch Proof with Cartons & Weight Manifest", "DN-2026-18", ["Lieferschein A4 Layout", "Carton & Weight Sum", "Customer PO Reference", "Warehouse Receiving"]),
    ("sales-receipt-generator", "rec", "Payment Proof", "Sales Receipt Generator PDF", "Itemized Paid-in-Full Receipts with Tax & Reference IDs", "SR-2026-19", ["Numbered Receipt PDF", "Auto Tax Calculation", "Payment Method Notes", "Mobile-First Creation"]),
    ("rent-receipt-generator", "rec", "Landlord & Tenant", "Rent Receipt Generator PDF", "Monthly Base Rent, Utilities & Parking Payment Proof", "RR-2026-20", ["Property & Period Info", "Rent + Utilities Split", "0% Residential / VAT", "Tax & Visa Proof Ready"]),
    ("german-lohnabrechnung-payslip", "rec", "Lohnabrechnung", "German Lohnabrechnung PDF", "Gross-to-Net Salary Statement with Statutory Deductions", "LP-2026-21", ["Brutto-Netto Layout", "Lohnsteuer & Social", "Employee ID & Period", "Local Browser Privacy"]),
    ("japan-kyuyo-meisai-payslip", "rec", "給与明細 · JPY", "Japan Kyuyo Meisai Payslip", "Monthly JPY Salary Statement with Shakai Hoken & Tax", "KM-2026-22", ["JPY Earnings & Commute", "Health & Pension Lines", "Shotokuzei & Juminzei", "Auto Net Take-Home"]),
    ("uk-vat-invoice-template", "vat", "HMRC · 20% VAT", "UK VAT Invoice Template", "GBP Invoices with GB VAT Number & 20% / 5% / 0% Split", "UK-2026-23", ["HMRC Mandatory Fields", "20% / 5% / 0% VAT", "GBP Native Currency", "MTD Digital Record"]),
    ("spain-factura-verifactu-template", "eu", "Spain · IVA 21%", "Spain Factura VeriFactu Ready", "NIF/CIF Tax IDs, 21%/10%/4% IVA & EN 16931 CII XML", "ES-2026-24", ["NIF / CIF / ES-VAT", "21% / 10% / 4% IVA", "Embedded EN 16931 XML", "SEPA GiroCode QR"]),
    ("brazil-recibo-pagamento-pdf", "rec", "Brazil · BRL", "Brazil Recibo de Pagamento", "Clean BRL Service & PIX Payment Receipts with CPF/CNPJ", "BR-2026-25", ["BRL Native Formatting", "CPF / CNPJ Tax IDs", "PIX Reference Notes", "Instant Mobile PDF"]),
    ("construction-progress-invoice", "vat", "Abschlagsrechnung", "Construction Progress Invoice", "Phase Milestones, Labor/Materials & Reverse Charge Ready", "CP-2026-26", ["Phase & Draw Tracking", "Labor vs Materials", "§ 13b Reverse Charge", "Site Ref BT-10"]),
    ("consulting-retainer-invoice", "vat", "Monthly Retainer", "Consulting Retainer Invoice", "Executive Monthly Advisory & Fractional Leadership Billing", "CR-2026-27", ["Retainer + Overage", "Engagement PO Ref", "Nordic Ledger Polish", "EN 16931 XML Ready"]),
    ("saas-b2b-vat-reverse-charge", "eu", "EU Art. 196 · Cat AE", "SaaS B2B VAT Reverse Charge", "Cross-Border EU 0% VAT Invoices with CategoryCode AE XML", "RC-2026-28", ["0% VAT Art. 196 Clause", "XML CategoryCode AE", "Dual EU VAT IDs", "Annual Enterprise Wire"]),
    ("us-pay-stub-generator-tax-calculator", "rec", "US Payroll · FICA", "US Pay Stub Generator PDF", "Gross-to-Net Earnings Statements with Federal, FICA & Medicare", "US-2026-29", ["Gross-to-Net Auto Calc", "Federal & State Tax", "FICA 6.2% + Med 1.45%", "100% Local Browser PDF"]),
    ("hotel-restaurant-itemized-receipt-maker", "rec", "Travel & Hospitality", "Hotel & Restaurant Receipt", "Itemized Folio & Dining Tax Receipts for Expense Reports", "HR-2026-30", ["Room & Meal Line Split", "Sales Tax & VAT Ready", "Concur & Expensify PDF", "Multi-Currency Totals"]),
    ("australia-gst-tax-invoice-abn", "vat", "ATO · 10% GST · ABN", "Australia GST Tax Invoice", "ATO Compliant AUD Tax Invoices with 11-Digit ABN & 10% GST", "AU-2026-31", ["ATO Tax Invoice Header", "11-Digit ABN Verified", "10% GST & 0% Export", "BSB / PayID Settlement"]),
    ("canada-gst-hst-invoice-template", "vat", "CRA · GST / HST · CAD", "Canada GST / HST Invoice", "CRA Compliant CAD Invoices with BN RT0001 & Provincial Rates", "CA-2026-32", ["CRA 15-Char BN RT0001", "5% GST / 13% / 15% HST", "Interac e-Transfer Note", "ITC Audit-Ready PDF"]),
    ("malaysia-lhdn-myinvois-einvoice-template", "vat", "LHDN MyInvois · 2026", "Malaysia MyInvois E-Invoice", "MYR E-Invoices with Supplier/Buyer TIN & 8% SST Breakdown", "MY-2026-33", ["LHDN TIN & SSM Fields", "8% / 6% SST Auto Split", "MYR PDF + UBL XML", "MyInvois 2026 Ready"]),
    ("swiss-qr-bill-rechnung-iso-20022", "eu", "CH · ISO 20022 QR-Bill", "Swiss QR-Bill (QR-Rechnung)", "Live SIX SPC v0200 Swiss Cross QR + 8.1% MWST & CH-IBAN", "CH-2026-34", ["SIX SPC v0200 Swiss QR", "Official Swiss Cross", "8.1% / 2.6% MWST Split", "CHE-UID & CH-IBAN"]),
    ("saudi-zatca-fatoora-einvoice-template", "vat", "KSA · ZATCA Fatoora", "Saudi ZATCA E-Invoice QR", "Live Binary TLV Base64 QR (Tags 1-5) + 15% KSA VAT in SAR", "SA-2026-35", ["ZATCA TLV Base64 QR", "15-Digit KSA VAT Check", "15% VAT SAR Totals", "Phase 2 Ready Layout"]),
    ("us-contractor-1099-nec-invoice-w9", "rec", "US IRS · 1099-NEC / W-9", "US 1099-NEC Contractor Invoice", "IRS W-9 EIN/TIN Format Check & $600 Threshold Tracker", "US-2026-36", ["9-Digit W-9 EIN Check", "$600 1099-NEC Tracker", "ACH Wire Settlement", "100% Local Privacy"]),
]


def wrap_text(draw, text, font, max_w):
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        test = f"{cur} {w}".strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_qr_motif(draw, x0, y0, size, seed_str, color):
    h = hashlib.sha256(seed_str.encode("utf-8")).digest()
    cells = 9
    cell = size // cells
    draw.rectangle([x0 - 6, y0 - 6, x0 + cells * cell + 6, y0 + cells * cell + 6], fill="#ffffff", outline="#cbd5e1", width=2)
    for r in range(cells):
        for c in range(cells):
            is_finder = (r < 3 and c < 3) or (r < 3 and c >= cells - 3) or (r >= cells - 3 and c < 3)
            bit = (h[(r * cells + c) % len(h)] >> ((r + c) % 8)) & 1
            if is_finder or bit:
                draw.rectangle([x0 + c * cell, y0 + r * cell, x0 + (c + 1) * cell - 1, y0 + (r + 1) * cell - 1], fill=color)


def render_card(out_path: Path, slug: str, palette_key: str, badge: str, title: str, subtitle: str, doc_no: str, bullets: list[str]):
    primary, accent, soft_bg, ink = PALETTES[palette_key]
    img = Image.new("RGB", (W, H), "#f6f8fb")
    draw = ImageDraw.Draw(img)

    # Subtle ledger grid lines (unique offset per slug)
    h_val = int(hashlib.md5(slug.encode("utf-8")).hexdigest()[:6], 16)
    grid_step = 42 + (h_val % 10)
    for gx in range(0, W, grid_step):
        draw.line([(gx, 0), (gx, H)], fill="#eaeff7", width=1)
    for gy in range(0, H, grid_step):
        draw.line([(0, gy), (W, gy)], fill="#eaeff7", width=1)

    # Top cobalt/teal bar
    draw.rectangle([0, 0, W, 12], fill=primary)
    draw.rectangle([W - 360, 0, W, 12], fill=accent)

    # Left column: Brand + Badge + Headline + Subtitle
    draw.rounded_rectangle([54, 44, 96, 86], radius=10, fill=primary)
    draw.rectangle([66, 56, 84, 74], fill="#ffffff")
    draw.text((110, 50), "DocCraftly", fill=ink, font=FONT_BRAND)
    draw.text((262, 54), "doccraftly.org", fill="#64748b", font=FONT_SUB)

    # Standard badge pill
    badge_w = min(610, int(draw.textlength(badge, font=FONT_BADGE)) + 34)
    draw.rounded_rectangle([54, 114, 54 + badge_w, 152], radius=18, fill=soft_bg, outline=primary, width=2)
    draw.text((71, 122), badge, fill=primary, font=FONT_BADGE)

    # Title
    title_lines = wrap_text(draw, title, FONT_H1, 610)[:2]
    ty = 178
    for line in title_lines:
        draw.text((54, ty), line, fill=ink, font=FONT_H1)
        ty += 56

    # Subtitle
    sub_lines = wrap_text(draw, subtitle, FONT_SUB, 600)[:3]
    sy = ty + 14
    for line in sub_lines:
        draw.text((54, sy), line, fill="#475569", font=FONT_SUB)
        sy += 32

    # Bottom verification strip
    draw.rounded_rectangle([54, 494, 650, 574], radius=12, fill="#ffffff", outline="#cbd5e1", width=2)
    draw.ellipse([74, 520, 98, 544], fill=accent)
    draw.text((114, 512), f"Verified Schema · {doc_no}", fill=ink, font=FONT_CARD_TITLE)
    draw.text((114, 539), "Browser-Native PDF/A-3 · XML · QR · Zero Subscription", fill="#64748b", font=FONT_CARD_BODY)

    # Right column: Bespoke Ledger Document Card
    cx0, cy0, cx1, cy1 = 696, 56, 1146, 574
    draw.rounded_rectangle([cx0 + 6, cy0 + 8, cx1 + 6, cy1 + 8], radius=16, fill="#dde5f0")
    draw.rounded_rectangle([cx0, cy0, cx1, cy1], radius=16, fill="#ffffff", outline="#cbd5e1", width=2)
    draw.rounded_rectangle([cx0, cy0, cx1, cy0 + 66], radius=16, fill=ink)
    draw.rectangle([cx0, cy0 + 44, cx1, cy0 + 66], fill=ink)
    draw.text((cx0 + 24, cy0 + 20), f"LEDGER · {doc_no}", fill="#ffffff", font=FONT_CARD_TITLE)
    draw.text((cx1 - 110, cy0 + 23), palette_key.upper(), fill="#5eead4", font=FONT_MONO)

    # Checklist rows inside the document card
    by = cy0 + 92
    for idx, b in enumerate(bullets):
        row_bg = soft_bg if idx % 2 == 0 else "#f8fafc"
        draw.rounded_rectangle([cx0 + 22, by, cx1 - 22, by + 48], radius=8, fill=row_bg, outline="#e2e8f0", width=1)
        draw.rounded_rectangle([cx0 + 34, by + 14, cx0 + 52, by + 32], radius=4, fill=accent if idx % 2 == 0 else primary)
        draw.text((cx0 + 66, by + 13), b[:34], fill=ink, font=FONT_CARD_BODY)
        by += 60

    # Bottom area of right card: deterministic QR motif + XML tag
    draw_qr_motif(draw, cx0 + 28, cy1 - 134, 99, slug + doc_no, ink)
    draw.rounded_rectangle([cx0 + 150, cy1 - 136, cx1 - 24, cy1 - 28], radius=10, fill="#0f172a")
    draw.text((cx0 + 166, cy1 - 120), "<rsm:CrossIndustryInvoice>", fill="#93c5fd", font=FONT_MONO)
    draw.text((cx0 + 166, cy1 - 94), f"  ID: {doc_no}", fill="#5eead4", font=FONT_MONO)
    draw.text((cx0 + 166, cy1 - 68), f"  HASH: {hashlib.sha256(slug.encode()).hexdigest()[:10]}", fill="#e2e8f0", font=FONT_MONO)

    img.save(out_path, format="PNG", optimize=True)


def main():
    generated = []
    for slug, pal, badge, title, sub, doc_no, bullets in PAGES:
        out = OG_DIR / f"{slug}.png"
        render_card(out, slug, pal, badge, title, sub, doc_no, bullets)
        generated.append(out)

    for slug, pal, badge, title, sub, doc_no, bullets in TEMPLATES:
        out = TPL_DIR / f"{slug}.png"
        render_card(out, slug, pal, badge, title, sub, doc_no, bullets)
        generated.append(out)

    hashes = {}
    for p in generated:
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        assert digest not in hashes, f"Duplicate SHA-256 detected for {p} and {hashes[digest]}"
        hashes[digest] = str(p.relative_to(ROOT))

    print(f"Generated {len(generated)} unique 1200x630 PNGs (unique SHA-256 count: {len(hashes)}).")


if __name__ == "__main__":
    main()
