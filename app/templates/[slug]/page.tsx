import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { DocumentWorkbench } from "@/components/DocumentWorkbench";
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
  const tpl = getDocTemplateBySlug(slug);
  if (!tpl) notFound();

  const initialPayload = getMergedPayloadForTemplate(tpl);
  const related = DOC_TEMPLATES.filter((t) => t.slug !== tpl.slug && t.category === tpl.category).slice(0, 3);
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
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Templates", item: `${SITE_URL}/#templates` },
          { "@type": "ListItem", position: 3, name: tpl.h1, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: tpl.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  return (
    <div className="dc-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="dc-hero">
        <nav className="dc-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/#templates">Templates</Link>
          <span>/</span>
          <span>{tpl.standard}</span>
        </nav>

        <div className="dc-hero-badge">
          {tpl.badge} · {tpl.region} · {tpl.standard}
        </div>
        <h1 className="dc-hero-title">{tpl.h1}</h1>
        <p className="dc-hero-lead">{tpl.lead}</p>
      </section>

      <DocumentWorkbench initialPayload={initialPayload} templateSlug={tpl.slug} />

      {/* Unique 1200x630 visual rendered visibly AND linked in og:image */}
      <section className="dc-section">
        <figure className="dc-og-figure">
          <img src={tpl.ogImage} alt={tpl.ogAlt} width={1200} height={630} />
          <figcaption className="dc-og-caption">{tpl.ogAlt}</figcaption>
        </figure>
      </section>

      {/* Compliance Checklist */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{tpl.standard} Compliance Checklist</h2>
        <ul className="dc-checklist">
          {tpl.checklist.map((item) => (
            <li key={item}>
              <CheckCircle2 size={18} color="#0d9488" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 4+ Marketing & Compliance H2 Sections */}
      <section className="dc-section">
        <div className="dc-card-grid dc-card-grid-2">
          {tpl.sections.map((sec) => (
            <article key={sec.heading} className="dc-card">
              <h2 style={{ margin: 0, fontSize: "1.15rem", color: "var(--dc-ink)" }}>{sec.heading}</h2>
              <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--dc-ink-muted)" }}>{sec.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 4 Template FAQs */}
      <section className="dc-section">
        <h2 className="dc-section-heading">Frequently Asked Questions</h2>
        <div className="dc-faq-list">
          {tpl.faqs.map((faq) => (
            <details key={faq.question} className="dc-faq-item">
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Related Templates */}
      {related.length > 0 && (
        <section className="dc-section">
          <h2 className="dc-section-heading">Related {tpl.category} Templates</h2>
          <div className="dc-card-grid dc-card-grid-3">
            {related.map((rel) => (
              <Link key={rel.slug} href={`/templates/${rel.slug}`} className="dc-card dc-card-link">
                <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{rel.badge}</span>
                <strong style={{ color: "var(--dc-ink)" }}>{rel.h1.split("—")[0].trim()}</strong>
                <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{rel.standard}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", fontWeight: 700, color: "var(--dc-primary)", marginTop: "auto" }}>
                  Open Template <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
