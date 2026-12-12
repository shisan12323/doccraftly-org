import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `About ${SITE_NAME} — Browser-Native Compliance Document Engine`,
  description:
    "Learn how DocCraftly builds browser-native EU EN 16931 e-invoices (ZUGFeRD, XRechnung, Factur-X), EPC GiroCode SEPA QR codes, Japan Qualified Invoices, and export documents.",
  alternates: { canonical: absoluteUrl("/about") },
  openGraph: {
    url: absoluteUrl("/about"),
    title: `About ${SITE_NAME}`,
    description: "Browser-native compliance invoicing for EU EN 16931, Japan Qualified Invoices, and global trade.",
    images: [{ url: absoluteUrl("/og/about.png"), width: 1200, height: 630, alt: "About DocCraftly Compliance Engine" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteUrl("/og/about.png")],
  },
};

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        name: `About ${SITE_NAME}`,
        url: absoluteUrl("/about"),
        description:
          "Browser-native compliance invoicing for EU EN 16931, ZUGFeRD 2.3, XRechnung, Japan Qualified Invoices, and global export documents.",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "About", item: absoluteUrl("/about") },
        ],
      },
    ],
  };

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="dc-prose">
        <span className="dc-badge dc-badge-cobalt">About {SITE_NAME}</span>
        <h1>Built for Real Statutory Invoicing Mandates</h1>
        <p>
          {SITE_NAME} (<code>doccraftly.org</code>) was created for freelancers, exporters, agencies, and accounting
          teams who need standards-compliant financial documents without bloated monthly ERP subscriptions.
        </p>

        <figure className="dc-og-figure">
          <img
            src="/og/about.png"
            alt="About DocCraftly — EU EN 16931, EPC GiroCode, Japan Qualified Invoice and Export Compliance"
            width={1200}
            height={630}
          />
          <figcaption className="dc-og-caption">
            Client-side PDF/A-3 + UN/CEFACT CII XML generation paired with optional private R2 cloud archiving.
          </figcaption>
        </figure>

        <h2>Privacy-First Local Execution</h2>
        <p>
          Your client names, VAT numbers, IBANs, line-item pricing, and uploaded XML/PDF files are processed directly in
          your browser during calculation, validation, QR encoding, and PDF assembly. Data is transmitted to our
          Cloudflare infrastructure only when you explicitly sign in, redeem credits, or save a document to your private
          R2 library.
        </p>

        <h2>Standards We Support</h2>
        <ul>
          <li>EU EN 16931 UN/CEFACT Cross-Industry Invoice (CII) XML for ZUGFeRD 2.3, XRechnung 3.0, and Factur-X 1.07</li>
          <li>EPC069-12 GiroCode SEPA Credit Transfer QR codes</li>
          <li>Japan Qualified Invoice System (Tekikaku Seikyusho &amp; Ryoshusho) with T+13 validation and 8%/10% tax split</li>
          <li>International Commercial Invoices &amp; Export Packing Lists with HS codes and Incoterms 2020</li>
          <li>Official Sales Receipts, Rent Receipts, and Gross-to-Net Payslips</li>
        </ul>

        <h2>Contact</h2>
        <p>
          Questions, feature requests, or billing inquiries: email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or visit our <Link href="/contact">Contact page</Link>.
        </p>
      </div>
    </div>
  );
}
