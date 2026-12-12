import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `Refund Policy | ${SITE_NAME}`,
  description: `Clear refund rules for ${SITE_NAME} one-time credit packs.`,
  alternates: { canonical: absoluteUrl("/refund-policy") },
  openGraph: {
    url: absoluteUrl("/refund-policy"),
    title: `7-Day Refund Policy | ${SITE_NAME}`,
    description: `Clear 7-day 100% money-back guarantee rules for ${SITE_NAME} one-time credit packs.`,
    images: [{ url: absoluteUrl("/og/refund-policy.png"), width: 1200, height: 630, alt: "DocCraftly Refund Policy" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteUrl("/og/refund-policy.png")],
  },
};

export default function RefundPolicyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `Refund Policy | ${SITE_NAME}`,
        url: absoluteUrl("/refund-policy"),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Refund Policy", item: absoluteUrl("/refund-policy") },
        ],
      },
    ],
  };

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="dc-prose">
        <h1>Refund Policy</h1>
        <p><strong>Effective Date:</strong> December 9, 2026 · <strong>Service:</strong> {SITE_NAME} (doccraftly.org)</p>

        <h2>1. Try Before You Buy</h2>
        <p>
          Every user can calculate totals, validate XML/PDF invoices, inspect generated EN 16931 XML, and download
          watermarked drafts free of charge before unlocking clean unwatermarked exports with a one-time credit pack.
        </p>

        <h2>2. 7-Day 100% Money-Back Guarantee</h2>
        <p>
          If you purchased a one-time credit pack and the exported format does not fit your accounting workflow, or if
          you have unused credits, email us within 7 calendar days for a full refund — no recurring billing traps.
        </p>

        <h2>3. Duplicate Charges &amp; Technical Failures</h2>
        <p>
          If a billing error, duplicate transaction, or verified technical defect prevented delivery of your credits, we
          will promptly restore your credits or issue a full refund.
        </p>

        <h2>4. How to Request a Refund</h2>
        <p>
          Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your account email and order ID (for
          example <code>ord_...</code>). Approved refunds are returned to the original payment method within 5–10
          business days.
        </p>
      </div>
    </div>
  );
}
