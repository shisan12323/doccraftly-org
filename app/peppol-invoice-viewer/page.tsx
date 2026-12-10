import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EuViewerPageTemplate, buildEuViewerMetadata } from "@/components/EuViewerPageTemplate";
import { getEuViewerPageBySlug } from "@/lib/eu-viewer-pages";

const PAGE = getEuViewerPageBySlug("peppol-invoice-viewer");

export const metadata: Metadata = PAGE ? buildEuViewerMetadata(PAGE) : {};

export default function PeppolInvoiceViewerPage() {
  if (!PAGE) notFound();
  return <EuViewerPageTemplate page={PAGE} />;
}
