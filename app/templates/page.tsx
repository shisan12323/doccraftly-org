import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DOC_TEMPLATES } from "@/lib/doc-templates";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `E-Invoice & Compliance Templates Directory | ${SITE_NAME}` },
  description:
    "Browse every EU EN 16931 e-invoice, ZUGFeRD 2.3, XRechnung 3.0, Factur-X, Japan Qualified Invoice, export packing list, and receipt template in DocCraftly.",
  alternates: { canonical: `${SITE_URL}/templates` },
  openGraph: {
    url: `${SITE_URL}/templates`,
    images: [{ url: absoluteUrl("/og/templates-catalog.png"), width: 1200, height: 630, alt: "DocCraftly E-Invoice Catalog" }],
  },
};

export default function TemplatesCatalogPage() {
  const categories = Array.from(new Set(DOC_TEMPLATES.map((t) => t.category)));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${SITE_NAME} Compliance Document & E-Invoice Directory`,
    url: `${SITE_URL}/templates`,
    numberOfItems: DOC_TEMPLATES.length,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="dc-hero-band">
        <div className="dc-container">
          <section className="dc-hero">
            <nav className="dc-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span>/</span>
              <span>Templates</span>
            </nav>
            <h1 className="dc-hero-title">Compliance Invoice &amp; E-Invoice Directory</h1>
            <p className="dc-hero-lead">
              Choose any regional statutory schema to launch the browser workbench with pre-configured VAT rules, XML fields, and EPC GiroCode QR codes.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }}>
              {categories.map((cat) => (
                <a
                  key={cat}
                  href={`#cat-${cat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                  className="dc-btn dc-btn-outline dc-btn-sm"
                >
                  {cat}
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="dc-container">
        <section className="dc-section" style={{ display: "grid", gap: 44 }}>
          {categories.map((cat) => {
            const items = DOC_TEMPLATES.filter((t) => t.category === cat);
            return (
              <div key={cat} id={`cat-${cat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                <span className="dc-eyebrow-label">{cat}</span>
                <h2 className="dc-section-heading">{cat} Templates</h2>
                <div className="dc-card-grid dc-card-grid-3" style={{ marginTop: 16 }}>
                  {items.map((tpl) => (
                    <Link key={tpl.slug} href={`/templates/${tpl.slug}`} className="dc-card dc-card-link">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                        <span className="dc-badge dc-badge-cobalt">{tpl.badge}</span>
                        <span style={{ fontSize: "0.76rem", color: "var(--dc-ink-subtle)" }}>{tpl.region}</span>
                      </div>
                      <strong style={{ fontSize: "0.98rem", color: "var(--dc-ink)" }}>{tpl.h1.split("—")[0].trim()}</strong>
                      <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{tpl.standard}</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.82rem", fontWeight: 600, color: "var(--dc-primary)", marginTop: "auto" }}>
                        <span>Open Workbench</span>
                        <ArrowRight size={14} />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
