import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, CheckCircle2, ShieldAlert } from "lucide-react";
import { DocumentWorkbench } from "@/components/DocumentWorkbench";
import { SaasConversionShowcase } from "@/components/SaasConversionShowcase";
import { CREDIT_PACKS } from "@/lib/credits";
import { getCountryPolicyProfile } from "@/lib/country-policy-guide";
import { getDocRichContent } from "@/lib/doc-inner-content";
import { DOC_TEMPLATES, getDocTemplateBySlug, getMergedPayloadForTemplate } from "@/lib/doc-templates";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_TEMPLATES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tpl = getDocTemplateBySlug(slug);
  if (!tpl) return {};

  const url = absoluteUrl(`/templates/${tpl.slug}`);
  const ogImg = absoluteUrl(tpl.ogImage);

  return {
    title: tpl.title,
    description: tpl.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url,
      title: tpl.title,
      description: tpl.metaDescription,
      images: [{ url: ogImg, width: 1200, height: 630, alt: tpl.ogAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: tpl.title,
      description: tpl.metaDescription,
      images: [ogImg],
    },
  };
}

export default async function TemplatePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tplIndex = DOC_TEMPLATES.findIndex((t) => t.slug === slug);
  const tpl = tplIndex >= 0 ? DOC_TEMPLATES[tplIndex] : getDocTemplateBySlug(slug);
  if (!tpl) notFound();

  const initialPayload = getMergedPayloadForTemplate(tpl);
  const rich = getDocRichContent(tpl, Math.max(0, tplIndex));
  const policy = getCountryPolicyProfile(tpl);
  const sameCat = DOC_TEMPLATES.filter((t) => t.slug !== tpl.slug && t.category === tpl.category);
  const related = [
    ...sameCat,
    ...DOC_TEMPLATES.filter((t) => t.slug !== tpl.slug && t.category !== tpl.category),
  ].slice(0, 6);
  const pageUrl = `${SITE_URL}/templates/${tpl.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `${tpl.h1} — ${SITE_NAME}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: pageUrl,
        image: absoluteUrl(tpl.ogImage),
        description: tpl.metaDescription,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "HowTo",
        name: rich.stepsHeading,
        step: rich.steps.map((s, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: s.title,
          text: s.detail,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Templates", item: `${SITE_URL}/#templates` },
          { "@type": "ListItem", position: 3, name: tpl.h1, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: rich.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  const splitIntroSection = (
    <section key="split" className="dc-section">
      <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "start", gap: 28 }}>
        <div>
          <h2 className="dc-section-heading" style={{ marginTop: 0 }}>{rich.whyHeading}</h2>
          <p style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--dc-ink)", lineHeight: 1.55, margin: "0 0 12px" }}>
            {rich.whyLead}
          </p>
          {rich.whyParagraphs.map((p, idx) => (
            <p key={idx} style={{ fontSize: "0.95rem", color: "var(--dc-ink-muted)", lineHeight: 1.7, margin: "0 0 12px" }}>
              {p}
            </p>
          ))}
          <ul className="dc-checklist" style={{ marginTop: 14 }}>
            {tpl.checklist.map((item) => (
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
              {rich.specTitle}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {rich.specMetrics.map((m) => (
                <div key={m.label} style={{ background: "rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>{m.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{m.value}</div>
                </div>
              ))}
            </div>
          </div>

          <figure className="dc-og-figure" style={{ margin: 0 }}>
            <img src={tpl.ogImage} alt={tpl.ogAlt} width={1200} height={630} loading="eager" />
            <figcaption className="dc-og-caption">{tpl.ogAlt}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );

  const v = rich.layoutVariant;
  const visualShowcaseSection = (
    <section key="visuals" className="dc-section">
      <h2 className="dc-section-heading">{rich.visualsHeading}</h2>
      <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.96rem", maxWidth: 780, margin: "0 0 18px" }}>
        {rich.visualsIntro}
      </p>
      {v === 2 ? (
        <div style={{ display: "grid", gap: 18 }}>
          {rich.visuals.map((vis, idx) => (
            <article key={vis.src} className="dc-card" style={{ padding: 16 }}>
              <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "center", gap: 18 }}>
                <figure style={{ margin: 0, order: idx % 2 === 1 ? 2 : 1, borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0" }}>
                  <img src={vis.src} alt={vis.alt} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="lazy" />
                </figure>
                <div style={{ order: idx % 2 === 1 ? 1 : 2 }}>
                  <h3 style={{ margin: "0 0 8px", fontSize: "1.08rem", color: "var(--dc-ink)" }}>{vis.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.65 }}>{vis.caption}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : v === 1 || v === 4 ? (
        <div style={{ display: "grid", gap: 18 }}>
          {rich.visuals[0] && (
            <figure className="dc-card" style={{ margin: 0, padding: 0, overflow: "hidden" }}>
              <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "center", gap: 0 }}>
                <img src={rich.visuals[0].src} alt={rich.visuals[0].alt} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="lazy" />
                <figcaption style={{ padding: 20 }}>
                  <h3 style={{ margin: "0 0 8px", fontSize: "1.1rem", color: "var(--dc-ink)" }}>{rich.visuals[0].title}</h3>
                  <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{rich.visuals[0].caption}</p>
                </figcaption>
              </div>
            </figure>
          )}
          <div className="dc-card-grid dc-card-grid-2" style={{ gap: 18 }}>
            {rich.visuals.slice(1).map((vis) => (
              <figure key={vis.src} className="dc-card" style={{ margin: 0, padding: 0, overflow: "hidden" }}>
                <img src={vis.src} alt={vis.alt} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="lazy" />
                <figcaption style={{ padding: 16 }}>
                  <h3 style={{ margin: "0 0 6px", fontSize: "1.02rem", color: "var(--dc-ink)" }}>{vis.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)", lineHeight: 1.55 }}>{vis.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : (
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {rich.visuals.map((vis) => (
            <figure key={vis.src} className="dc-card" style={{ margin: 0, padding: 0, overflow: "hidden" }}>
              <img src={vis.src} alt={vis.alt} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="lazy" />
              <figcaption style={{ padding: 16 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: "1.02rem", color: "var(--dc-ink)" }}>{vis.title}</h3>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)", lineHeight: 1.55 }}>{vis.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );

  const stepsSection = (
    <section key="steps" className="dc-section">
      <h2 className="dc-section-heading">{rich.stepsHeading}</h2>
      {v === 1 ? (
        <div style={{ display: "grid", gap: 14, borderLeft: "3px solid #1d4ed8", paddingLeft: 20, marginLeft: 8 }}>
          {rich.steps.map((step) => (
            <article key={step.num} className="dc-card" style={{ padding: 16, display: "grid", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 800, padding: "3px 9px", borderRadius: 999, background: "#1d4ed8", color: "#fff", fontFamily: "monospace" }}>
                  STEP {step.num}
                </span>
                <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{step.title}</h3>
              </div>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{step.detail}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {rich.steps.map((step) => (
            <article key={step.num} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: v === 4 ? "4px solid #0d9488" : undefined }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 40,
                  height: 40,
                  borderRadius: v === 3 ? 999 : 10,
                  background: v === 4 ? "#0f766e" : "#1d4ed8",
                  color: "#fff",
                  fontWeight: 800,
                  fontFamily: "ui-monospace, SFMono-Regular, monospace",
                }}
              >
                {step.num}
              </span>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{step.title}</h3>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{step.detail}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  const capabilitiesSection = (
    <section key="caps" className="dc-section">
      <h2 className="dc-section-heading">{rich.capabilitiesHeading}</h2>
      <div className="dc-card-grid dc-card-grid-3" style={{ gap: 16 }}>
        {rich.capabilities.map((cap, idx) => (
          <div key={idx} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 4px" }}>
            <span
              style={{
                flexShrink: 0,
                width: 24,
                height: 24,
                borderRadius: 999,
                background: "#ccfbf1",
                color: "#0f766e",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginTop: 2,
              }}
            >
              <Check size={14} aria-hidden="true" />
            </span>
            <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--dc-ink)", lineHeight: 1.6 }}>{cap}</p>
          </div>
        ))}
      </div>
    </section>
  );

  const orderedCoreSections =
    v === 0
      ? [splitIntroSection, visualShowcaseSection, stepsSection, capabilitiesSection]
      : v === 1
        ? [visualShowcaseSection, stepsSection, splitIntroSection, capabilitiesSection]
        : v === 2
          ? [capabilitiesSection, visualShowcaseSection, splitIntroSection, stepsSection]
          : v === 3
            ? [visualShowcaseSection, splitIntroSection, capabilitiesSection, stepsSection]
            : [stepsSection, splitIntroSection, visualShowcaseSection, capabilitiesSection];

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section
        className="dc-hero"
        style={{
          textAlign: v === 1 ? "center" : "left",
          borderTop: v === 3 ? "4px solid #1d4ed8" : undefined,
          paddingTop: v === 3 ? 20 : undefined,
        }}
      >
        <nav className="dc-breadcrumb" aria-label="Breadcrumb" style={{ justifyContent: v === 1 ? "center" : "flex-start" }}>
          <Link href="/"><span>Home</span></Link>
          <span>/</span>
          <Link href="/#templates"><span>Templates</span></Link>
          <span>/</span>
          <span>{tpl.standard}</span>
        </nav>

        <div className="dc-hero-badge" style={{ whiteSpace: "normal", lineHeight: 1.4 }}>
          {tpl.badge} · {tpl.region} · {tpl.standard}
        </div>
        <h1 className="dc-hero-title">{tpl.h1}</h1>
        <p className="dc-hero-lead" style={{ textWrap: "balance", marginInline: v === 1 ? "auto" : undefined }}>{tpl.lead}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: v === 1 ? "center" : "flex-start" }}>
          {rich.trustBadges.map((b) => (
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
              }}
            >
              ✓ {b}
            </span>
          ))}
        </div>
      </section>

      <DocumentWorkbench initialPayload={initialPayload} templateSlug={tpl.slug} />

      <SaasConversionShowcase />

      {orderedCoreSections}

      {/* Jurisdiction Statutory Policy & Mandatory Fields Matrix */}
      <section className="dc-section">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
          <h2 className="dc-section-heading" style={{ margin: 0 }}>{policy.authorityTitle}</h2>
          <span className="dc-badge dc-badge-cobalt">{policy.statuteBadge}</span>
        </div>
        <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.95rem", lineHeight: 1.65, maxWidth: 860, margin: "0 0 18px" }}>
          {policy.summary}
        </p>
        <div className="dc-card-grid dc-card-grid-2" style={{ gap: 16 }}>
          {policy.mandatoryFields.map((item) => (
            <article key={item.code} className="dc-card" style={{ borderLeft: "4px solid #1d4ed8", padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 11.5, fontWeight: 800, padding: "2px 8px", borderRadius: 6, background: "#eff6ff", color: "#1d4ed8", fontFamily: "monospace" }}>
                  {item.code}
                </span>
                <h3 style={{ margin: 0, fontSize: "0.98rem", color: "var(--dc-ink)" }}>{item.field}</h3>
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)", lineHeight: 1.55 }}>{item.rule}</p>
            </article>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, marginTop: 16 }}>
          <div className="dc-card" style={{ background: "#f8fafc", padding: 14 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#475569" }}>Jurisdiction &amp; Effective Timeline</div>
            <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--dc-ink)", marginTop: 4 }}>{policy.jurisdiction} · {policy.effectiveWindow}</div>
          </div>
          <div className="dc-card" style={{ background: "#f8fafc", padding: 14 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#475569" }}>Statutory Retention Requirement</div>
            <div style={{ fontSize: "0.88rem", color: "var(--dc-ink)", marginTop: 4, lineHeight: 1.5 }}>{policy.retentionRule}</div>
          </div>
          <div className="dc-card" style={{ background: "#fffbeb", borderColor: "#fde68a", padding: 14 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#92400e" }}>Legal Responsibility Boundary</div>
            <div style={{ fontSize: "0.88rem", color: "#78350f", marginTop: 4, lineHeight: 1.5 }}>{policy.legalBoundary}</div>
          </div>
        </div>
      </section>

      {/* Capabilities vs Honest Boundaries */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{rich.scopeHeading}</h2>
        <div className="dc-card-grid dc-card-grid-2" style={{ gap: 20 }}>
          <article className="dc-card" style={{ borderTop: "4px solid #0d9488" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "1.06rem", color: "#0f766e" }}>{rich.inScopeTitle}</h3>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: "0.93rem", color: "var(--dc-ink)" }}>
              {rich.inScope.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </article>
          <article className="dc-card" style={{ borderTop: "4px solid #b45309" }}>
            <h3 style={{ margin: "0 0 10px", fontSize: "1.06rem", color: "#9a3412" }}>{rich.outScopeTitle}</h3>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: "0.93rem", color: "var(--dc-ink-muted)" }}>
              {rich.outScope.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </article>
        </div>
      </section>

      {/* Who Uses & Real-World Scenarios */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{rich.personasHeading}</h2>
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {rich.personas.map((p) => (
            <article key={p.role} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{p.badge}</span>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{p.role}</h3>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>
                <strong>Scenario:</strong> {p.scenario}
              </p>
              <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink)", lineHeight: 1.6 }}>
                <strong>Outcome:</strong> {p.outcome}
              </p>
              <p style={{ margin: "auto 0 0", paddingTop: 10, borderTop: "1px solid #e2e8f0", fontSize: "0.85rem", fontWeight: 700, color: "#1d4ed8" }}>
                Takeaway: {p.takeaway}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Verified Workflow Highlights (Zero Fabricated Testimonials) */}
      <section className="dc-section">
        <h2 className="dc-section-heading">Verified Output &amp; Compliance Fit for {rich.coreKeyword}</h2>
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {rich.reviews.map((r, idx) => (
            <article key={r.context} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>
                Workflow Check #{idx + 1} · {r.context}
              </span>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink)", lineHeight: 1.65 }}>
                Designed for <strong>{r.role}</strong> workflows — validates required fields locally before unwatermarked PDF/A-3 and XML export.
              </p>
              <div style={{ marginTop: "auto", paddingTop: 10, borderTop: "1px solid #e2e8f0", fontSize: "0.82rem", color: "#047857", fontWeight: 700 }}>
                ✓ 100% Browser-Local Generation · 7-Day Guarantee
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Single-Source Pricing */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{rich.pricingHeading}</h2>
        <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.95rem", maxWidth: 760, margin: "0 0 18px" }}>{rich.pricingSub}</p>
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
                ${pack.priceUsd} <span style={{ fontSize: 13, fontWeight: 600, color: "var(--dc-ink-muted)" }}>one-time · {pack.credits} credits</span>
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)" }}>{pack.description}</p>
              <ul style={{ margin: "4px 0 12px", paddingLeft: 18, display: "grid", gap: 6, fontSize: "0.88rem", color: "var(--dc-ink)" }}>
                {pack.features.map((f) => <li key={f}>{f}</li>)}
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
                <span>Choose {pack.name}</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* 6 Deep FAQs */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{rich.faqHeading}</h2>
        <div className="dc-faq-list">
          {rich.faqs.map((faq) => (
            <details key={faq.question} className="dc-faq-item">
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>

        <div
          style={{
            marginTop: 24,
            padding: 18,
            borderRadius: 14,
            border: "1px dashed #94a3b8",
            background: "#f8fafc",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", maxWidth: 820 }}>
            <ShieldAlert size={20} color="#1d4ed8" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div>
              <strong style={{ display: "block", fontSize: 14.5, marginBottom: 4 }}>{rich.noticeHeading}</strong>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--dc-ink-muted)", lineHeight: 1.55 }}>{rich.noticeBody}</p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/privacy" className="dc-mode-tab" style={{ textDecoration: "none", minHeight: 40 }}>
              <span>Privacy Policy</span>
            </Link>
            <Link href="/terms" className="dc-mode-tab" style={{ textDecoration: "none", minHeight: 40 }}>
              <span>Terms of Use</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 6 Balanced Related Templates */}
      {related.length > 0 && (
        <section className="dc-section">
          <h2 className="dc-section-heading">Related {tpl.category} &amp; Compliance Templates</h2>
          <div className="dc-card-grid dc-card-grid-3">
            {related.map((rel) => (
              <Link key={rel.slug} href={`/templates/${rel.slug}`} className="dc-card dc-card-link">
                <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{rel.badge}</span>
                <strong style={{ color: "var(--dc-ink)" }}>{rel.h1.split("—")[0].trim()}</strong>
                <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{rel.standard}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", fontWeight: 700, color: "var(--dc-primary)", marginTop: "auto" }}>
                  <span>Open Template</span> <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
