#!/usr/bin/env python3
import hashlib
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path("/Volumes/不晚/web出海网站/doccraftly-org")
OG_DIR = ROOT / "public/og/viewers"
IMG_DIR = ROOT / "public/img-eu"
OG_DIR.mkdir(parents=True, exist_ok=True)
IMG_DIR.mkdir(parents=True, exist_ok=True)

FONT_PATH = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
if not os.path.exists(FONT_PATH):
    FONT_PATH = "/System/Library/Fonts/HelveticaNeue.ttc"

def font(size: int):
    return ImageFont.truetype(FONT_PATH, size)

PAGES = [
    ("de-xrechnung-viewer", "DE", "XRechnung 3.0 Viewer", "EN 16931 CII & UBL · DATEV EXTF", ("#0f172a", "#1d4ed8", "#38bdf8"), "EUR 1.428,00", "DE298441203 · Leitweg-ID", ["01 · XRechnung A4 Ansicht", "02 · §14 UStG & IBAN Mod-97", "03 · DATEV EXTF Stapel-Export"]),
    ("de-xrechnung-in-pdf-umwandeln", "DE", "XRechnung in PDF umwandeln", "1–100 XML → A4 PDF & ZIP", ("#111827", "#0f766e", "#2dd4bf"), "EUR 2.142,00", "PDF/A-3 · pdf-lib Lokal", ["01 · XML → DIN A4 PDF", "02 · GiroCode SEPA QR", "03 · 100 PDFs im ZIP-Archiv"]),
    ("de-zugferd-viewer", "DE", "ZUGFeRD 2.3 Viewer", "PDF/A-3 FlateDecode + factur-x.xml", ("#1e1b4b", "#4338ca", "#818cf8"), "EUR 1.428,00", "ZUGFeRD 2.3 · FlateDecode", ["01 · PDF/A-3 XML Extraktion", "02 · EN 16931 Feldprüfung", "03 · Excel & DATEV Journal"]),
    ("fr-lecteur-factur-x", "FR", "Lecteur Factur-X EN 16931", "PDF/A-3 · XML CII · Export FEC 18 Col.", ("#0c1a3a", "#1e40af", "#60a5fa"), "EUR 1 440,00", "FR40303265045 · PDP 2026", ["01 · Aperçu A4 Factur-X", "02 · Contrôle Art. 289 CGI", "03 · Export FEC 18 Colonnes"]),
    ("fr-convertir-factur-x-en-pdf", "FR", "Convertir Factur-X en PDF", "100 % Local · Lot ZIP & Excel", ("#06282e", "#0e7490", "#22d3ee"), "EUR 1 440,00", "Factur-X → PDF A4 & ZIP", ["01 · Conversion PDF Locale", "02 · QR SEPA & TVA 20 %", "03 · Lot ZIP + FEC (.txt)"]),
    ("it-aprire-file-p7m", "IT", "Aprire File .P7M FatturaPA", "Decodifica CAdES + SDI XML Locale", ("#1a1423", "#047857", "#34d399"), "EUR 1.464,00", "IT01234567890 · SDI M5UXCR1", ["01 · Estrazione Busta .P7M", "02 · Controllo P.IVA Luhn", "03 · Excel Prima Nota & ZIP"]),
    ("it-fattura-elettronica-xml-pdf", "IT", "Fattura Elettronica XML → PDF", "FatturaPA v1.2 · PDF A4 & ZIP", ("#172554", "#0284c7", "#38bdf8"), "EUR 1.464,00", "TD01 · IVA 22 % · GDPR", ["01 · FatturaPA XML → A4", "02 · Verifica SDI & IBAN", "03 · Pacchetto ZIP + Excel"]),
    ("pl-czytnik-ksef-xml", "PL", "Czytnik KSeF XML FA(3)", "Walidacja NIP · 100 % Lokalnie RODO", ("#1f1218", "#be123c", "#fb7185"), "PLN 6 150,00", "NIP 5261040828 · KSeF FA(3)", ["01 · Podgląd A4 KSeF FA(3)", "02 · Suma kontrolna NIP", "03 · Zestawienie Excel & ZIP"]),
    ("pl-ksef-xml-do-pdf", "PL", "KSeF XML do PDF i ZIP", "1–100 Faktur KSeF → Czysty PDF", ("#18181b", "#dc2626", "#f87171"), "PLN 6 150,00", "KSeF FA(3) → A4 PDF ZIP", ["01 · Masowa konwersja PDF", "02 · Kontrola VAT 23 %", "03 · Paczka ZIP + Excel"]),
    ("nl-peppol-xml-viewer", "NL/BE", "Peppol BIS 3.0 XML Viewer", "België 2026 & Nederland · UBL 2.1", ("#172033", "#ea580c", "#fb923c"), "EUR 2.178,00", "BE0417497106 · Peppol 3.0", ["01 · Peppol UBL A4 Weergave", "02 · BTW Mod-97 & IBAN", "03 · Excel & PDF-ZIP Batch"]),
    ("en-xml-invoice-viewer", "EU", "EU XML & .P7M Invoice Viewer", "100% Browser-Local · Multi-Country", ("#0f172a", "#2563eb", "#60a5fa"), "EUR 1,428.00", "CII · UBL · .P7M · KSeF", ["01 · Unified EU A4 Preview", "02 · IBAN Mod-97 & Tax Audit", "03 · 100-File Excel & ZIP"]),
    ("en-peppol-invoice-viewer", "EU", "Peppol BIS 3.0 Invoice Viewer", "OASIS UBL 2.1 · EN 16931 Validator", ("#0b2533", "#0284c7", "#38bdf8"), "EUR 2,178.00", "Peppol BIS 3.0 · EndpointID", ["01 · Peppol UBL 2.1 Render", "02 · EN 16931 BT Validation", "03 · Batch Accounting Export"]),
    ("en-ubl-to-pdf", "EU", "UBL 2.1 XML to PDF & ZIP", "Zero-Upload Client-Side Converter", ("#141e2e", "#0d9488", "#2dd4bf"), "EUR 2,142.00", "UBL 2.1 → Clean A4 PDF", ["01 · Instant UBL → A4 PDF", "02 · Verified Totals & QR", "03 · Auto-Named Batch ZIP"]),
    ("es-visor-facturae-xml", "ES", "Visor Facturae XML 3.2.2", "FACe · VeriFactu · 0 Bytes RGPD", ("#231115", "#b91c1c", "#f59e0b"), "EUR 1.815,00", "ESB84920145 · IVA 21 %", ["01 · Facturae 3.2.2 a A4", "02 · Control NIF e IBAN", "03 · Libro Excel Modelo 303"]),
    ("es-facturae-xml-a-pdf", "ES", "Facturae XML a PDF y ZIP", "Conversor 100 % Local · 1–100 XML", ("#1e1b2e", "#c2410c", "#fbbf24"), "EUR 1.815,00", "Facturae → PDF A4 & ZIP", ["01 · Lote Facturae → PDF", "02 · Desglose IVA & QR SEPA", "03 · Paquete ZIP + Excel"]),
    ("sv-peppol-faktura-visare", "SE", "Peppol & Svefaktura Visare", "Peppol BIS 3.0 · 100 % Lokalt GDPR", ("#0b2545", "#005293", "#fecc02"), "SEK 22 500,00", "SE556703748501 · Moms 25 %", ["01 · Peppol A4 i SEK/EUR", "02 · SE-Moms & OCR Kontroll", "03 · Fortnox Excel & PDF ZIP"]),
    ("sv-xml-faktura-till-pdf", "SE", "XML-Faktura till PDF & ZIP", "Konvertera 1–100 Peppol XML Lokalt", ("#0d2238", "#0369a1", "#fcd34d"), "SEK 22 500,00", "UBL 2.1 → Ren A4 PDF", ["01 · XML → Utskriftsklar PDF", "02 · Momsavstämning & IBAN", "03 · Sorterad ZIP + Excel"]),
    ("nb-ehf-faktura-visning", "NO", "EHF 3.0 Faktura Visning", "Mod-11 Org.nr · 25 % MVA · KID", ("#1b1325", "#ba0c2f", "#3b82f6"), "NOK 20 000,00", "NO999888777MVA · EHF 3.0", ["01 · Norsk EHF 3.0 A4-visning", "02 · Mod-11 Org.nr & KID", "03 · Regnskaps-Excel & ZIP"]),
    ("nb-ehf-til-pdf", "NO", "Konverter EHF til PDF & ZIP", "100 % Lokal Nettleser · 1–100 EHF", ("#141b2d", "#991b1b", "#60a5fa"), "NOK 20 000,00", "EHF 3.0 → Ren A4 PDF", ["01 · EHF XML → A4 Bilag", "02 · MVA 25 % & IBAN Sjekk", "03 · Komplett ZIP + Excel"]),
    ("da-oioubl-faktura-viewer", "DK", "OIOUBL & NemHandel Viewer", "8-cifret CVR · 25 % Moms · FIK", ("#241118", "#c8102e", "#f43f5e"), "DKK 15 000,00", "DK31829405 · OIOUBL 2.1", ["01 · Dansk OIOUBL A4-visning", "02 · CVR-nr. & Moms Kontrol", "03 · e-conomic Excel & ZIP"]),
    ("da-oioubl-til-pdf", "DK", "Konvertér OIOUBL til PDF", "100 % Lokal · Batch ZIP & Excel", ("#1d1421", "#be123c", "#fb7185"), "DKK 15 000,00", "OIOUBL → Ren A4 PDF ZIP", ["01 · OIOUBL XML → A4 PDF", "02 · FIK-kode & IBAN Tjek", "03 · Navngivet ZIP + Excel"]),
    ("fi-finvoice-xml-lukija", "FI", "Finvoice 3.0 XML-lukija", "Y-tunnus · ALV 25,5 % · Viitenumero", ("#0a1d37", "#003580", "#38bdf8"), "EUR 2 510,00", "FI28491024 · Finvoice 3.0", ["01 · Finvoice 3.0 A4-näkymä", "02 · Y-tunnus & ALV 25,5 %", "03 · Kirjanpidon Excel & ZIP"]),
    ("nl-peppol-factuur-belgie-2026", "BE (NL)", "Peppol Factuur België 2026", "Verplicht 1 jan 2026 · BE0 Mod-97", ("#18181b", "#d97706", "#facc15"), "EUR 2.420,00", "BE0417497106 · Peppol 3.0", ["01 · Belgische Peppol A4", "02 · BE0 BTW Mod-97 Audit", "03 · Kwartaal Excel & ZIP"]),
    ("fr-facture-peppol-belgique-2026", "BE (FR)", "Facture Peppol Belgique 2026", "Obligation B2B 2026 · TVA BE0", ("#111827", "#b45309", "#fbbf24"), "EUR 2.420,00", "BE0417497106 · UBL 2.1", ["01 · Aperçu A4 Peppol BE", "02 · Contrôle BE0 & IBAN", "03 · Lot Excel & ZIP PDF"]),
    ("pl-walidator-ksef-fa3", "PL", "Walidator KSeF FA(3) 2026", "Kontrola NIP · IBAN · VAT 23 %", ("#27121b", "#9f1239", "#fda4af"), "PLN 8 610,00", "NIP 5261040828 · FA(3)", ["01 · Podgląd A4 KSeF FA(3)", "02 · Walidacja NIP & VAT", "03 · Raport Excel & ZIP"]),
    ("ro-vizualizare-factura-xml-efactura", "RO", "RO e-Factura ANAF Viewer", "CIUS-RO UBL 2.1 · PDF A4 & Excel", ("#0c1933", "#1d4ed8", "#facc15"), "RON 5 950,00", "RO12345678 · CIUS-RO", ["01 · Factură A4 CIUS-RO", "02 · Control CUI & IBAN", "03 · Centralizator Excel"]),
    ("hr-e-racun-xml-preglednik", "HR", "e-Račun Fiskalizacija 2.0", "Obvezno 2026 · UBL 2.1 → PDF", ("#16142b", "#be123c", "#60a5fa"), "EUR 1.875,00", "HR12345678901 · UBL 2.1", ["01 · Hrvatski e-Račun A4", "02 · Kontrola PDV & IBAN", "03 · Skupni Excel & ZIP"]),
    ("fr-chorus-pro-facture-secteur-public", "FR B2G", "Vérificateur Chorus Pro", "Factur-X & UBL · Code Service · FEC", ("#0b1b36", "#1d4ed8", "#38bdf8"), "EUR 4 800,00", "SIRET · BT-10 Engagement", ["01 · Extraction factur-x.xml", "02 · Audit BT-10 & IBAN", "03 · Lot FEC & ZIP PDF"]),
    ("de-schweizer-qr-rechnung-erstellen", "CH (DE)", "Schweizer QR-Rechnung Viewer", "ISO 20022 · CHF · 8.1 % MWST · nDSG", ("#241114", "#dc2626", "#f87171"), "CHF 4'107.80", "CHE-116.281.710 MWST", ["01 · CHF/EUR A4 Ansicht", "02 · CH-IBAN & 8.1 % MWST", "03 · Bexio Excel & ZIP"]),
    ("es-factura-sii-aeat-visor-xml", "ES AEAT", "Visor XML SII & VeriFactu", "Lote 10–100 XML → Excel Modelo 303", ("#1f1215", "#b91c1c", "#fbbf24"), "EUR 3.630,00", "AEAT SII · IVA 21 %", ["01 · Lote 100 Facturae XML", "02 · Cuadre NIF & IVA", "03 · Libro Excel Modelo 303"]),
]

