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
  reviews: Array<{ author: string; role: string; context: string; quote: string }>;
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
    reviews: Array<{ author: string; role: string; context: string; quote: string }>;
    boundaries: [string, string, string, string];
  }
> = {
  "EU E-Invoice": {
    scenePhrase: "German & French B2B E-Invoicing Mandate (2025–2027)",
    subPhrase: "EN 16931 PDF/A-3 & CII XML",
    longtailPhrase: "ZUGFeRD 2.3 & XRechnung Compliance",
    personas: [
      {
        role: "Freelance Software Architect in Berlin",
        badge: "ZUGFeRD 2.3 / B2B",
        scenario: "Enterprise German clients now require EN 16931 e-invoices instead of plain Word PDFs, and reject bills missing BT-31 or Leitweg-ID.",
        outcome: "Pastes the email SOW into AI Smart Mode, runs the Pre-Flight Tax Audit to confirm zero conflicts, and downloads a hybrid PDF/A-3 with embedded factur-x.xml plus GiroCode QR.",
        takeaway: "Gets paid faster via SEPA QR without purchasing heavyweight German ERP software.",
      },
      {
        role: "French SME Finance Manager in Lyon",
        badge: "Factur-X / PDP Ready",
        scenario: "Prepares structured Factur-X invoices for corporate procurement portals ahead of France's mandatory B2B e-invoicing rollout.",
        outcome: "Generates clean UN/CEFACT CII XML embedded inside an archival PDF/A-3 and validates every mandatory BT field locally before sending.",
        takeaway: "Keeps human-readable presentation and machine-readable XML synchronized in one file.",
      },
      {
        role: "Public-Sector Contractor (Bund / Länder)",
        badge: "XRechnung 3.0 XML",
        scenario: "Submits milestone bills to municipal portals requiring KoSIT XRechnung 3.0 XML carrying a valid Buyer Reference (Leitweg-ID).",
        outcome: "Exports standalone XRechnung XML directly from Classic Manual Mode and verifies totals in the built-in browser validator.",
        takeaway: "Eliminates portal rejection loops caused by mismatched VAT rounding.",
      },
    ],
    reviews: [
      {
        author: "Stefan M.",
        role: "Independent DevOps Consultant, Hamburg",
        context: "ZUGFeRD 2.3 + GiroCode SEPA QR",
        quote: "My Steuerberater tested the embedded factur-x.xml straight in DATEV Unternehmen Online — zero schema errors on the first try.",
      },
      {
        author: "Amélie L.",
        role: "Operations Lead, Paris Agency",
        context: "Factur-X EN 16931 Hybrid PDF",
        quote: "Pasting our client quote into AI Smart Mode saved fifteen minutes of line-item entry, and the pre-flight audit caught a missing due date immediately.",
      },
      {
        author: "Tobias K.",
        role: "Electrical Contractor, Stuttgart",
        context: "§19 UStG & XRechnung Validation",
        quote: "The compliance audit flagged a VAT rate left over from an earlier draft and fixed it in one click before we sent the invoice.",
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
        role: "Tokyo Design Studio Founder",
        badge: "適格請求書 (T-Number)",
        scenario: "Corporate Japanese clients require verified T+13 registration numbers and separate 10% standard consumption tax summaries to claim input tax credits.",
        outcome: "Enters the T-number once, validates format compliance via AI Audit, and exports crisp bilingual Japanese/English qualified invoice PDFs.",
        takeaway: "Prevents accounting departments from holding back month-end wire transfers.",
      },
      {
        role: "Specialty Food Wholesaler in Osaka",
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
    reviews: [
      {
        author: "Yuki S.",
        role: "Creative Director, Tokyo",
        context: "Qualified Invoice (適格請求書)",
        quote: "The 8% and 10% tax bucket math plus T-number check saved us from fixing spreadsheet templates every month.",
      },
      {
        author: "Ryohei N.",
        role: "Specialty Coffee Distributor",
        context: "Mixed-rate B2B billing",
        quote: "Being able to paste an email order into AI Smart Mode and get a clean Japanese qualified invoice ready in seconds is huge for a small team.",
      },
      {
        author: "Mina K.",
        role: "Freelance UX Researcher",
        context: "Monthly 領収書 & Pay Slips",
        quote: "Clean typography, mobile friendly, and one-time credit packs mean I don't pay another monthly accounting subscription.",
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
        outcome: "Generates clean matched invoice and packing PDFs and archives both inside the R2 Cloud Library for repeat seasonal shipments.",
        takeaway: "Keeps buyer quotes, proformas, and final customs paperwork aligned.",
      },
      {
        role: "B2B Industrial Parts Supplier",
        badge: "Purchase Orders & Delivery Notes",
        scenario: "Issues formal Purchase Orders and Lieferschein delivery slips across European and North American sub-contractors.",
        outcome: "Uses AI Smart Mode to pull line items from supplier emails and exports print-ready PDF packs in one session.",
        takeaway: "Standardizes trade paperwork across every warehouse clerk.",
      },
    ],
    reviews: [
      {
        author: "Henrik B.",
        role: "Supply Chain Lead, Gothenburg",
        context: "Commercial Invoice + Packing List",
        quote: "Our customs broker specifically complimented how clean the Incoterms, origin codes, and totals layout were compared to our old Excel sheet.",
      },
      {
        author: "Grace W.",
        role: "Export Coordinator, Shenzhen",
        context: "Proforma & FOB Shipping Docs",
        quote: "Pasting a WhatsApp order breakdown into AI Smart Mode and exporting a crisp USD Commercial Invoice took under a minute.",
      },
      {
        author: "Carlos M.",
        role: "Procurement Manager, Madrid",
        context: "Purchase Orders & Delivery Notes",
        quote: "Zero subscription traps — we bought a Business Pack once and still have credits left six months later.",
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
    reviews: [
      {
        author: "Jonas F.",
        role: "Studio Owner, Munich",
        context: "Itemized Lohnabrechnung & Receipts",
        quote: "Clear gross-to-net layout without bloated HR software pricing. Works right from my phone when needed.",
      },
      {
        author: "Claire T.",
        role: "Property Manager",
        context: "Monthly Rent Receipts",
        quote: "Clean typography, zero watermarks with our starter credit pack, and cloud archive saves me retyping tenant addresses.",
      },
      {
        author: "Kenji H.",
        role: "IT Contractor",
        context: "Client Reimbursement Receipts",
        quote: "The AI Smart Mode lets me paste a quick note of expenses and turns it into a formatted receipt immediately.",
      },
    ],
    boundaries: [
      "Formats transparent payslips and payment receipts from the figures you enter; does not compute statutory social-security brackets or submit payroll tax filings to authorities.",
      "Employers must verify local statutory payroll deductions (Lohnsteuer, NIC, FICA, Shakai Hoken) via a certified payroll accountant.",
      "Does not process live credit-card or bank settlements on behalf of your customers.",
      "Always archive signed copies in accordance with local labor and tax retention laws.",
    ],
  },
  "Global VAT": {
    scenePhrase: "UK VAT, Spain VeriFactu, Reverse-Charge & Consulting Billing",
    subPhrase: "Cross-Border VAT & Reverse-Charge Invoicing",
    longtailPhrase: "Multi-Currency B2B Service Invoicing",
    personas: [
      {
        role: "UK Limited Company Consultant",
        badge: "UK VAT Invoice",
        scenario: "Bills domestic UK clients at 20% standard VAT and EU/US SaaS clients under 0% reverse-charge rules.",
        outcome: "Switches tax rates and currency symbols in one click while keeping VAT registration IDs and payment terms crystal clear.",
        takeaway: "Keeps quarterly Making Tax Digital (MTD) bookkeeping clean.",
      },
      {
        role: "B2B SaaS Founder Selling Across EU",
        badge: "VAT Reverse Charge",
        scenario: "Enterprise European subscribers ask for formal PDF invoices showing both Seller and Buyer VAT IDs plus reverse-charge wording.",
        outcome: "Generates clean multi-currency B2B invoices with automatic net/tax/gross math reconciliation.",
        takeaway: "Eliminates manual Stripe invoice edits for procurement teams.",
      },
      {
        role: "Independent Construction / Retainer Agency",
        badge: "Progress & Retainer Billing",
        scenario: "Issues staged milestone invoices and monthly retainers with clear payment notes and itemized deliverables.",
        outcome: "Drafts bills in seconds by pasting project milestones into AI Smart Mode and exporting archival PDFs.",
        takeaway: "Keeps project billing consistent from kickoff to final sign-off.",
      },
    ],
    reviews: [
      {
        author: "Oliver P.",
        role: "Director, London Digital Ltd",
        context: "UK VAT & EU Reverse Charge",
        quote: "Handles GBP and EUR reverse-charge wording cleanly without forcing us onto an expensive monthly invoicing suite.",
      },
      {
        author: "Marta G.",
        role: "Freelance Product Strategist, Barcelona",
        context: "Spain Factura & EU B2B",
        quote: "AI Smart Mode pulls my client's tax details from email threads accurately, and Classic Mode lets me double-check every line.",
      },
      {
        author: "Lucas A.",
        role: "Software Consultant, São Paulo",
        context: "International USD & BRL Recibos",
        quote: "Clean bilingual-friendly layout, fast mobile editing, and transparent one-time credit pricing.",
      },
    ],
    boundaries: [
      "Produces structured VAT and B2B invoices; does not directly transmit live VeriFactu hashes to Spanish AEAT servers or MTD returns to HMRC.",
      "Always verify whether a cross-border supply qualifies for 0% reverse charge or requires local VAT registration.",
      "Does not perform live EU VIES VAT-number database lookups; verify your buyer's VAT ID before issuing 0% B2B bills.",
      "Store exported PDFs in your statutory accounting ledger for audit retention.",
    ],
  },
};

export function getDocRichContent(tpl: DocTemplateDefinition, index: number): DocRichContent {
  const coreKeyword = tpl.h1.split("—")[0].split("(")[0].trim();
  const cat = CATEGORY_DATA[tpl.category];
  const layoutVariant = (index % 5) as 0 | 1 | 2 | 3 | 4;
  const currency = tpl.preset.currency || "EUR";

  const extraFaqs = [
    {
      question: `How does AI Smart Mode work alongside Classic Manual Mode for ${coreKeyword}?`,
      answer: `In AI Smart Mode, paste any client email, WhatsApp quote, or old invoice text to auto-populate seller/buyer fields, VAT IDs, IBAN, and line items, then run the Pre-Flight Tax Compliance Auditor to catch errors like §19 UStG VAT conflicts. Switch to Classic Manual Mode anytime to edit every field, toggle XML inspection, or adjust GiroCode QR settings manually.`,
    },
    {
      question: `Do I need a monthly subscription to export unwatermarked ${coreKeyword} files?`,
      answer: `No. DocCraftly uses transparent one-time credit packs starting at $19 for 25 clean exports (credits never expire). You can test live calculation, inspect the EN 16931 CII XML, and run the built-in browser validator completely free.`,
    },
  ];

  const allFaqs = [...tpl.faqs, ...extraFaqs].slice(0, 6);

  return {
    layoutVariant,
    coreKeyword,
    trustBadges: [
      `${tpl.standard} Ready`,
      "Real pdf-lib PDF/A-3 + CII XML",
      "AI Quote Extractor + Tax Audit",
      "One-Time Credit Packs (No Subscription)",
    ],
    whyHeading: `Why Businesses Use Our ${coreKeyword} Instead of Plain Word Templates`,
    whyLead: `Plain Word and Excel templates break VAT rounding, omit mandatory ${tpl.standard} fields, and fail automated EU 2027 e-invoice and Japanese tax portal checks. DocCraftly builds machine-verified documents directly in your browser.`,
    whyParagraphs: [
      `Across ${cat.scenePhrase}, finance desks increasingly reject unstructured attachments that require manual re-keying. Our pre-configured ${coreKeyword} workbench pairs human-readable typography with real ${cat.subPhrase} logic — calculating net, tax buckets, and gross totals automatically.`,
      `Start in AI Smart Mode to paste a messy email quote and run our Pre-Flight Compliance Auditor, or jump directly into Classic Manual Mode for full field-level control. Every PDF/A-3 container, embedded XML attachment, and scannable EPC GiroCode QR is synthesized cleanly without clunky desktop plugins.`,
    ],
    specTitle: `${coreKeyword} Technical Specification`,
    specMetrics: [
      { label: "Compliance Standard", value: tpl.standard },
      { label: "Target Region & Currency", value: `${tpl.region} · ${currency}` },
      { label: "Machine Output", value: tpl.mode === "eu-einvoice" ? "PDF/A-3 + EN 16931 XML" : "Archival PDF + Batch ZIP" },
      { label: "Payment & Validation", value: tpl.mode === "eu-einvoice" ? "EPC GiroCode QR + BT Audit" : "Tax Math + AI Pre-Flight" },
    ],
    visualsHeading: `${coreKeyword} Visual Examples & Compliance Structure`,
    visualsIntro: `Inspect how DocCraftly renders the visual layout, underlying XML / tax breakdown, and 3-step settlement workflow for ${coreKeyword}.`,
    visuals: [
      {
        src: `/img-dc/${tpl.slug}/document.webp`,
        title: `${coreKeyword} Rendered Specimen`,
        caption: `Clean ledger typography calibrated for ${tpl.region} (${currency}) with balanced line items and tax summaries.`,
        alt: `${coreKeyword} compliance invoice document specimen`,
      },
      {
        src: `/img-dc/${tpl.slug}/xml-audit.webp`,
        title: `${cat.subPhrase} Schema & Audit Proof`,
        caption: `Real UN/CEFACT CII XML node alignment and pre-flight validation checks (BT-1, BT-2, BT-31, BG-17).`,
        alt: `${coreKeyword} EN 16931 XML and compliance validation audit view`,
      },
      {
        src: `/img-dc/${tpl.slug}/girocode.webp`,
        title: `3-Step AI Extraction & Settlement Flow`,
        caption: `From raw client quote to audited PDF/A-3, XML, and scannable SEPA GiroCode transfer QR.`,
        alt: `${coreKeyword} three-step workflow from AI quote extraction to settlement`,
      },
    ],
    stepsHeading: `How to Generate a Compliant ${coreKeyword} in 3 Steps`,
    steps: [
      {
        num: "01",
        title: `Paste a Quote in AI Smart Mode or Edit in Classic Mode`,
        detail: `Drop any client email or chat quote into the AI Smart Mode tab to extract seller/buyer details and line items automatically, or open Classic Manual Mode where the ${tpl.standard} fields are pre-configured.`,
      },
      {
        num: "02",
        title: `Run the Pre-Flight Tax Compliance Auditor`,
        detail: `Verify mandatory identifiers (BT-1, BT-2, VAT ID, SEPA IBAN, or Japan T+13 registration number) and resolve any §19 UStG or missing due-date warnings with 1-click auto-fixes.`,
      },
      {
        num: "03",
        title: `Export PDF/A-3, CII XML, ZIP Batch, or Cloud Archive`,
        detail: `Download your clean unwatermarked PDF/A-3 with embedded EN 16931 XML and scannable GiroCode QR, or archive the document inside your private R2 Library for fast repeat billing.`,
      },
    ],
    capabilitiesHeading: `What You Can Build & Verify with ${cat.subPhrase}`,
    capabilities: [
      `Generate authentic ${tpl.standard} documents with automatic net, multi-rate tax bucket, and gross total calculation.`,
      `Embed real UN/CEFACT Cross-Industry Invoice (factur-x.xml) attachments inside pdf-lib PDF/A-3 containers.`,
      `Render scannable EPC069-12 GiroCode QR blocks so European buyers settle SEPA wire transfers with zero typing errors.`,
      `Extract structured invoice fields from raw emails or WhatsApp messages via AI Smart Mode in seconds.`,
      `Catch §19 UStG VAT conflicts, missing BT-9 due dates, and invalid Japan T+13 numbers before sending.`,
      `Export individual PDFs, standalone XML, combined batch ZIPs, or save reusable templates to your R2 Cloud Library.`,
    ],
    scopeHeading: `In Scope vs. Honest Boundaries for ${cat.longtailPhrase}`,
    inScopeTitle: `Included in This ${coreKeyword} Workbench`,
    inScope: [
      `Pre-loaded ${tpl.standard} fields tailored for ${tpl.region} (${currency}) commercial transactions.`,
      `Dual AI Smart Mode (quote extraction + tax audit) and Classic 5-Format Manual Editor.`,
      `Built-in browser-local EN 16931 XML / PDF/A-3 validator that reads incoming vendor e-invoices free.`,
      `Transparent one-time credit packs with zero forced monthly SaaS subscriptions.`,
    ],
    outScopeTitle: `Honest Scope & When You Need Something Else`,
    outScope: cat.boundaries,
    personasHeading: `Who Uses ${cat.scenePhrase} Every Week`,
    personas: cat.personas,
    reviewsHeading: `What Finance & Freelance Teams Say About Our ${coreKeyword}`,
    reviews: cat.reviews,
    pricingHeading: `One-Time Credit Packs for ${cat.subPhrase} — No Subscription Lock-In`,
    pricingSub: `Build, validate, and test your ${coreKeyword} for free. Purchase a one-time credit pack only when you need unwatermarked PDF/A-3 + XML exports and R2 archival — credits never expire.`,
    faqHeading: `${coreKeyword} — Frequently Asked Questions`,
    faqs: allFaqs,
    noticeHeading: `Compliance & Independent Software Notice`,
    noticeBody: `DocCraftly is an independent document generation and validation workbench. Local XML validation and PDF synthesis run directly in your browser. Verify country-specific tax exemptions, Peppol routing, and statutory GoBD / NTA retention rules with a qualified tax advisor.`,
  };
}
