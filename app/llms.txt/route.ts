import { SITE_NAME, SITE_TAGLINE, SITE_URL, CONTACT_EMAIL } from "@/lib/site";
import { DOC_TEMPLATES } from "@/lib/doc-templates";
import { EU_VIEWER_PAGES } from "@/lib/eu-viewer-pages";
import { NON_DEFAULT_LOCALES } from "@/lib/i18n";

export async function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE}`,
    "",
    `- Website: ${SITE_URL}`,
    `- Support: ${CONTACT_EMAIL}`,
    `- Full Reference: ${SITE_URL}/llms-full.txt`,
    "",
    "## Core Pages",
    `- [Compliance Invoice Workbench](${SITE_URL}/)`,
    `- [One-Time Credit Packs](${SITE_URL}/pricing)`,
    `- [About DocCraftly](${SITE_URL}/about)`,
    `- [Contact Support](${SITE_URL}/contact)`,
    ...NON_DEFAULT_LOCALES.map((loc) => `- [Localized Workbench (${loc.toUpperCase()})](${SITE_URL}/${loc})`),
    "",
    `## ${EU_VIEWER_PAGES.length} European & Nordic Browser-Local XML & .P7M Invoice Viewers`,
    ...EU_VIEWER_PAGES.map((v) => `- [${v.h1}](${SITE_URL}${v.path}): ${v.metaDescription}`),
    "",
    `## ${DOC_TEMPLATES.length} Compliance Document Templates`,
    ...DOC_TEMPLATES.map((t) => `- [${t.h1}](${SITE_URL}/templates/${t.slug}): ${t.metaDescription}`),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