def draw_rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)

def make_og(pid, cc, title, subtitle, colors, amount, tax_line):
    bg, pri, acc = colors
    img = Image.new("RGB", (1200, 630), bg)
    d = ImageDraw.Draw(img)
    # Subtle geometric grid
    for x in range(0, 1200, 60):
        d.line([(x, 0), (x, 630)], fill="#ffffff10" if False else (255, 255, 255), width=1)
    # Blend dark backdrop so grid is subtle
    overlay = Image.new("RGB", (1200, 630), bg)
    img = Image.blend(overlay, img, 0.04)
    d = ImageDraw.Draw(img)
    # Top accent strip
    d.rectangle([(0, 0), (1200, 10)], fill=acc)
    # Left content
    draw_rounded(d, (58, 56, 230, 96), 18, pri)
    d.text((78, 65), f"{cc} · 0 BYTES", fill="#ffffff", font=font(20))
    d.text((58, 126), title[:34], fill="#f8fafc", font=font(44))
    d.text((58, 192), subtitle[:54], fill=acc, font=font(24))
    # Feature pills
    pills = ["100% Browser-Local", "EN 16931 / XML Audit", "Excel + PDF ZIP"]
    px = 58
    for p in pills:
        w = len(p) * 11 + 30
        draw_rounded(d, (px, 256, px + w, 296), 12, "#1e293b", outline=acc, width=1)
        d.text((px + 14, 266), p, fill="#e2e8f0", font=font(17))
        px += w + 14
    # Right invoice card preview
    draw_rounded(d, (720, 64, 1142, 566), 20, "#ffffff", outline="#cbd5e1", width=2)
    draw_rounded(d, (744, 88, 1118, 152), 12, pri)
    d.text((764, 104), f"DocCraftly · {cc}", fill="#ffffff", font=font(24))
    d.text((748, 174), tax_line, fill="#334155", font=font(18))
    d.line([(748, 212), (1114, 212)], fill="#e2e8f0", width=2)
    for row_i in range(3):
        ry = 232 + row_i * 54
        draw_rounded(d, (748, ry, 1114, ry + 40), 8, "#f8fafc")
        d.text((762, ry + 10), f"Line 0{row_i+1} · Verified EN 16931 Item", fill="#475569", font=font(16))
    draw_rounded(d, (748, 412, 1114, 482), 12, "#ecfdf5", outline="#10b981", width=2)
    d.text((766, 424), "TOTAL VERIFIED", fill="#047857", font=font(15))
    d.text((766, 446), amount, fill="#065f46", font=font(26))
    d.text((752, 514), "✓ IBAN Mod-97 · ✓ Math Δ 0.00 · ✓ QR Ready", fill="#0f766e", font=font(16))
    # Bottom bar
    d.text((58, 540), f"doccraftly.org  ·  {pid}", fill="#94a3b8", font=font(20))
    out = OG_DIR / f"{pid}.png"
    img.save(out, "PNG", optimize=True)
    return out

