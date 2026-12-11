export interface CreditPack {
  id: "starter" | "business" | "accounting";
  name: string;
  priceUsd: number;
  amountCents: number;
  credits: number;
  badge: string;
  description: string;
  features: string[];
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Single Project Pack",
    priceUsd: 19,
    amountCents: 1900,
    credits: 25,
    badge: "One-Time · No Subscription",
    description: "Pay once, never expires. Replaces €19–€49/mo accounting subscriptions for project billing.",
    features: [
      "25 clean unwatermarked PDF/A-3 + XML exports ($0.76 / export)",
      "ZUGFeRD 2.3, XRechnung 3.0, Factur-X, PINT AE/SG & Swiss QR-Bill",
      "Scannable EPC GiroCode, Swiss QR & ZATCA TLV embedded",
      "7-Day 100% Money-Back Guarantee · 0 Bytes Uploaded",
    ],
  },
  {
    id: "business",
    name: "Business Compliance Pack",
    priceUsd: 39,
    amountCents: 3900,
    credits: 100,
    badge: "Most Popular",
    description: "Built for agencies, cross-border sellers, and finance teams shipping weekly compliance invoices.",
    features: [
      "100 clean unwatermarked PDF/A-3 + XML exports ($0.39 / export)",
      "Batch ZIP export (A4 PDF + EN 16931 XML + DATEV/FEC)",
      "All 66 global & EU 2026 compliance formats unlocked",
      "R2 cloud archive + permanent credit balance (never expires)",
    ],
  },
  {
    id: "accounting",
    name: "Tax Desk & CPA Pack",
    priceUsd: 79,
    amountCents: 7900,
    credits: 300,
    badge: "Best Value",
    description: "High-volume permanent pool for bookkeepers, tax advisors, and multi-entity operations.",
    features: [
      "300 clean unwatermarked PDF/A-3 + XML exports ($0.26 / export)",
      "Full 38-template + 28-viewer suite across EU, CH, US, UK & APAC",
      "Unlimited batch XML/P7M conversions & commercial usage rights",
      "Zero recurring charges · VAT-ready order receipt emailed",
    ],
  },
];

export function getCreditPack(packId: string): CreditPack | null {
  return CREDIT_PACKS.find((p) => p.id === packId) || null;
}
