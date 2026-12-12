import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { DocumentWorkbench } from "@/components/DocumentWorkbench";
import { SaasConversionShowcase } from "@/components/SaasConversionShowcase";
import { DOC_TEMPLATES, getDocTemplateBySlug, getMergedPayloadForTemplate } from "@/lib/doc-templates";
import { LOCALE_MAP, NON_DEFAULT_LOCALES, isSupportedLocale } from "@/lib/i18n";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return NON_DEFAULT_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") return {};
  const meta = LOCALE_MAP[locale];
  const url = `${SITE_URL}/${locale}`;
  const shortTitle = `${meta.heroTitle.slice(0, 52).trim()} | ${SITE_NAME}`;

  return {
    title: { absolute: shortTitle },
    description: meta.heroSubtitle,
    alternates: {
      canonical: url,
      languages: {
        "x-default": SITE_URL,
        en: SITE_URL,
        ...Object.fromEntries(NON_DEFAULT_LOCALES.map((loc) => [loc, `${SITE_URL}/${loc}`])),
      },
    },
    openGraph: {
      url,
      title: shortTitle,
      description: meta.heroSubtitle,
      images: [{ url: absoluteUrl(`/og/locale-${locale}.png`), width: 1200, height: 630, alt: meta.heroTitle }],
    },
  };
}

export default async function LocalizedHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale) || locale === "en") notFound();

  const meta = LOCALE_MAP[locale];
  const defaultTemplate = getDocTemplateBySlug(meta.defaultTemplateSlug);
  const initialPayload = getMergedPayloadForTemplate(defaultTemplate);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: meta.heroTitle,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: meta.htmlLang,
    url: `${SITE_URL}/${locale}`,
    description: meta.heroSubtitle,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <div className="dc-container" lang={meta.htmlLang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="dc-hero">
        <div className="dc-hero-badge" style={{ whiteSpace: "normal", lineHeight: 1.4 }}>{meta.heroBadge}</div>
        <h1 className="dc-hero-title">{meta.heroTitle}</h1>
        <p className="dc-hero-lead">{meta.heroSubtitle}</p>
        {meta.featuredViewerPath && meta.featuredViewerLabel && (
          <div style={{ marginTop: 14 }}>
            <Link
              href={meta.featuredViewerPath}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 10,
                background: "#1d4ed8",
                color: "#fff",
                fontWeight: 700,
                fontSize: "0.92rem",
                textDecoration: "none",
              }}
            >
              <span>{meta.featuredViewerLabel}</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>

      <DocumentWorkbench
        initialPayload={initialPayload}
        templateSlug={defaultTemplate?.slug}
        locale={locale === "de" ? "de" : "en"}
      />

      <SaasConversionShowcase locale={locale} />

      <section className="dc-section">
        <h2 className="dc-section-heading">{meta.complianceHeading}</h2>
        <figure className="dc-og-figure">
          <img src={`/og/locale-${locale}.png`} alt={meta.heroTitle} width={1200} height={630} />
          <figcaption className="dc-og-caption">{meta.heroSubtitle}</figcaption>
        </figure>
      </section>

      <section className="dc-section">
        <h2 className="dc-section-heading">{meta.templatesHeading}</h2>
        <div className="dc-card-grid dc-card-grid-3">
          {DOC_TEMPLATES.slice(0, 12).map((tpl) => (
            <Link key={tpl.slug} href={`/templates/${tpl.slug}`} className="dc-card dc-card-link">
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{tpl.badge}</span>
              <strong style={{ color: "var(--dc-ink)" }}>{tpl.h1.split("—")[0].trim()}</strong>
              <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{tpl.standard}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", fontWeight: 700, color: "var(--dc-primary)", marginTop: "auto" }}>
                {meta.ctaWorkbench} <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
