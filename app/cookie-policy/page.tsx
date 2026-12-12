import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `Cookie Policy | ${SITE_NAME}`,
  description: `Cookie usage on ${SITE_NAME} (doccraftly.org) — strictly necessary authentication cookies only.`,
  alternates: { canonical: absoluteUrl("/cookie-policy") },
  openGraph: {
    url: absoluteUrl("/cookie-policy"),
    title: `Cookie Policy | ${SITE_NAME}`,
    description: `Strictly necessary authentication cookie and local draft storage policy for ${SITE_NAME}.`,
    images: [{ url: absoluteUrl("/og/cookie-policy.png"), width: 1200, height: 630, alt: "DocCraftly Cookie Policy" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteUrl("/og/cookie-policy.png")],
  },
};

export default function CookiePolicyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: `Cookie Policy | ${SITE_NAME}`,
        url: absoluteUrl("/cookie-policy"),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Cookie Policy", item: absoluteUrl("/cookie-policy") },
        ],
      },
    ],
  };

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="dc-prose">
        <h1>Cookie Policy</h1>
        <p><strong>Effective Date:</strong> December 9, 2026 · <strong>Service:</strong> {SITE_NAME} (doccraftly.org)</p>

        <h2>1. Strictly Necessary Cookies Only</h2>
        <p>
          {SITE_NAME} minimizes browser storage. When you sign in or start an instant guest session, we set a single
          strictly necessary HttpOnly cookie:
        </p>
        <ul>
          <li>
            <strong><code>dc_session</code></strong> — HMAC-SHA256 signed authentication token (SameSite=Lax, HttpOnly,
            30-day expiry) used exclusively to authenticate your account, credit balance, and private R2 library.
          </li>
        </ul>

        <h2>2. No Third-Party Ad Trackers</h2>
        <p>
          {SITE_NAME} does not deploy third-party advertising networks or cross-site retargeting cookies.
        </p>

        <h2>3. Managing Cookies</h2>
        <p>
          You can clear <code>dc_session</code> at any time by clicking Sign Out in your Library or clearing site
          cookies in your browser settings. Contact <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with any
          questions.
        </p>
      </div>
    </div>
  );
}
