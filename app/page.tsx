import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { DocumentWorkbench } from "@/components/DocumentWorkbench";
import { DEFAULT_DOCUMENT_PAYLOAD, DOC_TEMPLATES } from "@/lib/doc-templates";
import { LOCALE_MAP, NON_DEFAULT_LOCALES } from "@/lib/i18n";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `${SITE_NAME} — EU EN 16931 E-Invoice, ZUGFeRD 2.3, XRechnung & Japan Invoice Workbench`,
  description:
    "Create valid ZUGFeRD 2.3, XRechnung 3.0, and Factur-X PDF/A-3 e-invoices with embedded EN 16931 CII XML, scannable EPC GiroCode SEPA QR, Japan Qualified Invoices, and Export Packing Lists.",
  alternates: {
    canonical: SITE_URL,
    languages: {
      en: SITE_URL,
      ...Object.fromEntries(NON_DEFAULT_LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}`])),
    },
  },
  openGraph: {
    url: SITE_URL,
    images: [{ url: absoluteUrl("/og/home.png"), width: 1200, height: 630, alt: "DocCraftly Compliance Invoice Workbench" }],
  },
};

const HOME_FAQS = [
  {
    q: "Does DocCraftly embed real EN 16931 XML inside the exported PDF/A-3?",
    a: "Yes. In EU E-Invoice mode, DocCraftly generates valid UN/CEFACT Cross-Industry Invoice (CII) XML declaring urn:cen.eu:en16931:2017 and embeds it directly as factur-x.xml inside the PDF/A-3 document.",
  },
  {
    q: "Are the EPC GiroCode SEPA QR codes genuinely scannable?",
    a: "Yes. DocCraftly encodes the official EPC069-12 BCD v002 SEPA Credit Transfer payload into an ISO/IEC 18004 QR matrix rendered both live on screen and inside the exported PDF.",
  },
  {
    q: "How does the Free E-Invoice XML / PDF Validator work?",
    a: "Upload or paste any ZUGFeRD PDF/A-3, Factur-X PDF, or XRechnung XML locally in your browser. DocCraftly extracts embedded XML client-side and validates mandatory BT-1, BT-2, BT-5, BT-9, VAT ID, and tax arithmetic fields.",
  },
  {
    q: "Do I need a recurring subscription to export clean unwatermarked documents?",
    a: "No. DocCraftly uses permanent one-time credit packs starting at $9 for 30 clean exports, plus 10 free welcome credits when you create an account or start an instant guest session.",
  },
];

export default function HomePage() {
  const t = LOCALE_MAP.en;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: SITE_URL,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description: t.heroSubtitle,
      },
      {
        "@type": "FAQPage",
        mainEntity: HOME_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  const categories = ["EU E-Invoice", "Japan Invoice", "Export & Trade", "Receipts & Payroll", "Global VAT"] as const;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="dc-hero-band">
        <div className="dc-container">
          <section className="dc-hero">
            <div className="dc-hero-badge">{t.heroBadge}</div>
            <h1 className="dc-hero-title">{t.heroTitle}</h1>
            <p className="dc-hero-lead">{t.heroSubtitle}</p>
            <div className="dc-proof-bar" aria-label="Compliance Architecture">
              <div className="dc-proof-item">
                <span className="dc-proof-k">EU Standard</span>
                <span className="dc-proof-v">EN 16931 · ZUGFeRD 2.3 · Factur-X</span>
              </div>
              <div className="dc-proof-item">
                <span className="dc-proof-k">SEPA Instant QR</span>
                <span className="dc-proof-v">EPC069-12 GiroCode Embedded</span>
              </div>
              <div className="dc-proof-item">
                <span className="dc-proof-k">Verification</span>
                <span className="dc-proof-v">Local Browser XML / PDF Validator</span>
              </div>
              <div className="dc-proof-item">
                <span className="dc-proof-k">Commercial Model</span>
                <span className="dc-proof-v">Permanent One-Time Credits</span>
              </div>
            </div>
          </section>

          <DocumentWorkbench initialPayload={DEFAULT_DOCUMENT_PAYLOAD} />
        </div>
      </div>

      <div className="dc-container">
      {/* Visible original 1200x630 illustration matching og:image */}
      <section className="dc-section">
        <span className="dc-eyebrow-label">Statutory Engines</span>
        <h2 className="dc-section-heading">{t.complianceHeading}</h2>
        <p className="dc-section-sub">
          Built around statutory schemas—UN/CEFACT CII XML (EN 16931), EPC069-12 SEPA QR, Japan NTA Qualified Invoice
          tax splitting, and Incoterms 2020 export customs manifests.
        </p>

        <figure className="dc-og-figure">
          <img
            src="/og/home.png"
            alt="DocCraftly EU EN 16931 ZUGFeRD, XRechnung, Factur-X, Japan Qualified Invoice and Export Document Workbench"
            width={1200}
            height={630}
          />
          <figcaption className="dc-og-caption">
            Five browser-native compliance engines in one Nordic Ledger workbench: EU EN 16931 E-Invoice, Local XML/PDF
            Validator, Japan Qualified Invoice, Commercial Export &amp; Packing List, and Receipts/Payslips.
          </figcaption>
        </figure>

        <div className="dc-card-grid dc-card-grid-3" style={{ marginTop: 18 }}>
          <div className="dc-card">
            <strong style={{ color: "var(--dc-primary)" }}>1. Real PDF/A-3 + Embedded CII XML</strong>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
              Embeds valid <code>factur-x.xml</code> inside every EU e-invoice PDF alongside a scannable EPC GiroCode
              SEPA QR code.
            </p>
          </div>
          <div className="dc-card">
            <strong style={{ color: "var(--dc-teal)" }}>2. Zero-Upload Local XML Validator</strong>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
              Drop any ZUGFeRD, Factur-X, or XRechnung file to extract XML and verify BT-1, BT-2, BT-5, BT-9, VAT IDs,
              and tax totals locally.
            </p>
          </div>
          <div className="dc-card">
            <strong style={{ color: "var(--dc-ink)" }}>3. Permanent One-Time Credit Packs</strong>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
              No recurring SaaS lock-in. Export free watermarked drafts anytime or unlock clean PDF/A-3 + ZIP + R2
              archive from $9.
            </p>
          </div>
        </div>
      </section>

      {/* 28 Compliance Templates Directory */}
      <section className="dc-section" id="templates">
        <span className="dc-eyebrow-label">Jurisdiction Templates</span>
        <h2 className="dc-section-heading">{t.templatesHeading}</h2>
        <p className="dc-section-sub">
          Choose a jurisdiction-specific template pre-loaded with statutory tax rules, required fields, and compliance
          checklists.
        </p>

        {categories.map((cat) => {
          const items = DOC_TEMPLATES.filter((tpl) => tpl.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat} style={{ marginBottom: 24 }}>
              <h3 style={{ margin: "0 0 12px", fontSize: "1.08rem", color: "var(--dc-primary)" }}>
                {cat} ({items.length})
              </h3>
              <div className="dc-card-grid dc-card-grid-3">
                {items.map((tpl) => (
                  <Link key={tpl.slug} href={`/templates/${tpl.slug}`} className="dc-card dc-card-link">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <span className="dc-badge dc-badge-cobalt">{tpl.badge}</span>
                      <span style={{ fontSize: "0.76rem", color: "var(--dc-ink-subtle)" }}>{tpl.region}</span>
                    </div>
                    <strong style={{ fontSize: "0.98rem", color: "var(--dc-ink)" }}>{tpl.h1.split("—")[0].trim()}</strong>
                    <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{tpl.standard}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", fontWeight: 700, color: "var(--dc-primary)", marginTop: "auto" }}>
                      Open Template <ArrowRight size={14} />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* FAQ */}
      <section className="dc-section">
        <h2 className="dc-section-heading">Frequently Asked Questions</h2>
        <div className="dc-faq-list">
          {HOME_FAQS.map((item) => (
            <details key={item.q} className="dc-faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="dc-section" style={{ paddingTop: 8 }}>
        <div className="dc-card" style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "1.2rem" }}>Ready for Unwatermarked PDF/A-3 + XML Exports?</h2>
            <p style={{ margin: 0, color: "var(--dc-ink-muted)", fontSize: "0.92rem" }}>
              Claim 10 free welcome credits with a new account or pick a one-time pack that never expires.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/auth" className="dc-btn dc-btn-primary">
              <CheckCircle2 size={16} />
              <span>Claim 10 Free Credits</span>
            </Link>
            <Link href="/pricing" className="dc-btn dc-btn-outline">View Credit Packs</Link>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
