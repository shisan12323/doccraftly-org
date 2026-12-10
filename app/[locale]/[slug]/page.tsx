import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EuViewerPageTemplate, buildEuViewerMetadata } from "@/components/EuViewerPageTemplate";
import { LOCALIZED_EU_VIEWER_PAGES, getEuViewerPageByLocaleSlug } from "@/lib/eu-viewer-pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALIZED_EU_VIEWER_PAGES.map((p) => ({
    locale: p.locale,
    slug: p.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getEuViewerPageByLocaleSlug(locale, slug);
  if (!page) return {};
  return buildEuViewerMetadata(page);
}

export default async function LocalizedEuViewerPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const page = getEuViewerPageByLocaleSlug(locale, slug);
  if (!page) notFound();
  return <EuViewerPageTemplate page={page} />;
}
