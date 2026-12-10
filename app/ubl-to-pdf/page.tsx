import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EuViewerPageTemplate, buildEuViewerMetadata } from "@/components/EuViewerPageTemplate";
import { getEuViewerPageBySlug } from "@/lib/eu-viewer-pages";

const PAGE = getEuViewerPageBySlug("ubl-to-pdf");

export const metadata: Metadata = PAGE ? buildEuViewerMetadata(PAGE) : {};

export default function UblToPdfPage() {
  if (!PAGE) notFound();
  return <EuViewerPageTemplate page={PAGE} />;
}
