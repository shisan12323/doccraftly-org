import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { DOC_TEMPLATES } from "@/lib/doc-templates";
import { EU_VIEWER_PAGES } from "@/lib/eu-viewer-pages";
import { NON_DEFAULT_LOCALES } from "@/lib/i18n";

const LAST_MODIFIED = new Date("2026-12-09T00:00:00.000Z");
const VIEWERS_MODIFIED = new Date("2026-12-10T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_URL}/templates`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.95 },
    { url: `${SITE_URL}/pricing`, lastModified: LAST_MODIFIED, changeFrequency: "monthly", priority: 0.85 },
    { url: `${SITE_URL}/about`, lastModified: LAST_MODIFIED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, lastModified: LAST_MODIFIED, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/refund-policy`, lastModified: LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/cookie-policy`, lastModified: LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
  ];

  const localeRoutes: MetadataRoute.Sitemap = NON_DEFAULT_LOCALES.map((loc) => ({
    url: `${SITE_URL}/${loc}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const viewerRoutes: MetadataRoute.Sitemap = EU_VIEWER_PAGES.map((v) => ({
    url: `${SITE_URL}${v.path}`,
    lastModified: VIEWERS_MODIFIED,
    changeFrequency: "weekly",
    priority: 0.92,
  }));

  const templateRoutes: MetadataRoute.Sitemap = DOC_TEMPLATES.map((t) => ({
    url: `${SITE_URL}/templates/${t.slug}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly",
    priority: 0.88,
  }));

  return [...staticRoutes, ...localeRoutes, ...viewerRoutes, ...templateRoutes];
}
