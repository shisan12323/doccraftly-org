import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, ShieldCheck } from "lucide-react";
import { EuInvoiceViewerWorkbench } from "@/components/EuInvoiceViewerWorkbench";
import { CREDIT_PACKS } from "@/lib/credits";
import { EU_VIEWER_PAGES, type EuViewerPageSpec, type ViewerLocale } from "@/lib/eu-viewer-pages";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

const TEMPLATE_CHROME: Record<
  ViewerLocale,
  {
    crumbHub: string;
    colCapability: string;
    colFree: string;
    colPro: string;
    oneTimeLabel: string;
    choosePackPrefix: string;
    openTool: string;
  }
> = {
  en: {
    crumbHub: "EU E-Invoice Viewers",
    colCapability: "Capability",
    colFree: "Free Browser Mode",
    colPro: "One-Time Credit Pack",
    oneTimeLabel: "one-time · permanent credits",
    choosePackPrefix: "Choose",
    openTool: "Open Tool",
  },
  de: {
    crumbHub: "E-Rechnung Viewer",
    colCapability: "Funktion",
    colFree: "Kostenlos im Browser",
    colPro: "Einmaliges Credit-Paket",
    oneTimeLabel: "einmalig · unbegrenzt gültig",
    choosePackPrefix: "Auswählen:",
    openTool: "Tool öffnen",
  },
  fr: {
    crumbHub: "Lecteurs Facture XML",
    colCapability: "Fonctionnalité",
    colFree: "Mode Gratuit Local",
    colPro: "Pack Crédits Unique",
    oneTimeLabel: "paiement unique · crédits permanents",
    choosePackPrefix: "Choisir",
    openTool: "Ouvrir l'outil",
  },
  it: {
    crumbHub: "Lettori Fattura XML & P7M",
    colCapability: "Funzionalità",
    colFree: "Modalità Gratuita Locale",
    colPro: "Pacchetto Crediti Una Tantum",
    oneTimeLabel: "una tantum · senza scadenza",
    choosePackPrefix: "Scegli",
    openTool: "Apri strumento",
  },
  pl: {
    crumbHub: "Czytniki e-Faktur KSeF & UE",
    colCapability: "Funkcja",
    colFree: "Darmowy tryb lokalny",
    colPro: "Jednorazowy pakiet kredytów",
    oneTimeLabel: "jednorazowo · bez wygasania",
    choosePackPrefix: "Wybierz",
    openTool: "Otwórz narzędzie",
  },
  nl: {
    crumbHub: "Peppol & XML Viewers",
    colCapability: "Functie",
    colFree: "Gratis Browser-modus",
    colPro: "Eenmalig Creditpakket",
    oneTimeLabel: "eenmalig · blijvend geldig",
    choosePackPrefix: "Kies",
    openTool: "Tool openen",
  },
};

