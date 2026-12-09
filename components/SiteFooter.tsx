import Link from "next/link";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";
import { NON_DEFAULT_LOCALES, LOCALE_MAP } from "@/lib/i18n";

export function SiteFooter() {
  return (
    <footer className="dc-footer">
      <div className="dc-container">
        <div className="dc-footer-grid">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <img src="/icon.svg" alt={SITE_NAME} width={28} height={28} />
              <strong style={{ color: "#ffffff", fontSize: "1.05rem" }}>{SITE_NAME}</strong>
            </div>
            <p style={{ margin: "0 0 10px", fontSize: "0.88rem", lineHeight: 1.6 }}>
              Browser-native compliance invoice workbench for EU EN 16931 (ZUGFeRD 2.3, XRechnung 3.0, Factur-X), EPC
              GiroCode SEPA QR, Japan Qualified Invoices, and International Export Documents.
            </p>
            <p style={{ margin: 0, fontSize: "0.86rem" }}>
              Support: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>
          </div>

          <div>
            <h3 className="dc-footer-title">EU &amp; Global Tools</h3>
            <ul className="dc-footer-list">
              <li><Link href="/templates/zugferd-invoice-generator">ZUGFeRD 2.3 Generator</Link></li>
              <li><Link href="/templates/xrechnung-xml-generator">XRechnung 3.0 XML</Link></li>
              <li><Link href="/templates/factur-x-invoice-maker">Factur-X 2026 Maker</Link></li>
              <li><Link href="/templates/en-16931-einvoice-validator">EN 16931 Validator</Link></li>
              <li><Link href="/templates/girocode-sepa-qr-invoice">GiroCode SEPA QR</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="dc-footer-title">Japan &amp; Trade</h3>
            <ul className="dc-footer-list">
              <li><Link href="/templates/japan-qualified-invoice-maker">Japan Qualified Invoice</Link></li>
              <li><Link href="/templates/japan-ryoshusho-receipt-generator">Japan Ryoshusho Receipt</Link></li>
              <li><Link href="/templates/commercial-invoice-export-pdf">Commercial Invoice PDF</Link></li>
              <li><Link href="/templates/export-packing-list-generator">Export Packing List</Link></li>
              <li><Link href="/templates/german-lohnabrechnung-payslip">Lohnabrechnung Payslip</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="dc-footer-title">Company &amp; Policies</h3>
            <ul className="dc-footer-list">
              <li><Link href="/pricing">One-Time Credit Packs</Link></li>
              <li><Link href="/about">About {SITE_NAME}</Link></li>
              <li><Link href="/contact">Contact Support</Link></li>
              <li><Link href="/privacy">Privacy Policy</Link></li>
              <li><Link href="/terms">Terms of Service</Link></li>
              <li><Link href="/refund-policy">Refund Policy</Link></li>
              <li><Link href="/cookie-policy">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="dc-footer-bottom">
          <span>© 2026 {SITE_NAME} (doccraftly.org). All rights reserved.</span>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/">English</Link>
            {NON_DEFAULT_LOCALES.map((loc) => (
              <Link key={loc} href={`/${loc}`}>
                {LOCALE_MAP[loc].nativeName}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
