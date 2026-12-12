import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `Contact Support | ${SITE_NAME}`,
  description: `Reach ${SITE_NAME} support at ${CONTACT_EMAIL} for e-invoice schema questions, credit pack receipts, or account assistance.`,
  alternates: { canonical: absoluteUrl("/contact") },
  openGraph: {
    url: absoluteUrl("/contact"),
    title: `Contact Support | ${SITE_NAME}`,
    description: `Reach ${SITE_NAME} support at ${CONTACT_EMAIL} for e-invoice schema questions or billing assistance.`,
    images: [{ url: absoluteUrl("/og/contact.png"), width: 1200, height: 630, alt: "Contact DocCraftly Support" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteUrl("/og/contact.png")],
  },
};

export default function ContactPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        name: `Contact Support | ${SITE_NAME}`,
        url: absoluteUrl("/contact"),
        mainEntity: {
          "@type": "Organization",
          name: SITE_NAME,
          email: CONTACT_EMAIL,
          url: absoluteUrl("/"),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Contact", item: absoluteUrl("/contact") },
        ],
      },
    ],
  };

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="dc-prose">
        <span className="dc-badge dc-badge-cobalt">Support</span>
        <h1>Contact {SITE_NAME}</h1>
        <p>
          Need help with ZUGFeRD 2.3 / XRechnung 3.0 XML profiles, credit pack orders, or R2 cloud archive access? Our
          support team responds within 1–2 business days.
        </p>

        <h2>Direct Email Support</h2>
        <p>
          Email us at <a href={`mailto:${CONTACT_EMAIL}`}><strong>{CONTACT_EMAIL}</strong></a>. Please include your
          account email or order reference (e.g. <code>ord_...</code>) for billing questions.
        </p>

        <h2>Self-Service Resources</h2>
        <ul>
          <li><Link href="/templates/en-16931-einvoice-validator">Free EN 16931 XML &amp; PDF/A-3 Validator</Link></li>
          <li><Link href="/pricing">One-Time Credit Packs</Link></li>
          <li><Link href="/refund-policy">Refund Policy</Link></li>
          <li><Link href="/privacy">Privacy Policy</Link></li>
        </ul>
      </div>
    </div>
  );
}
