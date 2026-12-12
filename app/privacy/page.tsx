import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy Policy | ${SITE_NAME}`,
  description: `How ${SITE_NAME} (doccraftly.org) handles local browser invoice processing, account sessions, D1 storage, and optional R2 archiving.`,
  alternates: { canonical: absoluteUrl("/privacy") },
  openGraph: {
    url: absoluteUrl("/privacy"),
    title: `Privacy Policy | ${SITE_NAME}`,
    description: `Browser-local zero-upload privacy architecture and account data practices for ${SITE_NAME}.`,
    images: [{ url: absoluteUrl("/og/privacy.png"), width: 1200, height: 630, alt: "DocCraftly Privacy Policy" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteUrl("/og/privacy.png")],
  },
};

export default function PrivacyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `Privacy Policy | ${SITE_NAME}`,
        url: absoluteUrl("/privacy"),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Privacy Policy", item: absoluteUrl("/privacy") },
        ],
      },
    ],
  };

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="dc-prose">
        <h1>Privacy Policy</h1>
        <p><strong>Effective Date:</strong> December 9, 2026 · <strong>Operator:</strong> {SITE_NAME} (doccraftly.org)</p>

        <h2>1. Local-First Document Processing</h2>
        <p>
          Invoice calculations, UN/CEFACT CII XML generation, EPC GiroCode QR encoding, PDF/A-3 assembly, and EN 16931
          XML/PDF validation execute locally inside your web browser. Uploaded XML or PDF files inspected in the
          Validator tab are never transmitted to {SITE_NAME} servers.
        </p>

        <h2>2. Account &amp; Cloud Library Data</h2>
        <p>
          When you create an account, sign in, or click Save to R2 Library, {SITE_NAME} stores your email address,
          salted PBKDF2-SHA256 password hash, credit ledger entries, order records, and any documents you explicitly
          choose to archive in our Cloudflare D1 database and private Cloudflare R2 storage bucket.
        </p>

        <h2>3. Payment Processing</h2>
        <p>
          One-time credit pack purchases are processed through our merchant checkout provider. {SITE_NAME} does not
          store full payment card numbers or CVV codes.
        </p>

        <h2>4. Cookies</h2>
        <p>
          We set a single strictly necessary HttpOnly session cookie (<code>dc_session</code>) signed with HMAC-SHA256
          to keep you signed in. See our Cookie Policy for details.
        </p>

        <h2>5. Data Deletion &amp; Contact</h2>
        <p>
          To request export or permanent deletion of your account and archived files, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
    </div>
  );
}
