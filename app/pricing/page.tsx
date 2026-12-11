import type { Metadata } from "next";
import { PricingClient } from "@/components/PricingClient";
import { SaasConversionShowcase } from "@/components/SaasConversionShowcase";
import { CREDIT_PACKS } from "@/lib/credits";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `One-Time Credit Packs & Pricing | ${SITE_NAME}`,
  description:
    "Pay once, export forever. Starter ($19 / 25 credits), Business ($39 / 100 credits), and Accounting ($79 / 300 credits) for clean unwatermarked PDF/A-3 + EN 16931 XML exports. 7-day money-back guarantee.",
  alternates: { canonical: absoluteUrl("/pricing") },
  openGraph: {
    url: absoluteUrl("/pricing"),
    title: `One-Time Credit Packs | ${SITE_NAME}`,
    description: "Permanent one-time credit packs from $19 for clean unwatermarked PDF/A-3 + EN 16931 XML + ZIP exports. Zero recurring subscriptions.",
    images: [{ url: absoluteUrl("/og/pricing.png"), width: 1200, height: 630, alt: "DocCraftly One-Time Credit Packs" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [absoluteUrl("/og/pricing.png")],
  },
};

export default function PricingPage() {
  return (
    <div className="dc-container">
      <section className="dc-hero">
        <div className="dc-hero-badge">One-Time Buyout · Zero Subscriptions · 7-Day Money-Back Guarantee</div>
        <h1 className="dc-hero-title">One-Time Credit Packs for Clean Compliance Exports</h1>
        <p className="dc-hero-lead">
          Build invoices, calculate taxes, validate EN 16931 XML, and download watermarked drafts 100% free. Spend 1
          credit per clean unwatermarked PDF/A-3, XML, Swiss QR, ZATCA, or batch ZIP export — credits never expire.
        </p>
      </section>

      <section className="dc-section" style={{ paddingTop: 10 }}>
        <PricingClient packs={CREDIT_PACKS} />
      </section>

      <SaasConversionShowcase />

      <section className="dc-section">
        <figure className="dc-og-figure">
          <img
            src="/og/pricing.png"
            alt="DocCraftly One-Time Credit Packs — Starter $19, Business $39, Accounting $79"
            width={1200}
            height={630}
          />
          <figcaption className="dc-og-caption">
            Transparent pay-as-you-go credit packs with instant balance top-up, 7-day refund protection, and zero recurring charges.
          </figcaption>
        </figure>
      </section>
    </div>
  );
}