def make_walkthrough(pid, cc, title, subtitle, colors, amount, tax_line, step_titles):
    bg, pri, acc = colors
    paths = []
    variants = [
        ("specimen", step_titles[0], "A4 Render · SEPA QR · Zero Server Upload"),
        ("compliance", step_titles[1], "Tax ID Checksum · IBAN Mod-97 · Math Δ 0.00"),
        ("batch", step_titles[2], "10–100 Files → 2-Sheet Excel + Named PDF ZIP"),
    ]
    out_dir = IMG_DIR / pid
    out_dir.mkdir(parents=True, exist_ok=True)
    for idx, (slug, heading, sub) in enumerate(variants):
        img = Image.new("RGB", (1200, 750), "#f8fafc")
        d = ImageDraw.Draw(img)
        # Header banner
        d.rectangle([(0, 0), (1200, 148)], fill=bg)
        d.rectangle([(0, 148), (1200, 156)], fill=acc)
        draw_rounded(d, (48, 28, 178, 62), 14, pri)
        d.text((66, 35), f"{cc} · #{idx+1}", fill="#ffffff", font=font(18))
        d.text((196, 32), title, fill="#e2e8f0", font=font(22))
        d.text((48, 76), heading, fill="#ffffff", font=font(34))

        if idx == 0:
            # Specimen A4 mockup + QR block
            draw_rounded(d, (56, 192, 740, 694), 18, "#ffffff", outline="#cbd5e1", width=2)
            draw_rounded(d, (84, 220, 712, 284), 10, "#f1f5f9")
            d.text((104, 236), f"{title} — A4 Specimen", fill="#0f172a", font=font(24))
            d.text((88, 308), tax_line, fill="#334155", font=font(20))
            for r in range(4):
                ry = 356 + r * 54
                draw_rounded(d, (88, ry, 708, ry + 40), 8, "#f8fafc", outline="#e2e8f0")
                d.text((106, ry + 9), f"0{r+1}  Structured XML Line Item  ·  Tax Verified", fill="#475569", font=font(17))
            draw_rounded(d, (88, 594, 708, 666), 12, pri)
            d.text((108, 616), f"Payable Total:  {amount}", fill="#ffffff", font=font(26))

            # Right QR & Copy card
            draw_rounded(d, (774, 192, 1144, 694), 18, "#0f172a")
            d.text((804, 222), "EPC069-12 SEPA QR", fill=acc, font=font(20))
            # Draw crisp synthetic QR matrix unique per pid
            h = hashlib.sha256(f"{pid}-{idx}".encode()).digest()
            qx0, qy0 = 834, 268
            draw_rounded(d, (qx0 - 16, qy0 - 16, qx0 + 256, qy0 + 256), 12, "#ffffff")
            cell = 16
            for gy in range(15):
                for gx in range(15):
                    corner = (gx < 4 and gy < 4) or (gx >= 11 and gy < 4) or (gx < 4 and gy >= 11)
                    bit = (h[(gy * 15 + gx) % len(h)] >> ((gx + gy) % 8)) & 1
                    if corner or bit:
                        d.rectangle([(qx0 + gx * cell, qy0 + gy * cell), (qx0 + (gx + 1) * cell - 2, qy0 + (gy + 1) * cell - 2)], fill="#0f172a")
            d.text((804, 548), "1-Click Copy IBAN / Ref", fill="#f8fafc", font=font(20))
            d.text((804, 586), subtitle[:34], fill="#94a3b8", font=font(16))
            draw_rounded(d, (804, 624, 1114, 668), 10, "#10b981")
            d.text((846, 636), "0 Bytes Uploaded (GDPR)", fill="#ffffff", font=font(18))

        elif idx == 1:
            # Compliance Audit Checklist cards
            checks = [
                ("PASS", "Schema & URN Verified", f"{subtitle}"),
                ("PASS", "Country Tax ID Checksum", f"{tax_line}"),
                ("PASS", "SEPA IBAN ISO-7064 Mod-97", "Valid checksum · GiroCode QR ready"),
                ("PASS", "Net + VAT = Gross (BR-CO-15)", f"Reconciled exact total: {amount} (Δ 0.00)"),
            ]
            for ci, (st, ctitle, cdesc) in enumerate(checks):
                cy = 192 + ci * 124
                draw_rounded(d, (56, cy, 1144, cy + 104), 16, "#ffffff", outline="#cbd5e1", width=2)
                draw_rounded(d, (80, cy + 28, 176, cy + 74), 12, "#ecfdf5", outline="#10b981", width=2)
                d.text((100, cy + 40), st, fill="#047857", font=font(20))
                d.text((204, cy + 22), ctitle, fill="#0f172a", font=font(24))
                d.text((204, cy + 58), cdesc, fill="#475569", font=font(19))

        else:
            # Batch 10-100 XML -> Excel + PDF ZIP Ledger Table
            draw_rounded(d, (56, 192, 1144, 290), 16, "#0f172a")
            kpis = [("FILES PARSED", "48 XML"), ("TOTAL GROSS", amount), ("AUDIT SCORE", "100 / 100"), ("EXPORT", "Excel + ZIP")]
            for ki, (kl, kv) in enumerate(kpis):
                kx = 86 + ki * 265
                d.text((kx, 212), kl, fill="#94a3b8", font=font(15))
                d.text((kx, 238), kv, fill=acc if ki == 0 else "#ffffff", font=font(26))
            draw_rounded(d, (56, 316, 1144, 694), 16, "#ffffff", outline="#cbd5e1", width=2)
            draw_rounded(d, (76, 336, 1124, 386), 8, "#f1f5f9")
            d.text((96, 350), "Date             Invoice #          Supplier / Tax ID                         Total              Status", fill="#334155", font=font(18))
            for ri in range(5):
                ry = 402 + ri * 54
                draw_rounded(d, (76, ry, 1124, ry + 44), 6, "#f8fafc" if ri % 2 == 0 else "#ffffff")
                d.text((96, ry + 11), f"2026-12-{10+ri:02d}     {cc}-2026-0{ri+1}        {tax_line[:28]:28s}      {amount:14s}   ✓ PASS", fill="#0f172a", font=font(17))

        d.text((56, 712), f"DocCraftly · {sub} · {pid}", fill="#64748b", font=font(16))
        out = out_dir / f"{slug}.webp"
        img.save(out, "WEBP", quality=88)
        paths.append(out)
    return paths

if __name__ == "__main__":
    all_files = []
    # Only generate OG for the 9 new pages (or all 22 so every OG is fresh & consistent — let's generate the 9 new OGs + all 66 walkthrough WebPs!)
    for idx, (pid, cc, title, subtitle, colors, amount, tax_line, step_titles) in enumerate(PAGES):
        if idx >= 13 or not (OG_DIR / f"{pid}.png").exists():
            all_files.append(make_og(pid, cc, title, subtitle, colors, amount, tax_line))
        else:
            all_files.append(OG_DIR / f"{pid}.png")
        all_files.extend(make_walkthrough(pid, cc, title, subtitle, colors, amount, tax_line, step_titles))

    hashes = {}
    for f in all_files:
        h = hashlib.sha256(f.read_bytes()).hexdigest()
        hashes[h] = f
    print(f"Total verified images across 22 EU+Nordic viewer pages: {len(all_files)} | Unique SHA-256: {len(hashes)}")
    assert len(hashes) == len(all_files), "Duplicate image hash detected!"
