import type { DocTemplateDefinition } from "@/lib/doc-templates";

export interface DocRichContent {
  layoutVariant: 0 | 1 | 2 | 3 | 4;
  coreKeyword: string;
  trustBadges: [string, string, string, string];
  whyHeading: string;
  whyLead: string;
  whyParagraphs: [string, string];
  specTitle: string;
  specMetrics: Array<{ label: string; value: string }>;
  visualsHeading: string;
  visualsIntro: string;
  visuals: Array<{ src: string; title: string; caption: string; alt: string }>;
  stepsHeading: string;
  steps: Array<{ num: string; title: string; detail: string }>;
  capabilitiesHeading: string;
  capabilities: [string, string, string, string, string, string];
  scopeHeading: string;
  inScopeTitle: string;
  inScope: [string, string, string, string];
  outScopeTitle: string;
  outScope: [string, string, string, string];
  personasHeading: string;
  personas: Array<{ role: string; badge: string; scenario: string; outcome: string; takeaway: string }>;
  reviewsHeading: string;
  workflowSpecs: Array<{ role: string; context: string; summary: string }>;
  pricingHeading: string;
  pricingSub: string;
  faqHeading: string;
  faqs: Array<{ question: string; answer: string }>;
  noticeHeading: string;
  noticeBody: string;
}

const CATEGORY_DATA: Record<
  DocTemplateDefinition["category"],
  {
    scenePhrase: string;
    subPhrase: string;
    longtailPhrase: string;
    personas: Array<{ role: string; badge: string; scenario: string; outcome: string; takeaway: string }>;
    workflowSpecs: Array<{ role: string; context: string; summary: string }>;
    boundaries: [string, string, string, string];
  }
