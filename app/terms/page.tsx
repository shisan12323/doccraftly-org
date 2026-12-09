import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `Terms of Service | ${SITE_NAME}`,
  description: `Terms governing use of ${SITE_NAME} (doccraftly.org) compliance invoice tools, one-time credit packs, and cloud archiving.`,
  alternates: { canonical: absoluteUrl("/terms") },
};

export default function TermsPage() {
  return (
    <div className="dc-container">
      <div className="dc-prose">
        <h1>Terms of Service</h1>
        <p><strong>Effective Date:</strong> December 9, 2026 · <strong>Service:</strong> {SITE_NAME} (doccraftly.org)</p>

        <h2>1. Scope of Service</h2>
        <p>
          {SITE_NAME} provides browser-based software tools for generating and validating structured electronic invoices,
          receipts, packing lists, and payslips. {SITE_NAME} is a software utility and does not provide legal, tax, or
          accounting representation. You are solely responsible for verifying that generated documents satisfy your
          local statutory and tax obligations before filing or dispatching them.
        </p>

        <h2>2. One-Time Credit Packs</h2>
        <p>
          Clean unwatermarked exports deduct 1 credit per export. Purchased credit packs are one-time payments, never
          expire while your account remains active, and carry no automatic recurring billing.
        </p>

        <h2>3. Acceptable Use</h2>
        <p>
          You agree not to use {SITE_NAME} to create fraudulent financial instruments, forged government records, or
          deceptive billing documents. We reserve the right to suspend accounts involved in unlawful activity or
          automated abuse.
        </p>

        <h2>4. Limitation of Liability</h2>
        <p>
          The service is provided on an &ldquo;as is&rdquo; basis. To the fullest extent permitted by law, {SITE_NAME}
          shall not be liable for indirect, incidental, or consequential damages arising from tax filings, customs
          clearance delays, or payment disputes.
        </p>

        <h2>5. Contact</h2>
        <p>
          Questions regarding these Terms may be directed to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
    </div>
  );
}
