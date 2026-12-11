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
            <p style={{ margin: "0 0 8px", fontSize: "0.86rem" }}>
              Support: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> · 7-Day 100% Money-Back Guarantee
            </p>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "#64748b", lineHeight: 1.5 }}>
              Independent software utility. Not affiliated with or endorsed by the IRS, German Federal Ministry of Finance,
              SIX Group, ZATCA, UAE FTA, IRAS, or Peppol Authority.
            </p>
          </div>

          <div>
            <h3 className="dc-footer-title">EU XML &amp; .P7M Viewers</h3>
            <ul className="dc-footer-list">
              <li><Link href="/xml-invoice-viewer"><span>EU XML Invoice Viewer (EN)</span></Link></li>
              <li><Link href="/peppol-invoice-viewer"><span>Peppol BIS 3.0 Viewer</span></Link></li>
              <li><Link href="/ubl-to-pdf"><span>UBL 2.1 to PDF Converter</span></Link></li>
              <li><Link href="/de/xrechnung-viewer"><span>DE · XRechnung Viewer</span></Link></li>
              <li><Link href="/de/zugferd-viewer"><span>DE · ZUGFeRD Viewer</span></Link></li>
              <li><Link href="/fr/lecteur-factur-x"><span>FR · Lecteur Factur-X</span></Link></li>
              <li><Link href="/es/visor-facturae-xml"><span>ES · Visor Facturae XML</span></Link></li>
              <li><Link href="/it/aprire-file-p7m"><span>IT · Aprire File .P7M</span></Link></li>
              <li><Link href="/pl/czytnik-ksef-xml"><span>PL · Czytnik KSeF XML</span></Link></li>
              <li><Link href="/nl/peppol-xml-viewer"><span>NL/BE · Peppol XML Viewer</span></Link></li>
              <li><Link href="/sv/peppol-faktura-visare"><span>SV · Peppol &amp; Svefaktura</span></Link></li>
              <li><Link href="/nb/ehf-faktura-visning"><span>NB · EHF 3.0 Faktura Visning</span></Link></li>
              <li><Link href="/da/oioubl-faktura-viewer"><span>DA · OIOUBL &amp; NemHandel</span></Link></li>
              <li><Link href="/fi/finvoice-xml-lukija"><span>FI · Finvoice 3.0 XML-lukija</span></Link></li>
            </ul>
          </div>

          <div>
            <h3 className="dc-footer-title">Generators &amp; Trade</h3>
            <ul className="dc-footer-list">
              <li><Link href="/templates/zugferd-invoice-generator"><span>ZUGFeRD 2.3 Generator</span></Link></li>
              <li><Link href="/templates/xrechnung-xml-generator"><span>XRechnung 3.0 XML</span></Link></li>
              <li><Link href="/templates/factur-x-invoice-maker"><span>Factur-X 2026 Maker</span></Link></li>
              <li><Link href="/templates/japan-qualified-invoice-maker"><span>Japan Qualified Invoice</span></Link></li>
              <li><Link href="/templates/commercial-invoice-export-pdf"><span>Commercial Invoice PDF</span></Link></li>
              <li><Link href="/templates/export-packing-list-generator"><span>Export Packing List</span></Link></li>
              <li><Link href="/templates/german-lohnabrechnung-payslip"><span>Lohnabrechnung Payslip</span></Link></li>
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