> = {
  "EU E-Invoice": {
    scenePhrase: "European B2B E-Invoicing Mandates (2025–2027)",
    subPhrase: "EN 16931 PDF/A-3 & CII XML",
    longtailPhrase: "ZUGFeRD 2.3, Factur-X & XRechnung Compliance",
    personas: [
      {
        role: "Freelance Software Architect in Germany",
        badge: "ZUGFeRD 2.3 / B2B",
        scenario: "Enterprise clients require EN 16931 e-invoices instead of plain Word PDFs, and reject bills missing BT-31 or Leitweg-ID.",
        outcome: "Edits fields directly or pastes an SOW into AI Smart Mode, runs the Pre-Flight Tax Audit, and downloads a hybrid PDF/A-3 with embedded factur-x.xml plus GiroCode QR.",
        takeaway: "Gets paid faster via SEPA QR without purchasing heavyweight ERP software.",
      },
      {
        role: "French SME Finance Manager",
        badge: "Factur-X / PDP Ready",
        scenario: "Prepares structured Factur-X invoices for corporate procurement portals ahead of mandatory B2B e-invoicing rollouts.",
        outcome: "Generates clean UN/CEFACT CII XML embedded inside an archival PDF/A-3 and validates mandatory BT fields locally before sending.",
        takeaway: "Keeps human-readable presentation and machine-readable XML synchronized in one file.",
      },
      {
        role: "Public-Sector Contractor (Bund / Länder)",
        badge: "XRechnung 3.0 XML",
        scenario: "Submits milestone bills to municipal portals requiring KoSIT XRechnung 3.0 XML carrying a valid Buyer Reference (Leitweg-ID).",
        outcome: "Exports standalone XRechnung XML directly from Classic Editor and verifies totals in the built-in browser validator.",
        takeaway: "Eliminates portal rejection loops caused by mismatched VAT rounding.",
      },
    ],
    workflowSpecs: [
      {
        role: "European B2B Consultants & Agencies",
        context: "ZUGFeRD 2.3 + EPC GiroCode SEPA QR",
        summary: "Embeds valid UN/CEFACT CII factur-x.xml inside PDF/A-3 with scannable SEPA payment QR blocks.",
      },
      {
        role: "Cross-Border EU Procurement Suppliers",
        context: "EN 16931 Hybrid PDF & BT Field Checks",
        summary: "Validates BT-1, BT-2, BT-9, and VAT IDs locally in your browser before exporting unwatermarked files.",
      },
      {
        role: "Small-Business & Public-Sector Contractors",
        context: "XRechnung 3.0 & §19 UStG Audit",
        summary: "Flags conflicting tax rates and missing Leitweg-ID buyer references before submission.",
      },
    ],
    boundaries: [
      "Generates compliant EN 16931 CII XML and hybrid PDF/A-3 files; does not directly transmit invoices over Peppol Access Points or government PDP relays.",
      "Users remain responsible for verifying their own VAT registration status, reverse-charge eligibility, and country-specific tax-exemption clauses with a licensed tax advisor.",
      "Does not substitute for statutory 10-year GoBD-certified immutable accounting archives; export and store your final PDF/A-3 + XML inside your company archive.",
      "Complex multi-currency credit-note chains with partial progress deductions across dozens of sub-contracts belong in a full ERP system.",
    ],
  },
  "Japan Invoice": {
    scenePhrase: "Japan Qualified Invoice System (インボイス制度)",
    subPhrase: "NTA T+13 Qualified Billing & 8%/10% Tax Split",
    longtailPhrase: "適格請求書 & 領収書 Compliance",
    personas: [
      {
        role: "Japan Design & Advisory Studio",
        badge: "適格請求書 (T-Number)",
        scenario: "Corporate Japanese clients require verified T+13 registration numbers and separate 10% standard consumption tax summaries to claim input tax credits.",
        outcome: "Enters the T-number once, validates format compliance locally, and exports crisp bilingual Japanese/English qualified invoice PDFs.",
        takeaway: "Prevents accounting departments from holding back month-end wire transfers.",
      },
      {
        role: "Specialty Food Wholesaler in Japan",
        badge: "Mixed 8% / 10% Tax Buckets",
        scenario: "Sells packaged food items taxed at the 8% reduced rate alongside 10% delivery and packaging services on the same monthly statement.",
        outcome: "Assigns 8% and 10% tax rates per line item so DocCraftly prints separated tax bases and consumption tax totals automatically.",
        takeaway: "Meets NTA qualified-invoice breakdown rules without manual spreadsheet formulas.",
      },
      {
        role: "Independent Educator & Consultant",
        badge: "領収書 (Qualified Receipt)",
        scenario: "Issues stamped receipts immediately after workshops or client sessions directly from a tablet or phone.",
        outcome: "Generates clean 領収書 PDFs with registration number, purpose memo, and exact tax breakdown on mobile.",
        takeaway: "Replaces hand-written carbon receipt books with clean digital PDFs.",
      },
    ],
    workflowSpecs: [
      {
        role: "Japan B2B Freelancers & Studios",
        context: "Qualified Invoice (適格請求書 · T+13)",
        summary: "Validates T+13 digit registration syntax and splits 8% reduced vs. 10% standard consumption tax totals automatically.",
      },
      {
        role: "Wholesale & E-Commerce Distributors",
        context: "Mixed-Rate 8%/10% Consumption Tax",
        summary: "Formats itemized tax bases and bilingual descriptions cleanly onto A4 PDFs ready for corporate AP teams.",
      },
      {
        role: "Independent Trainers & Service Providers",
        context: "Monthly 領収書 & Qualified Receipts",
        summary: "Produces clean digital receipts on desktop or mobile with permanent one-time credits from $19.",
      },
    ],
    boundaries: [
      "Validates the structural T + 13-digit pattern; does not query the live National Tax Agency (国税庁) registry API to verify business cancellation status.",
      "Does not file consumption tax returns (消費税申告) directly to e-Tax.",
      "For physical paper receipts exceeding ¥50,000, revenue stamp (収入印紙) obligations depend on paper vs. electronic delivery rules — verify with your zeirishi.",
      "Electronic Book Preservation Act (電子帳簿保存法) timestamping must be maintained inside your long-term cloud storage workflow.",
    ],
  },
  "Export & Trade": {
    scenePhrase: "Cross-Border Freight, Customs & International Trade",
    subPhrase: "Customs Commercial Invoices & Packing Lists",
    longtailPhrase: "HS Code & Incoterms Export Documentation",
    personas: [
      {
        role: "DTC Hardware Brand Logistics Manager",
        badge: "Customs Commercial Invoice",
        scenario: "Ships international air-freight parcels via DHL and FedEx that get stuck in customs whenever Incoterms, country of origin, or unit values are incomplete.",
        outcome: "Builds structured Commercial Invoices carrying Incoterms (FOB/CIF/DDP), port of loading/discharge, and line-level quantities in USD or EUR.",
        takeaway: "Cuts customs broker clarification emails and parcel clearance delays.",
      },
      {
        role: "Small-Batch Apparel Exporter",
        badge: "Export Packing List",
        scenario: "Prepares synchronized Packing Lists and Proforma Invoices for overseas boutique buyers prior to wire deposit.",
        outcome: "Generates clean matched invoice and packing PDFs and archives both inside the Cloud Library for repeat seasonal shipments.",
        takeaway: "Keeps buyer quotes, proformas, and final customs paperwork aligned.",
      },
      {
        role: "B2B Industrial Parts Supplier",
        badge: "Purchase Orders & Delivery Notes",
        scenario: "Issues formal Purchase Orders and delivery slips across European and North American sub-contractors.",
        outcome: "Uses the Direct Editor or AI quote extractor to export print-ready customs and warehouse PDF packs in one session.",
        takeaway: "Standardizes trade paperwork across every warehouse clerk.",
      },
    ],
    workflowSpecs: [
      {
        role: "International E-Commerce & Freight Shippers",
        context: "Commercial Invoice + HS Codes + Incoterms",
        summary: "Structures FOB/CIF/DDP Incoterms, origin codes, and unit valuations clearly for DHL, FedEx, and customs brokers.",
      },
      {
        role: "Export Coordinators & Manufacturers",
        context: "Proforma Invoices & Packing Lists",
        summary: "Keeps carton counts, weights, and commercial invoice totals synchronized across multi-currency exports.",
      },
      {
        role: "B2B Procurement & Warehouse Teams",
        context: "Purchase Orders & Delivery Slips",
        summary: "Generates unwatermarked archival PDFs locally with zero recurring software lock-in.",
      },
    ],
    boundaries: [
      "Produces customs-ready Commercial Invoices, Proforma Invoices, and Packing Lists; does not file AES/EEI electronic export declarations or issue Certificates of Origin.",
      "Shippers must confirm accurate 6- to 10-digit HS / TARIC tariff codes for destination-country customs compliance.",
      "Does not generate live carrier shipping labels or airway bills (AWB) directly from DHL/FedEx/UPS APIs.",
      "Sanctions screening and export-control license checks remain the exporter's legal responsibility.",
    ],
  },
  "Receipts & Payroll": {
    scenePhrase: "Micro-Business Payroll, Rent & Point-of-Sale Receipts",
    subPhrase: "Itemized Payslips & Payment Receipts",
    longtailPhrase: "Monthly Payroll & Expense Documentation",
    personas: [
      {
        role: "Small Agency Owner (5 Employees)",
        badge: "Monthly Payslips",
        scenario: "Needs clean, itemized monthly earnings and deduction breakdowns for international contractors and part-time staff.",
        outcome: "Inputs gross pay, tax withholding, and social deductions to generate clean net-pay PDFs ready for employee records.",
        takeaway: "Gives staff transparent, bank-friendly income documentation every month.",
      },
      {
        role: "Independent Property Landlord",
        badge: "Rent & Deposit Receipts",
        scenario: "Tenants frequently ask for signed monthly rent receipts for housing allowances or tax filings.",
        outcome: "Maintains a saved template in Cloud Library and updates the billing period each month in thirty seconds.",
        takeaway: "Replaces messy text-message confirmations with clean archival PDFs.",
      },
      {
        role: "Local Service Technician / Studio",
        badge: "On-Site Sales Receipts",
        scenario: "Issues clean itemized payment receipts immediately on a smartphone after completing client visits.",
        outcome: "Uses the mobile-first editor on 390px screens to enter line items and share a crisp PDF receipt on the spot.",
        takeaway: "Projects enterprise professionalism even for a solo tradesperson.",
      },
    ],
    workflowSpecs: [
      {
        role: "Micro-Business & Studio Operators",
        context: "Itemized Gross-to-Net Payslips",
        summary: "Calculates gross earnings, deductions, and net payable cleanly without bloated HR software subscriptions.",
      },
      {
        role: "Independent Landlords & Property Managers",
        context: "Monthly Rent & Security Deposit Receipts",
        summary: "Produces crisp signed-ready PDFs with saved tenant presets and automatic draft persistence.",
      },
      {
        role: "Contractors & On-Site Service Teams",
        context: "Client Reimbursement & Payment Receipts",
        summary: "Edits line items cleanly on desktop or mobile and exports clean archival PDFs in seconds.",
      },
    ],
    boundaries: [
      "Formats transparent payslips and payment receipts from the figures you enter; does not compute statutory social-security brackets or submit payroll tax filings to authorities.",
      "Employers must verify local statutory payroll deductions via a certified payroll accountant.",
      "Does not process live credit-card or bank settlements on behalf of your customers.",
      "Always archive signed copies in accordance with local labor and tax retention laws.",
    ],
  },
  "Global VAT": {
    scenePhrase: "Regional Tax, GST, VAT, 1099 & Cross-Border B2B Invoicing",
    subPhrase: "Regional Tax & Cross-Border B2B Invoicing",
    longtailPhrase: "Multi-Currency Statutory Invoicing",
    personas: [
      {
        role: "Regional B2B Consultant & Agency",
        badge: "Statutory Tax & Multi-Currency",
        scenario: "Bills domestic clients under local VAT/GST rules and international clients under 0% export or reverse-charge rules.",
        outcome: "Configures exact regional tax rates, tax registration numbers, and currency symbols in one clean workbench with automatic net/tax/gross math.",
        takeaway: "Keeps quarterly tax filings and client accounts payable audit-ready.",
      },
      {
        role: "Cross-Border SaaS & Services Provider",
        badge: "B2B Tax ID & Compliance Ready",
        scenario: "Enterprise procurement teams request formal invoices showing verified Seller and Buyer tax IDs, exact references, and structured payment terms.",
        outcome: "Generates crisp PDFs (plus regional QR or XML where applicable) locally in the browser with zero ERP overhead.",
        takeaway: "Eliminates manual invoice corrections and payment holds from corporate AP desks.",
      },
      {
        role: "Independent Contractor & Retainer Firm",
        badge: "Milestone & Contractor Statements",
        scenario: "Issues staged milestone invoices, monthly retainers, or annual contractor statements with clear line-item totals.",
        outcome: "Edits pre-loaded regional templates in seconds with auto-saved browser drafts and permanent one-time credits from $19.",
        takeaway: "Keeps client billing fast and consistent without recurring SaaS subscriptions.",
      },
    ],
    workflowSpecs: [
      {
        role: "Domestic & Cross-Border B2B Firms",
        context: "Multi-Currency Tax & ID Formatting",
        summary: "Computes exact local VAT/GST/sales tax lines and formats statutory tax registration blocks cleanly.",
      },
      {
        role: "Independent Contractors & Agencies",
        context: "Direct Form + Auto-Saved Local Drafts",
        summary: "Eliminates repetitive spreadsheet formatting and catches missing dates, tax IDs, or rounding errors before export.",
      },
      {
        role: "Finance & Bookkeeping Teams",
        context: "Clean Archival PDF + Optional XML/QR",
        summary: "Exports press-ready A4/Letter PDFs locally with zero third-party cloud retention of client financials.",
      },
    ],
    boundaries: [
      "Produces structured statutory invoices and contractor statements; does not directly transmit live e-invoicing payloads to national tax portals (e.g., IRS FIRE, ZATCA Fatoora, IRAS Peppol, FTA UAE, HMRC MTD, or AEAT).",
      "Always verify whether a cross-border supply qualifies for 0% export/reverse charge or requires local VAT/GST registration.",
      "Does not perform live government tax-ID registry lookups; confirm buyer tax IDs before issuing formal bills.",
      "Store exported PDFs and structured files in your statutory accounting archive for audit retention.",
    ],
  },
};

