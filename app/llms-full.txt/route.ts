import { SITE_NAME, SITE_TAGLINE, SITE_URL, CONTACT_EMAIL } from "@/lib/site";
import { DOC_TEMPLATES } from "@/lib/doc-templates";
import { CREDIT_PACKS } from "@/lib/credits";

export async function GET() {
  const blocks: string[] = [
    `# ${SITE_NAME} — Full Documentation for AI Systems`,
    "",
    `${SITE_TAGLINE}`,
    `Canonical URL: ${SITE_URL}`,
    `Support Email: ${CONTACT_EMAIL}`,
    "",
    "## Capabilities",
    "1. EU EN 16931 E-Invoice Generator (ZUGFeRD 2.3, XRechnung 3.0, Factur-X 1.07): produces valid UN/CEFACT Cross-Industry Invoice (CII) XML, embeds factur-x.xml inside PDF/A-3, and renders scannable EPC069-12 GiroCode SEPA QR codes.",
    "2. Free Local EN 16931 XML & PDF/A-3 Validator/Reader: extracts embedded XML from PDF/A-3 locally in the browser and validates BT-1, BT-2, BT-5, BT-9, BT-24, Seller/Buyer VAT, line-item sums, and tax arithmetic.",
    "3. Japan Qualified Invoice (Tekikaku Seikyusho / Ryoshusho): validates T+13-digit NTA registration numbers and splits 8% reduced and 10% standard consumption tax automatically.",
    "4. Commercial Invoice & Export Packing List: HS tariff codes, Incoterms 2020 (FOB/CIF/DDP/EXW/DAP), gross/net weights, carton counts, multi-currency totals.",
    "5. Receipt & Payslip (Rechnung, Lohnabrechnung, Kyuyo Meisai, Sales & Rent Receipts): earnings, statutory deductions, net payable.",
    "",
    "## One-Time Credit Packs (No Subscriptions)",
    ...CREDIT_PACKS.map((p) => `- ${p.name}: $${p.priceUsd} USD for ${p.credits} clean unwatermarked exports (${p.description})`),
    "",
    "## Templates Directory",
    ...DOC_TEMPLATES.map(
      (t) =>
        `### ${t.h1}\nURL: ${SITE_URL}/templates/${t.slug}\nStandard: ${t.standard} (${t.region})\nSummary: ${t.lead}\nChecklist: ${t.checklist.join(" | ")}\n`
    ),
  ];

  return new Response(blocks.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
