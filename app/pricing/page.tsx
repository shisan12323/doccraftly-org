import type { Metadata } from "next";
import { PricingClient } from "@/components/PricingClient";
import { CREDIT_PACKS } from "@/lib/credits";
import { SITE_NAME, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: `One-Time Credit Packs & Pricing | ${SITE_NAME}`,
  description:
    "Pay once, export forever. Starter ($9 / 30 credits), Business ($24 / 100 credits), and Accounting ($59 / 300 credits) for unwatermarked PDF/A-3 + EN 16931 XML exports.",
  alternates: { canonical: absoluteUrl("/pricing") },
  openGraph: {
    url: absoluteUrl("/pricing"),
    title: `One-Time Credit Packs | ${SITE_NAME}`,
    description: "Permanent credit packs for clean unwatermarked PDF/A-3 + EN 16931 XML + ZIP exports and R2 archiving.",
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
        <div className="dc-hero-badge">Zero Subscriptions · Credits Never Expire</div>
        <h1 className="dc-hero-title">One-Time Credit Packs for Clean Compliance Exports</h1>
        <p className="dc-hero-lead">
          Calculate totals, validate EN 16931 XML, and download watermarked drafts for free. Spend 1 credit per clean
          unwatermarked PDF/A-3, XML, or batch ZIP export. Every new account starts with 10 free welcome credits.
        </p>
      </section>

      <section className="dc-section" style={{ paddingTop: 10 }}>
        <PricingClient packs={CREDIT_PACKS} />
      </section>

      <section className="dc-section">
        <figure className="dc-og-figure">
          <img
            src="/og/pricing.png"
            alt="DocCraftly One-Time Credit Packs — Starter $9, Business $24, Accounting $59"
            width={1200}
            height={630}
          />
          <figcaption className="dc-og-caption">
            Transparent pay-as-you-go credit packs with instant balance top-up and zero recurring charges.
          </figcaption>
        </figure>
      </section>
    </div>
  );
}