export function getDocRichContent(tpl: DocTemplateDefinition, index: number): DocRichContent {
  const coreKeyword = tpl.h1.split("—")[0].split("(")[0].trim();
  const cat = CATEGORY_DATA[tpl.category];
  const layoutVariant = (index % 5) as 0 | 1 | 2 | 3 | 4;
  const currency = tpl.preset.currency || "EUR";

  const isEuMode = tpl.mode === "eu-einvoice" && tpl.category === "EU E-Invoice";
  const isJapan = tpl.category === "Japan Invoice" || tpl.mode === "japan-invoice";
  const isSwiss = tpl.slug === "swiss-qr-bill-rechnung-iso-20022";
  const isZatca = tpl.slug === "saudi-zatca-fatoora-einvoice-template";
  const isUs1099 = tpl.slug === "us-contractor-1099-nec-invoice-w9";

  const machineOutputLabel = isSwiss
    ? "A4 Swiss QR-Bill PDF + Vector QR SVG"
    : isZatca
      ? "A4 ZATCA TLV QR PDF + Vector QR SVG"
      : isEuMode
        ? "PDF/A-3 + EN 16931 CII XML"
        : isUs1099
          ? "IRS-Style 1099-NEC Summary PDF"
          : "Archival A4/Letter PDF + Batch ZIP";

  const validationLabel = isSwiss
    ? "SIX ISO 20022 SPC v0200 + CH/LI IBAN"
    : isZatca
      ? "ZATCA Base64 TLV QR + 15-Digit VAT"
      : isUs1099
        ? "9-Digit EIN/TIN Format + Box 1 Math"
        : isJapan
          ? "NTA T+13 Pattern + 8%/10% Tax Split"
          : isEuMode
            ? "EPC GiroCode QR + EN 16931 BT Audit"
            : `${tpl.standard} Math & Field Audit`;

  const secondBadge = isSwiss
    ? "Live SIX ISO 20022 Swiss Cross QR"
    : isZatca
      ? "Live ZATCA Phase-1 Base64 TLV QR"
      : isUs1099
        ? "Box 1 NEC Math & 9-Digit TIN Check"
        : isEuMode
          ? "Real pdf-lib PDF/A-3 + CII XML"
          : "Instant 300 DPI Archival PDF Export";

  const extraFaqs = [
    {
      question: `How does the Direct Editor work alongside AI Smart Mode for ${coreKeyword}?`,
      answer: `Open the Direct Editor immediately to edit pre-loaded ${tpl.standard} fields, tax rates, and line items with live preview, or switch to AI Smart Mode to paste a client email or quote and extract structured fields automatically. Every edit auto-saves locally in your browser.`,
    },
    {
      question: `Do I need a monthly subscription to export clean ${coreKeyword} files?`,
      answer: `No. DocCraftly uses permanent one-time credit packs starting at $19 for 25 clean unwatermarked exports (credits never expire). Live calculation, field checks, and watermarked draft PDFs are free with zero signup.`,
    },
  ];

  const allFaqs = [...tpl.faqs, ...extraFaqs].slice(0, 6);

  const regionalWorkflowSpecs = isEuMode || isJapan || tpl.category === "Export & Trade" || tpl.category === "Receipts & Payroll"
    ? cat.workflowSpecs
    : [
        {
          role: `${tpl.region} Businesses & Consultants`,
          context: `${tpl.standard} (${currency})`,
          summary: `Pre-loads ${tpl.region} tax fields, statutory identifiers, and ${currency} line-item math directly in the browser.`,
        },
        cat.workflowSpecs[1],
        cat.workflowSpecs[2],
      ];

  const regionalStep2Detail = isSwiss
    ? "Verify your 21-character CH/LI IBAN, CHE-UID MWST number, and 8.1% VAT math while watching the official SIX ISO 20022 Swiss Cross QR sync live."
    : isZatca
      ? "Verify your 15-digit Saudi VAT number, 15% tax totals, and real-time ZATCA Base64 TLV QR payload before exporting."
      : isUs1099
        ? "Confirm Payer EIN, Recipient TIN/SSN formatting, and Box 1 nonemployee compensation totals before generating your clean statement PDF."
        : isJapan
          ? "Verify your NTA T+13 registration number and separated 8% / 10% consumption tax buckets before exporting."
          : isEuMode
            ? "Verify mandatory EN 16931 identifiers (BT-1, BT-2, VAT ID, SEPA IBAN, or Leitweg-ID) and catch §19 UStG or due-date issues with 1-click fixes."
            : `Verify mandatory ${tpl.standard} tax IDs, issue/due dates, currency (${currency}), and net-to-gross line totals before exporting.`;

  const regionalStep3Detail = isSwiss
    ? "Download a free watermarked draft PDF to test-scan the Swiss QR-Bill, or unlock clean A4 QR-Bill PDFs and pure vector QR SVG with 1 credit."
    : isZatca
      ? "Download a free watermarked draft PDF to scan the ZATCA TLV QR code, or unlock clean A4 PDFs and vector QR SVG with 1 credit."
      : isEuMode
        ? "Download a free watermarked draft PDF, or unlock clean PDF/A-3 with embedded EN 16931 factur-x.xml, standalone XML, or ZIP packages with 1 credit."
        : `Download a free watermarked draft PDF to inspect layout, or unlock clean unwatermarked ${tpl.region} PDFs and batch ZIP exports with permanent credits from $19.`;

  const regionalCapabilities: [string, string, string, string, string, string] = [
    `Generate authentic ${tpl.standard} documents with automatic net, multi-rate tax, and gross total calculation in ${currency}.`,
    isEuMode
      ? "Embed real UN/CEFACT Cross-Industry Invoice (factur-x.xml) attachments inside pdf-lib PDF/A-3 containers."
      : isSwiss
        ? "Synthesize live scannable SIX ISO 20022 SPC v0200 Swiss QR-Bill codes with the official Swiss Cross emblem."
        : isZatca
          ? "Encode live ZATCA Phase-1 5-Tag Base64 TLV QR codes synced with your VAT total and timestamp."
          : `Format clean ${tpl.region} statutory tax blocks, registration numbers, and payment references with zero spreadsheet errors.`,
    isEuMode
      ? "Render scannable EPC069-12 GiroCode QR blocks so European buyers settle SEPA wire transfers with zero typing errors."
      : `Preview live ${currency} calculations and print-ready A4/Letter formatting in real time as you type.`,
    "Extract structured invoice fields from raw client emails or quotes via AI Smart Mode in seconds.",
    `Run local pre-flight compliance checks tailored to ${tpl.standard} before sending to clients or accountants.`,
    "Export clean unwatermarked PDFs, structured companions, or save reusable templates to your private Cloud Library.",
  ];

  return {
    layoutVariant,
    coreKeyword,
    trustBadges: [
      `${tpl.standard} Ready`,
      secondBadge,
      "Direct Editor + AI Quote Extractor",
      "One-Time Credit Packs From $19",
    ],
    whyHeading: `Why Businesses Use Our ${coreKeyword} Instead of Plain Word Templates`,
    whyLead: `Plain Word and Excel templates break tax rounding, omit mandatory ${tpl.standard} identifiers, and trigger accounts-payable rejections across ${tpl.region}. DocCraftly builds spec-checked ${currency} documents directly in your browser.`,
    whyParagraphs: [
      `For ${tpl.region} billing teams, finance desks increasingly reject unstructured attachments that require manual re-keying. Our pre-configured ${coreKeyword} workbench pairs crisp ledger typography with ${tpl.standard} structure — calculating net, tax buckets, and gross totals automatically.`,
      `Start directly in the Classic Editor for immediate field-level control, or switch to AI Smart Mode to paste a client quote and auto-fill line items. Every output (${machineOutputLabel}) runs locally in your browser with automatic draft persistence.`,
    ],
    specTitle: `${coreKeyword} Technical Specification`,
    specMetrics: [
      { label: "Compliance Standard", value: tpl.standard },
      { label: "Target Region & Currency", value: `${tpl.region} · ${currency}` },
      { label: "Machine Output", value: machineOutputLabel },
      { label: "Payment & Validation", value: validationLabel },
    ],
    visualsHeading: `${coreKeyword} Visual Examples & Compliance Structure`,
    visualsIntro: `Inspect how DocCraftly renders the visual layout, statutory tax breakdown, and 3-step export workflow for ${coreKeyword}.`,
    visuals: [
      {
        src: `/img-dc/${tpl.slug}/document.webp`,
        title: `${coreKeyword} Rendered Specimen`,
        caption: `Clean ledger typography calibrated for ${tpl.region} (${currency}) with balanced line items and tax summaries.`,
        alt: `${coreKeyword} compliance invoice document specimen`,
      },
      {
        src: `/img-dc/${tpl.slug}/xml-audit.webp`,
        title: `${tpl.standard} Field & Audit Proof`,
        caption: `Structured ${tpl.region} metadata validation, tax math reconciliation, and pre-flight compliance checks.`,
        alt: `${coreKeyword} compliance structure and pre-flight validation view`,
      },
      {
        src: `/img-dc/${tpl.slug}/girocode.webp`,
        title: `3-Step Live Edit & Clean Export Flow`,
        caption: `From pre-loaded ${tpl.region} template to verified ${machineOutputLabel} in under 60 seconds.`,
        alt: `${coreKeyword} three-step document generation workflow`,
      },
    ],
    stepsHeading: `How to Generate a Compliant ${coreKeyword} in 3 Steps`,
    steps: [
      {
        num: "01",
        title: `Edit Pre-Loaded ${tpl.standard} Fields or Paste a Quote`,
        detail: `Customize seller/buyer details, tax IDs, and ${currency} line items directly in the live workbench above—or paste an email quote in AI Smart Mode to populate fields automatically.`,
      },
      {
        num: "02",
        title: `Verify ${tpl.region} Tax Math & Mandatory Identifiers`,
        detail: regionalStep2Detail,
      },
      {
        num: "03",
        title: `Export Clean ${machineOutputLabel}`,
        detail: regionalStep3Detail,
      },
    ],
    capabilitiesHeading: `What You Can Build & Verify with ${coreKeyword}`,
    capabilities: regionalCapabilities,
    scopeHeading: `In Scope vs. Honest Boundaries for ${coreKeyword}`,
    inScopeTitle: `Included in This ${coreKeyword} Workbench`,
    inScope: [
      `Pre-loaded ${tpl.standard} fields tailored for ${tpl.region} (${currency}) commercial transactions.`,
      `Direct Classic Editor + AI Smart Mode quote extractor with automatic local browser draft saving.`,
      `Real-time tax calculation, field validation, and free watermarked draft PDF proofing.`,
      `Transparent permanent one-time credit packs starting at $19 with zero forced subscriptions.`,
    ],
    outScopeTitle: `Honest Scope & When You Need Something Else`,
    outScope: cat.boundaries,
    personasHeading: `Who Uses ${coreKeyword} Every Week`,
    personas: cat.personas,
    reviewsHeading: `Verified Output & Compliance Fit for ${coreKeyword}`,
    workflowSpecs: regionalWorkflowSpecs,
    pricingHeading: `One-Time Credit Packs for ${coreKeyword} — No Subscription Lock-In`,
    pricingSub: `Build, validate, and test your ${coreKeyword} free with zero signup. Purchase a permanent one-time credit pack from $19 only when you need clean unwatermarked exports — credits never expire.`,
    faqHeading: `${coreKeyword} — Frequently Asked Questions`,
    faqs: allFaqs,
    noticeHeading: `Compliance & Independent Software Notice`,
    noticeBody: `DocCraftly is an independent document generation and validation workbench. Local validation and PDF synthesis run directly in your browser. Verify ${tpl.region}-specific tax exemptions, electronic filing mandates, and statutory archive rules with a qualified tax advisor.`,
  };
}
