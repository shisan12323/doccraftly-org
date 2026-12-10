import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EuViewerPageTemplate, buildEuViewerMetadata } from "@/components/EuViewerPageTemplate";
import { getEuViewerPageBySlug } from "@/lib/eu-viewer-pages";

const PAGE = getEuViewerPageBySlug("xml-invoice-viewer");

export const metadata: Metadata = PAGE ? buildEuViewerMetadata(PAGE) : {};

export default function XmlInvoiceViewerPage() {
  if (!PAGE) notFound();
  return <EuViewerPageTemplate page={PAGE} />;
}
