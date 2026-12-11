import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2 } from "lucide-react";
import { DocumentWorkbench } from "@/components/DocumentWorkbench";
import { SaasConversionShowcase } from "@/components/SaasConversionShowcase";
import { CREDIT_PACKS } from "@/lib/credits";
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
      "x-default": SITE_URL,
      ...Object.fromEntries(NON_DEFAULT_LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}`])),
    },
  },
  openGraph: {
    url: SITE_URL,
    images: [{ url: absoluteUrl("/og/home.png"), width: 1200, height: 630, alt: "DocCraftly Compliance Invoice Workbench" }],
  },
};

const FEATURED_SLUGS = [
  "zugferd-invoice-generator",
  "xrechnung-xml-generator",
  "factur-x-invoice-maker",
  "en-16931-einvoice-validator",
  "girocode-sepa-qr-invoice",
  "japan-qualified-invoice-maker",
  "commercial-invoice-export-pdf",
  "kleinunternehmer-rechnung-19-ustg",
];

const HOME_FAQS = [
  {
    q: "Does DocCraftly embed real EN 16931 XML inside exported ZUGFeRD and Factur-X PDF/A-3 files?",
    a: "Yes. Every EU e-invoice generates valid UN/CEFACT Cross-Industry Invoice (CII) XML declaring urn:cen.eu:en16931:2017 and embeds it directly as factur-x.xml inside the PDF/A-3 document.",
  },
  {
    q: "Are the EPC GiroCode SEPA QR codes scannable by European banking apps?",
    a: "Yes. DocCraftly encodes the official EPC069-12 BCD v002 SEPA Credit Transfer payload into an ISO/IEC 18004 QR matrix rendered both live on screen and inside the exported PDF.",
  },
  {
    q: "How does the Free E-Invoice XML / PDF Validator work?",
    a: "Drop or paste any ZUGFeRD PDF/A-3, Factur-X PDF, or XRechnung XML locally in your browser. DocCraftly extracts embedded XML client-side and verifies mandatory BT-1, BT-2, BT-5, BT-9, VAT ID, and tax arithmetic fields.",
  },
  {
    q: "Does DocCraftly support Germany's 2025–2027 B2B e-invoicing mandate and France's Factur-X rollout?",
    a: "Yes. Both ZUGFeRD 2.3 / XRechnung 3.0 (with Leitweg-ID BT-10) for Germany and Factur-X EN 16931 (with SIRET / TVA fields) for France are built into the core compliance engine.",
  },
  {
    q: "Can I generate Japan Qualified Invoices (適格請求書) with 8% and 10% tax splitting?",
    a: "Yes. Switch to Japan Qualified Invoice mode to include the mandatory NTA T+13 registration number, separate 8% reduced and 10% standard consumption tax subtotals, and ¥ currency formatting.",
  },
  {
    q: "Do I need a recurring subscription to export clean unwatermarked e-invoices?",
    a: "No. Build, validate, and download watermarked drafts 100% free. Unlock clean unwatermarked PDF/A-3 + XML + ZIP exports with permanent one-time credit packs starting at $19 (7-day money-back guarantee).",
  },
];

export default function HomePage() {
  const t = LOCALE_MAP.en;
  const featured = FEATURED_SLUGS.map((slug) => DOC_TEMPLATES.find((tpl) => tpl.slug === slug)).filter(
    (tpl): tpl is (typeof DOC_TEMPLATES)[number] => Boolean(tpl)
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: SITE_URL,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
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

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Above the Fold: Compact SaaS Hero + Ecosystem Trust Strip + Live Workbench */}
      <div className="dc-hero-band">
        <div className="dc-container">
          <section className="dc-hero beh-hero-tight" style={{ textAlign: "center" }}>
            <div className="beh-hero-pill">
              <span>⚡ Browser-Native EN 16931 Engine · Free Watermarked Draft · One-Time Buyout From $19</span>
            </div>
            <h1 className="dc-hero-title" style={{ margin: "0 auto 8px" }}>EU E-Invoice &amp; Compliance Workbench</h1>
            <p className="dc-hero-lead" style={{ margin: "0 auto 12px" }}>
              Generate valid ZUGFeRD 2.3, XRechnung 3.0, Factur-X PDF/A-3, Swiss QR-Bill, and Japan Invoices in 60 seconds — 0 bytes uploaded.
            </p>
            <div className="beh-eco-strip" aria-label="Supported standards and ERP compatibility">
              <span>EN 16931 CII / UBL</span>
              <span>ZUGFeRD 2.3</span>
              <span>XRechnung 3.0</span>
              <span>SIX Swiss QR</span>
              <span>Chorus Pro / PDP</span>
              <span>7-Day 100% Guarantee</span>
            </div>
          </section>

          <DocumentWorkbench initialPayload={DEFAULT_DOCUMENT_PAYLOAD} />
        </div>
      </div>

      <div className="dc-container">
        <SaasConversionShowcase />

        {/* H2 #1: Curated Flagship Compliance Templates (Scalable Hub-and-Spoke) */}
        <section className="dc-section" id="templates">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
            <div>
              <span className="dc-eyebrow-label">Flagship Schemas</span>
              <h2 className="dc-section-heading" style={{ marginBottom: 6 }}>Popular E-Invoice &amp; Statutory Document Templates</h2>
              <p style={{ margin: 0, color: "var(--dc-ink-muted)", maxWidth: 640 }}>
                Launch pre-configured EU EN 16931, Japan NTA, and cross-border trade templates—or browse the full expanding directory.
              </p>
            </div>
            <Link href="/templates" className="dc-btn dc-btn-outline">
              <span>Browse All Templates</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="dc-card-grid dc-card-grid-4">
            {featured.map((tpl) => (
              <Link key={tpl.slug} href={`/templates/${tpl.slug}`} className="dc-card dc-card-link">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  <span className="dc-badge dc-badge-cobalt">{tpl.badge}</span>
                  <span style={{ fontSize: "0.75rem", color: "var(--dc-ink-subtle)" }}>{tpl.region}</span>
                </div>
                <strong style={{ fontSize: "0.95rem", color: "var(--dc-ink)" }}>{tpl.h1.split("—")[0].trim()}</strong>
              </Link>
            ))}
          </div>
        </section>

        {/* H2 #2: Statutory Compliance Architecture */}
        <section className="dc-section">
          <span className="dc-eyebrow-label">Statutory Engines</span>
          <h2 className="dc-section-heading">Real PDF/A-3 + Embedded EN 16931 CII XML in One Workbench</h2>
          <p className="dc-section-sub">
            Built around official technical schemas—UN/CEFACT CII XML (EN 16931), EPC069-12 SEPA GiroCode QR, Japan NTA Qualified Invoice tax splitting, and Incoterms 2020 export manifests.
          </p>

          <figure className="dc-og-figure">
            <img
              src="/og/home.png"
              alt="DocCraftly EU EN 16931 ZUGFeRD, XRechnung, Factur-X, Japan Qualified Invoice and Export Document Workbench"
              width={1200}
              height={630}
            />
            <figcaption className="dc-og-caption">
              Five browser-native compliance engines: EU EN 16931 E-Invoice, Local XML/PDF Validator, Japan Qualified Invoice, Commercial Export &amp; Packing List, and Receipts/Payslips.
            </figcaption>
          </figure>
        </section>

        {/* H2 #3: Supported Regional E-Invoicing Mandates */}
        <section className="dc-section">
          <span className="dc-eyebrow-label">Multi-Region Coverage</span>
          <h2 className="dc-section-heading">Supported Global E-Invoice &amp; Commercial Standards</h2>
          <div className="dc-card-grid dc-card-grid-4" style={{ marginTop: 18 }}>
            {[
              { tag: "GERMANY", title: "ZUGFeRD 2.3 & XRechnung 3.0", body: "Hybrid PDF/A-3 + CII XML and pure XML with mandatory Leitweg-ID (BT-10), USt-IdNr, and §19 UStG Kleinunternehmer mode." },
              { tag: "FRANCE", title: "Factur-X EN 16931", body: "French B2B e-invoicing PDF/A-3 profile with embedded factur-x.xml, SIREN/SIRET, TVA Intracommunautaire, and Chorus Pro readiness." },
              { tag: "JAPAN", title: "Qualified Invoice (適格請求書)", body: "NTA T+13 registration number formatting plus automatic 8% reduced vs. 10% standard consumption tax breakdown." },
              { tag: "GLOBAL TRADE", title: "Commercial Invoice & Packing List", body: "HS tariff codes, Incoterms 2020, country of origin, net/gross weights, and carton dimensions for international customs clearance." },
            ].map((item) => (
              <div key={item.title} className="dc-card">
                <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{item.tag}</span>
                <strong style={{ fontSize: "1rem", color: "var(--dc-ink)" }}>{item.title}</strong>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)" }}>{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* H2 #4: How It Works in 3 Steps */}
        <section className="dc-section">
          <span className="dc-eyebrow-label">Workflow</span>
          <h2 className="dc-section-heading">How to Generate a Valid EN 16931 E-Invoice in 3 Steps</h2>
          <div className="dc-card-grid dc-card-grid-3" style={{ marginTop: 18 }}>
            {[
              { step: "STEP 01", title: "Paste Quote or Pick Schema", body: "Drop any raw client email into AI Smart Mode, or select ZUGFeRD, XRechnung, Factur-X, Japan Invoice, or Export in Classic Editor." },
              { step: "STEP 02", title: "Verify VAT & Mandatory BT Fields", body: "Run the built-in compliance check to catch missing VAT IDs, SEPA IBAN errors, or tax math mismatches before export." },
              { step: "STEP 03", title: "Export PDF/A-3 + XML + GiroCode", body: "Download free watermarked proofs anytime, or spend 1 credit for clean unwatermarked PDF/A-3, XML, and ZIP bundles." },
            ].map((s) => (
              <div key={s.step} className="dc-card">
                <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{s.step}</span>
                <strong style={{ fontSize: "1rem", color: "var(--dc-ink)" }}>{s.title}</strong>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* H2 #5: AI Smart Mode vs Classic Editor */}
        <section className="dc-section">
          <span className="dc-eyebrow-label">Dual-Mode Workbench</span>
          <h2 className="dc-section-heading">AI Smart Mode vs. Classic 5-Format Compliance Editor</h2>
          <div className="dc-card-grid dc-card-grid-2" style={{ marginTop: 18 }}>
            <div className="dc-card">
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>AI SMART MODE</span>
              <strong style={{ fontSize: "1.02rem" }}>Quote-to-Invoice Extraction &amp; Pre-Flight Audit</strong>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
                Paste messy WhatsApp quotes, purchase orders, or old invoices to auto-populate every structured EN 16931 field, then run automated tax-rule auditing with 1-click fixes.
              </p>
            </div>
            <div className="dc-card">
              <span className="dc-badge dc-badge-pass" style={{ alignSelf: "flex-start" }}>CLASSIC EDITOR</span>
              <strong style={{ fontSize: "1.02rem" }}>Deterministic 100% Browser-Local Form &amp; Validator</strong>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)" }}>
                Manually control every BT field, line item, VAT rate, and SEPA GiroCode without calling any external AI API—ideal for strict enterprise accounting policies.
              </p>
            </div>
          </div>
        </section>

        {/* H2 #6: Zero-Upload Validator & Privacy */}
        <section className="dc-section">
          <span className="dc-eyebrow-label">Security &amp; Auditability</span>
          <h2 className="dc-section-heading">Local Browser PDF/A-3 Generation &amp; Zero-Upload Validation</h2>
          <div className="dc-card-grid dc-card-grid-3" style={{ marginTop: 18 }}>
            <div className="dc-card">
              <strong>Client-Side XML Embedding</strong>
              <p style={{ margin: 0, fontSize: "0.89rem", color: "var(--dc-ink-muted)" }}>
                PDF/A-3 construction, CII XML attachment, and EPC GiroCode QR matrix rendering run locally inside your browser tab via pdf-lib.
              </p>
            </div>
            <div className="dc-card">
              <strong>Instant Incoming Invoice Audit</strong>
              <p style={{ margin: 0, fontSize: "0.89rem", color: "var(--dc-ink-muted)" }}>
                Inspect incoming supplier ZUGFeRD or XRechnung files locally without leaking confidential B2B pricing to third-party validation portals.
              </p>
            </div>
            <div className="dc-card">
              <strong>Optional Cloud Archive</strong>
              <p style={{ margin: 0, fontSize: "0.89rem", color: "var(--dc-ink-muted)" }}>
                Save finished compliance documents to your private Vault Library only when you choose to archive them for team re-downloads.
              </p>
            </div>
          </div>
        </section>

        {/* H2 #7: Transparent One-Time Credit Packs */}
        <section className="dc-section">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap", marginBottom: 18 }}>
            <div>
              <span className="dc-eyebrow-label">Pricing</span>
              <h2 className="dc-section-heading" style={{ marginBottom: 6 }}>Permanent One-Time Credit Packs</h2>
              <p style={{ margin: 0, color: "var(--dc-ink-muted)" }}>
                No monthly SaaS lock-in. Export watermarked previews free or unlock clean PDF/A-3 + XML from $19.
              </p>
            </div>
            <Link href="/pricing" className="dc-btn dc-btn-primary">
              <CheckCircle2 size={15} />
              <span>View Credit Packs</span>
            </Link>
          </div>
          <div className="dc-card-grid dc-card-grid-3">
            {CREDIT_PACKS.map((pack) => (
              <div key={pack.id} className="dc-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{pack.name}</strong>
                  <span className="dc-badge dc-badge-cobalt">{pack.badge}</span>
                </div>
                <div style={{ fontSize: "2rem", fontWeight: 800, letterSpacing: "-0.03em", fontFamily: "var(--dc-font-display)" }}>
                  ${pack.priceUsd} <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--dc-ink-subtle)" }}>/ {pack.credits} credits</span>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6, fontSize: "0.86rem", color: "var(--dc-ink-muted)" }}>
                  {pack.features.slice(0, 3).map((f) => (
                    <li key={f} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <Check size={14} style={{ color: "var(--dc-primary)", flexShrink: 0 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* H2 #8: Frequently Asked Questions */}
        <section className="dc-section">
          <span className="dc-eyebrow-label">Compliance FAQ</span>
          <h2 className="dc-section-heading">Frequently Asked Questions</h2>
          <div className="dc-faq-list" style={{ marginTop: 18 }}>
            {HOME_FAQS.map((item) => (
              <details key={item.q} className="dc-faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