export function buildEuViewerMetadata(page: EuViewerPageSpec): Metadata {
  const url = absoluteUrl(page.path);
  const ogImg = absoluteUrl(page.ogImage);

  // Clean hreflang family linking primary viewer landing page per language
  const hreflangMap: Record<string, string> = {
    "x-default": absoluteUrl("/xml-invoice-viewer"),
    en: absoluteUrl("/xml-invoice-viewer"),
    de: absoluteUrl("/de/xrechnung-viewer"),
    fr: absoluteUrl("/fr/lecteur-factur-x"),
    it: absoluteUrl("/it/aprire-file-p7m"),
    pl: absoluteUrl("/pl/czytnik-ksef-xml"),
    nl: absoluteUrl("/nl/peppol-xml-viewer"),
  };

  return {
    title: `${page.title} | ${SITE_NAME}`,
    description: page.metaDescription,
    keywords: [
      ...page.keywords.core,
      ...page.keywords.secondary,
      ...page.keywords.scene,
      ...page.keywords.longtail,
    ],
    alternates: {
      canonical: url,
      languages: hreflangMap,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url,
      title: page.title,
      description: page.metaDescription,
      images: [{ url: ogImg, width: 1200, height: 630, alt: page.ogAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.metaDescription,
      images: [ogImg],
    },
  };
}

export function EuViewerPageTemplate({ page }: { page: EuViewerPageSpec }) {
  const chrome = TEMPLATE_CHROME[page.locale];
  const pageUrl = absoluteUrl(page.path);
  const sameLocale = EU_VIEWER_PAGES.filter((p) => p.id !== page.id && p.locale === page.locale);
  const otherLocales = EU_VIEWER_PAGES.filter((p) => p.id !== page.id && p.locale !== page.locale);
  const related = [...sameLocale, ...otherLocales].slice(0, 6);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `${page.h1} — ${SITE_NAME}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: page.locale,
        url: pageUrl,
        image: absoluteUrl(page.ogImage),
        description: page.metaDescription,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "HowTo",
        name: page.h2Steps,
        step: page.steps.map((s, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: s.title,
          text: s.detail,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "EU E-Invoice Viewers", item: absoluteUrl("/xml-invoice-viewer") },
          { "@type": "ListItem", position: 3, name: page.h1, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  // H2 #1: Why Zero-Upload + Spec Card + Unique Page Image
  const whySection = (
    <section key="why" className="dc-section">
      <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "start", gap: 28 }}>
        <div>
          <h2 className="dc-section-heading" style={{ marginTop: 0 }}>{page.h2Why}</h2>
          <p style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--dc-ink)", lineHeight: 1.55, margin: "0 0 12px" }}>
            {page.whyLead}
          </p>
          {page.whyParagraphs.map((para, idx) => (
            <p key={idx} style={{ fontSize: "0.95rem", color: "var(--dc-ink-muted)", lineHeight: 1.7, margin: "0 0 12px" }}>
              {para}
            </p>
          ))}
          <ul className="dc-checklist" style={{ marginTop: 14 }}>
            {page.checklist.map((item) => (
              <li key={item}>
                <CheckCircle2 size={18} color="#0d9488" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div style={{ display: "grid", gap: 18 }}>
          <div style={{ background: "#0f172a", color: "#f8fafc", borderRadius: 16, padding: 22 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: "#38bdf8", textTransform: "uppercase", marginBottom: 12 }}>
              {page.specTitle}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {page.specMetrics.map((m) => (
                <div key={m.label} style={{ background: "rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>{m.label}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4 }}>{m.value}</div>
                </div>
              ))}
            </div>
          </div>

          <figure className="dc-og-figure" style={{ margin: 0 }}>
            <img src={page.ogImage} alt={page.ogAlt} width={1200} height={630} loading="eager" />
            <figcaption className="dc-og-caption">{page.ogAlt}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );

  // H2 #2: Visual Workflow Cards
  const visualSection = (
    <section key="visual" className="dc-section">
      <h2 className="dc-section-heading">{page.h2Visual}</h2>
      <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.96rem", maxWidth: 800, margin: "0 0 18px" }}>
        {page.visualIntro}
      </p>
      <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
        {page.visualCards.map((c) => (
          <article key={c.title} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{c.tag}</span>
            <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{c.title}</h3>
            <p style={{ margin: 0, fontSize: "0.91rem", color: "var(--dc-ink-muted)", lineHeight: 1.62 }}>{c.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );

  // H2 #3: 3-Step HowTo
  const stepsSection = (
    <section key="steps" className="dc-section">
      <h2 className="dc-section-heading">{page.h2Steps}</h2>
      <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
        {page.steps.map((s) => (
          <article key={s.num} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "#1d4ed8",
                color: "#fff",
                fontWeight: 800,
                fontFamily: "ui-monospace, SFMono-Regular, monospace",
              }}
            >
              {s.num}
            </span>
            <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{s.title}</h3>
            <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{s.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );

  // H2 #4: Single Free vs Batch Pro Comparison
  const compareSection = (
    <section key="compare" className="dc-section">
      <h2 className="dc-section-heading">{page.h2BatchCompare}</h2>
      <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.95rem", maxWidth: 800, margin: "0 0 18px" }}>
        {page.batchCompareIntro}
      </p>
      <div className="dc-card" style={{ padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.92rem" }}>
          <thead>
            <tr style={{ background: "#f1f5f9", color: "#0f172a", textAlign: "left" }}>
              <th style={{ padding: "12px 16px" }}>{chrome.colCapability}</th>
              <th style={{ padding: "12px 16px" }}>{chrome.colFree}</th>
              <th style={{ padding: "12px 16px", color: "#1d4ed8" }}>{chrome.colPro}</th>
            </tr>
          </thead>
          <tbody>
            {page.compareRows.map((row) => (
              <tr key={row.feature} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={{ padding: "12px 16px", fontWeight: 700, color: "var(--dc-ink)" }}>{row.feature}</td>
                <td style={{ padding: "12px 16px", color: "var(--dc-ink-muted)" }}>{row.singleFree}</td>
                <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f766e" }}>{row.batchPro}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  // Rotate top 4 core sections across sibling pages for DOM differentiation
  const rotatedCore =
    page.layoutVariant === 0
      ? [whySection, visualSection, stepsSection, compareSection]
      : page.layoutVariant === 1
        ? [visualSection, whySection, compareSection, stepsSection]
        : [stepsSection, whySection, visualSection, compareSection];

  return (
    <div className="dc-container" lang={page.locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Compact Mobile-First Hero -> Tool Directly Above the Fold */}
      <section className="dc-hero">
        <nav className="dc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/"><span>DocCraftly</span></Link>
          <span>/</span>
          <Link href="/xml-invoice-viewer"><span>{chrome.crumbHub}</span></Link>
          <span>/</span>
          <span>{page.countryLabel}</span>
        </nav>

        <div className="dc-hero-badge" style={{ whiteSpace: "normal", lineHeight: 1.4 }}>
          {page.badge}
        </div>
        <h1 className="dc-hero-title">{page.h1}</h1>
        <p className="dc-hero-lead" style={{ textWrap: "balance" }}>{page.lead}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {page.trustBadges.map((b) => (
            <span
              key={b}
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                padding: "5px 11px",
                borderRadius: 999,
                background: "#fff",
                border: "1px solid #cbd5e1",
                color: "#0f172a",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <ShieldCheck size={14} color="#0d9488" aria-hidden="true" />
              <span>{b}</span>
            </span>
          ))}
        </div>
      </section>

      {/* First-Fold Real Interactive 100% Browser-Local EU Viewer + Batch Aggregator */}
      <EuInvoiceViewerWorkbench
        locale={page.locale}
        defaultFormat={page.defaultFormat}
        defaultTab={page.defaultTab}
        pageSlug={page.id}
        labels={page.uiLabels}
      />

      {/* Rotated 4 Core H2 Sections */}
      {rotatedCore}

      {/* H2 #5: Compliance Scope & Honest Boundaries */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Scope}</h2>
        <div className="dc-card-grid dc-card-grid-2" style={{ gap: 20 }}>
          <article className="dc-card" style={{ borderTop: "4px solid #0d9488" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "1.06rem", color: "#0f766e" }}>{page.inScopeTitle}</h3>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: "0.93rem", color: "var(--dc-ink)" }}>
              {page.inScope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <article className="dc-card" style={{ borderTop: "4px solid #b45309" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "1.06rem", color: "#9a3412" }}>{page.outScopeTitle}</h3>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: "0.93rem", color: "var(--dc-ink-muted)" }}>
              {page.outScope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      {/* H2 #6: Who Uses & Real Scenarios */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Personas}</h2>
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {page.personas.map((p) => (
            <article key={p.role} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{p.badge}</span>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{p.role}</h3>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>
                {p.scenario}
              </p>
              <p style={{ margin: "auto 0 0", paddingTop: 10, borderTop: "1px solid #e2e8f0", fontSize: "0.88rem", fontWeight: 700, color: "#0f766e", display: "flex", gap: 6, alignItems: "flex-start" }}>
                <Check size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>{p.outcome}</span>
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* H2 #7: Single-Source One-Time Credit Packs */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Pricing}</h2>
        <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.95rem", maxWidth: 780, margin: "0 0 18px" }}>
          {page.pricingSub}
        </p>
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {CREDIT_PACKS.map((pack) => (
            <article
              key={pack.id}
              className="dc-card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                border: pack.id === "business" ? "2px solid #1d4ed8" : undefined,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{pack.name}</h3>
                <span className="dc-badge dc-badge-cobalt">{pack.badge}</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "var(--dc-ink)" }} translate="no" className="notranslate">
                ${pack.priceUsd}{" "}
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--dc-ink-muted)" }}>
                  · {pack.credits} credits ({chrome.oneTimeLabel})
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)" }}>{pack.description}</p>
              <ul style={{ margin: "4px 0 12px", paddingLeft: 18, display: "grid", gap: 6, fontSize: "0.88rem", color: "var(--dc-ink)" }}>
                {pack.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <Link
                href="/pricing"
                style={{
                  marginTop: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 44,
                  borderRadius: 10,
                  background: "#1d4ed8",
                  color: "#fff",
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                }}
              >
                <span>{chrome.choosePackPrefix} {pack.name}</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* H2 #8: 6 Deep Native FAQs */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Faq}</h2>
        <div className="dc-faq-list">
          {page.faqs.map((faq) => (
            <details key={faq.question} className="dc-faq-item">
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Related European E-Invoice Viewers (Internal Linking Mesh) */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Related}</h2>
        <div className="dc-card-grid dc-card-grid-3">
          {related.map((rel) => (
            <Link key={rel.id} href={rel.path} className="dc-card dc-card-link">
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>
                {rel.locale.toUpperCase()} · {rel.countryLabel}
              </span>
              <strong style={{ color: "var(--dc-ink)" }}>{rel.h1}</strong>
              <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{rel.standardLabel}</span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  color: "var(--dc-primary)",
                  marginTop: "auto",
                }}
              >
                <span>{chrome.openTool}</span> <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
