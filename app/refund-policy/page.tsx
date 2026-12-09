import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `Refund Policy | ${SITE_NAME}`,
  description: `Clear refund rules for ${SITE_NAME} one-time credit packs.`,
  alternates: { canonical: absoluteUrl("/refund-policy") },
};

export default function RefundPolicyPage() {
  return (
    <div className="dc-container">
      <div className="dc-prose">
        <h1>Refund Policy</h1>
        <p><strong>Effective Date:</strong> December 9, 2026 · <strong>Service:</strong> {SITE_NAME} (doccraftly.org)</p>

        <h2>1. Try Before You Buy</h2>
        <p>
          Every user can calculate totals, validate XML/PDF invoices, inspect generated EN 16931 XML, and download
          watermarked drafts free of charge. New accounts also receive 10 free welcome credits to test clean exports
          before purchasing a pack.
        </p>

        <h2>2. 14-Day Unused Credit Pack Refunds</h2>
        <p>
          If you purchased a one-time credit pack and have not spent any credits from that pack, you may request a full
          refund within 14 calendar days of purchase.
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
