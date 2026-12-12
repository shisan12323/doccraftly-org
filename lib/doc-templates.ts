import type { DocumentPayload } from "@/lib/einvoice-xml";

export interface TemplateSection {
  heading: string;
  body: string;
}

export interface TemplateFaq {
  question: string;
  answer: string;
}

export interface DocTemplateDefinition {
  slug: string;
  mode: DocumentPayload["mode"];
  category: "EU E-Invoice" | "Japan Invoice" | "Export & Trade" | "Receipts & Payroll" | "Global VAT";
  region: string;
  standard: string;
  badge: string;
  title: string;
  metaDescription: string;
  h1: string;
  lead: string;
  ogImage: string;
  ogAlt: string;
  sections: TemplateSection[];
  checklist: string[];
  faqs: TemplateFaq[];
  preset: Partial<DocumentPayload>;
}

interface RawTemplateSeed {
  slug: string;
  mode: DocumentPayload["mode"];
  category: DocTemplateDefinition["category"];
  region: string;
  standard: string;
  badge: string;
  keyword: string;
  subKeywords: [string, string, string];
  title: string;
  metaDescription: string;
  h1: string;
  lead: string;
  specificChecklist: string[];
  specificSections: TemplateSection[];
  specificFaqs: TemplateFaq[];
  preset: Partial<DocumentPayload>;
}

export const DEFAULT_DOCUMENT_PAYLOAD: DocumentPayload = {
  mode: "eu-einvoice",
  euProfile: "zugferd",
  docTitle: "RECHNUNG / E-INVOICE",
  invoiceNumber: "DC-2026-1042",
  issueDate: "2026-12-09",
  dueDate: "2026-12-23",
  currency: "EUR",
  buyerReference: "04011000-12345-67",
  sellerName: "Nordlicht Engineering Studio",
  sellerAddress: "Friedrichstrasse 118",
  sellerCity: "Berlin",
  sellerPostal: "10117",
  sellerCountry: "DE",
  sellerVatId: "DE298451203",
  sellerEmail: "billing@nordlicht-studio.example",
  buyerName: "Rheinwerk Logistics GmbH",
  buyerAddress: "Am Sandtorkai 42",
  buyerCity: "Hamburg",
  buyerPostal: "20457",
  buyerCountry: "DE",
  buyerVatId: "DE314789021",
  iban: "DE89370400440532013000",
  bic: "COBADEFFXXX",
  bankName: "Commerzbank AG",
  paymentNote: "DC-2026-1042",
  japanRegNumber: "T1234567890123",
  japanDocType: "invoice",
  incoterm: "FOB",
  portOfLoading: "Hamburg, DE",
  portOfDischarge: "New York, US",
  countryOfOrigin: "DE",
  payslipMode: "receipt",
  employeeId: "EMP-204",
  payPeriod: "2026-12",
  deductions: [
    { id: "ded-1", label: "Income Tax Withholding", amount: 640 },
    { id: "ded-2", label: "Social Security & Health", amount: 420 },
  ],
  items: [
    {
      id: "item-1",
      description: "EN 16931 ERP Integration & Schema Mapping",
      quantity: 12,
      unitCode: "HUR",
      unitPrice: 135,
      taxRate: 19,
      hsCode: "8471.30",
      netWeightKg: 14,
      grossWeightKg: 16.5,
      cartons: 2,
    },
    {
      id: "item-2",
      description: "Compliance Verification & Audit Documentation",
      quantity: 1,
      unitCode: "C62",
      unitPrice: 480,
      taxRate: 19,
      hsCode: "4901.99",
      netWeightKg: 4,
      grossWeightKg: 5,
      cartons: 1,
    },
  ],
  notes: "Payment due within 14 days via SEPA transfer or EPC GiroCode QR.",
  smallBusinessExempt: false,
  reverseCharge: false,
};

const SEEDS: RawTemplateSeed[] = [
  {
    slug: "zugferd-invoice-generator",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "Germany & EU",
    standard: "ZUGFeRD 2.3 · EN 16931",
    badge: "EU 2025–2027 Ready",
    keyword: "ZUGFeRD 2.3 Invoice Generator",
    subKeywords: ["PDF/A-3 hybrid invoice", "embedded factur-x.xml", "German B2B e-invoice"],
    title: "ZUGFeRD 2.3 Invoice Generator (PDF/A-3 + EN 16931 XML) | DocCraftly",
    metaDescription:
      "Create valid ZUGFeRD 2.3 hybrid invoices with embedded factur-x.xml UN/CEFACT CII data and scannable EPC GiroCode SEPA QR directly in your browser.",
    h1: "ZUGFeRD 2.3 Invoice Generator — Hybrid PDF/A-3 & EN 16931 XML",
    lead: "Build compliant German and EU B2B hybrid invoices that combine a human-readable PDF with machine-readable UN/CEFACT CII XML (factur-x.xml) and SEPA GiroCode QR.",
    specificChecklist: [
      "Embeds UN/CEFACT Cross-Industry Invoice XML as factur-x.xml inside PDF/A-3",
      "Declares urn:cen.eu:en16931:2017 guideline identifier in ExchangedDocumentContext",
      "Validates Seller VAT ID (USt-IdNr), Buyer Party, and ISO 4217 currency",
      "Reconciles line item sums against TaxBasisTotalAmount and GrandTotalAmount",
      "Generates scannable EPC069-12 GiroCode QR for instant SEPA transfers",
    ],
    specificSections: [
      {
        heading: "How ZUGFeRD 2.3 Hybrid PDF/A-3 Invoicing Works",
        body: "ZUGFeRD 2.3 merges a visual PDF invoice with an embedded XML file named factur-x.xml. Accounting software reads the structured XML automatically while human reviewers open the same file in any standard PDF viewer, satisfying Germany's mandatory B2B e-invoicing rollout from 2025 through 2027.",
      },
      {
        heading: "Mandatory EN 16931 Business Terms Included Automatically",
        body: "DocCraftly populates BT-1 (Invoice Number), BT-2 (Issue Date in format 102), BT-5 (Currency), BT-9 (Due Date), BT-10 (Buyer Reference), seller and buyer postal addresses, VAT breakdown buckets, and SEPA payment means code 58 without requiring manual XML editing.",
      },
      {
        heading: "Built-In EPC GiroCode SEPA QR for Faster German Payments",
        body: "When you enter an IBAN and BIC, the workbench encodes an EPC069-12 BCD payload into a scannable QR code on the invoice PDF. Recipients scan it with Sparkasse, Volksbank, Deutsche Bank, N26, or Commerzbank mobile apps to pay with zero IBAN typos.",
      },
      {
        heading: "Local Browser Processing with Optional R2 Cloud Archive",
        body: "All XML serialization, QR encoding, and PDF assembly execute directly in your browser. Start with free instant calculation and watermarked draft downloads, or unlock clean unwatermarked PDF/A-3 + XML + ZIP exports using one-time credit packs.",
      },
    ],
    specificFaqs: [
      {
        question: "Is ZUGFeRD 2.3 accepted under the German 2025–2027 B2B e-invoice mandate?",
        answer: "Yes. ZUGFeRD 2.3 in the EN 16931 profile fulfills the EU EN 16931 standard required by the German Growth Opportunities Act (Wachstumschancengesetz) for domestic B2B transactions.",
      },
      {
        question: "Where is the XML stored inside the downloaded PDF?",
        answer: "DocCraftly attaches the generated UN/CEFACT CII XML as an embedded file named factur-x.xml inside the PDF/A-3 document structure, which ERP tools and validators extract automatically.",
      },
      {
        question: "Can I also download the standalone XML alongside the PDF?",
        answer: "Yes. You can download the standalone .xml file, the hybrid PDF/A-3, or a single batch ZIP archive containing both files.",
      },
      {
        question: "Do I need a subscription to export unwatermarked ZUGFeRD invoices?",
        answer: "No. DocCraftly uses permanent one-time credit packs starting at $19 for 25 clean exports — test live preview and watermarked drafts 100% free first.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "RECHNUNG (ZUGFeRD 2.3)",
      currency: "EUR",
      sellerCountry: "DE",
      buyerCountry: "DE",
    },
  },
  {
    slug: "xrechnung-xml-generator",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "Germany Public & B2B",
    standard: "XRechnung 3.0 · KoSIT",
    badge: "Leitweg-ID Ready",
    keyword: "XRechnung 3.0 XML Generator",
    subKeywords: ["Leitweg-ID BT-10", "KoSIT CII XML", "German public sector e-invoice"],
    title: "XRechnung 3.0 XML Generator (EN 16931 + Leitweg-ID) | DocCraftly",
    metaDescription:
      "Generate XRechnung 3.0 compliant UN/CEFACT CII XML invoices with Leitweg-ID (BT-10), seller email (BT-34), and KoSIT specification URN directly online.",
    h1: "XRechnung 3.0 XML Generator — KoSIT Compliant CII E-Invoice",
    lead: "Produce pure XRechnung 3.0 XML files configured with the official KoSIT specification URN, mandatory Leitweg-ID buyer reference (BT-10), and matching PDF summary.",
    specificChecklist: [
      "Sets Guideline URN to urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0",
      "Captures mandatory BuyerReference (BT-10 / Leitweg-ID) for public contracting authorities",
      "Includes Seller electronic address URIUniversalCommunication (BT-34)",
      "Outputs structured UN/CEFACT CII XML ready for ZRE, OZG-RE, and Peppol portals",
      "Verifies net, VAT, and payable totals to two decimal places",
    ],
    specificSections: [
      {
        heading: "What Makes XRechnung 3.0 Different from Standard PDF Invoices",
        body: "German federal, state, and municipal agencies reject visual PDF invoices. XRechnung 3.0 requires a pure XML dataset adhering to KoSIT business rules, including Leitweg-ID routing codes and electronic seller contact identifiers.",
      },
      {
        heading: "Entering Leitweg-ID and Buyer Reference (BT-10) Correctly",
        body: "Paste the contracting authority's Leitweg-ID (for example 04011000-12345-67) into the Buyer Reference field. DocCraftly maps it directly to ram:BuyerReference so submission portals route your invoice without manual intervention.",
      },
      {
        heading: "Built-In XML Structure Verification Before Portal Upload",
        body: "Switch to the Validator tab at any time to inspect your generated XRechnung 3.0 XML against core EN 16931 business terms, catching missing dates, VAT mismatches, or rounding discrepancies before uploading to ZRE or OZG-RE.",
      },
      {
        heading: "Export Pure XML or Bundled ZIP with Visual Reference Copy",
        body: "Download the standalone XRechnung XML for portal upload, or export a clean ZIP archive containing both the machine-readable XML and a clean PDF summary for your internal bookkeeping.",
      },
    ],
    specificFaqs: [
      {
        question: "Does DocCraftly set the official XRechnung 3.0 guideline URN?",
        answer: "Yes. When XRechnung 3.0 is selected, the XML header explicitly writes urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0.",
      },
      {
        question: "Where do I enter the Leitweg-ID?",
        answer: "Enter the Leitweg-ID in the Buyer Reference (BT-10) field. It is serialized into ApplicableHeaderTradeAgreement/BuyerReference.",
      },
      {
        question: "Can private B2B companies also accept XRechnung 3.0?",
        answer: "Yes. All German VAT-registered businesses have been legally required to receive EN 16931 structured invoices including XRechnung since January 2025.",
      },
      {
        question: "Is my invoice data sent to third-party accounting servers?",
        answer: "No. XML generation runs locally in your browser unless you explicitly save a copy to your private DocCraftly library.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "xrechnung",
      docTitle: "XRECHNUNG 3.0",
      buyerReference: "991-12345-67",
      currency: "EUR",
      sellerCountry: "DE",
      buyerCountry: "DE",
    },
  },
  {
    slug: "factur-x-invoice-maker",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "France & EU",
    standard: "Factur-X 1.07 · EN 16931",
    badge: "France 2026 Mandate",
    keyword: "Factur-X Invoice Maker",
    subKeywords: ["Facture Électronique 2026", "PDF/A-3 Factur-X XML", "Chorus Pro & PDP"],
    title: "Factur-X Invoice Maker (PDF/A-3 + EN 16931 XML for France) | DocCraftly",
    metaDescription:
      "Generate French Factur-X EN 16931 hybrid PDF/A-3 invoices with embedded factur-x.xml ready for Chorus Pro, PDP platforms, and France's 2026 e-invoicing mandate.",
    h1: "Factur-X Invoice Maker — French Hybrid PDF/A-3 & EN 16931 XML",
    lead: "Prepare for France's mandatory B2B e-invoicing reform with Factur-X hybrid invoices containing embedded UN/CEFACT CII XML and 20% French TVA calculation.",
    specificChecklist: [
      "Produces Factur-X EN 16931 profile with embedded factur-x.xml inside PDF/A-3",
      "Supports French TVA 20%, 10%, 5.5% and intra-EU VAT reverse charge",
      "Includes French SIREN/TVA intracommunautaire fields and IBAN/BIC settlement",
      "Compatible with Chorus Pro public portal and Partner Dematerialization Platforms (PDP)",
      "Instant SEPA QR payment block for rapid B2B settlement",
    ],
    specificSections: [
      {
        heading: "Factur-X and France's 2026–2027 Electronic Invoicing Rollout",
        body: "France's Direction Générale des Finances Publiques (DGFiP) designated Factur-X as one of the three core formats for domestic B2B invoicing. Creating hybrid PDF/A-3 documents ensures compatibility with both PDP platforms and traditional finance teams.",
      },
      {
        heading: "Multi-Rate French TVA Calculation Without Spreadsheet Errors",
        body: "Assign 20% standard TVA, 10% intermediate TVA, or 5.5% reduced TVA per line item. DocCraftly automatically aggregates tax bases per rate in both the visual table and XML ApplicableTradeTax blocks.",
      },
      {
        heading: "Ready for Chorus Pro and Cross-Border Franco-German Trade",
        body: "Because Factur-X 1.07 and ZUGFeRD 2.3 share the identical EN 16931 CII XML backbone, a single invoice created in DocCraftly works seamlessly for both French and German corporate buyers.",
      },
      {
        heading: "Validate Embedded XML Before Sending to Clients",
        body: "Verify every mandatory EN 16931 field—including invoice number, issue date, TVA number, and arithmetic totals—using the integrated local validator before dispatching your Factur-X file.",
      },
    ],
    specificFaqs: [
      {
        question: "Is Factur-X the same technical standard as ZUGFeRD?",
        answer: "Yes. Factur-X (France) and ZUGFeRD (Germany) are harmonized bilateral implementations of the European EN 16931 PDF/A-3 hybrid invoice standard.",
      },
      {
        question: "Can I use French TVA rates like 20%, 10%, and 5.5%?",
        answer: "Yes. Every line item supports custom tax percentages and automatically outputs separate VAT summary rows in both PDF and XML.",
      },
      {
        question: "Does the generated PDF embed factur-x.xml automatically?",
        answer: "Yes. DocCraftly embeds the UTF-8 UN/CEFACT CII XML file as factur-x.xml inside the PDF document.",
      },
      {
        question: "Can I save recurring French client invoices in the cloud?",
        answer: "Yes. Signed-in accounts can archive PDF and XML files in private Cloudflare R2 storage for instant re-download.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "factur-x",
      docTitle: "FACTURE (FACTUR-X)",
      invoiceNumber: "FA-2026-0318",
      currency: "EUR",
      sellerName: "Atelier Lumiere SAS",
      sellerAddress: "24 Rue du Faubourg Saint-Honore",
      sellerCity: "Paris",
      sellerPostal: "75008",
      sellerCountry: "FR",
      sellerVatId: "FR42891234567",
      buyerName: "Hexagone Conseil SARL",
      buyerAddress: "15 Cours Lafayette",
      buyerCity: "Lyon",
      buyerPostal: "69006",
      buyerCountry: "FR",
      buyerVatId: "FR19765432109",
      iban: "FR7630006000011234567890189",
      bic: "AGRIFRPP",
      items: [
        { id: "fr-1", description: "Conseil Architecture Cloud & Conformite", quantity: 5, unitCode: "DAY", unitPrice: 850, taxRate: 20 },
      ],
    },
  },
  {
    slug: "en-16931-einvoice-validator",
    mode: "validator",
    category: "EU E-Invoice",
    region: "European Union",
    standard: "EN 16931 · CII & UBL",
    badge: "Free Local Reader",
    keyword: "EN 16931 E-Invoice Validator",
    subKeywords: ["ZUGFeRD PDF reader", "XRechnung XML validator", "Factur-X BT field check"],
    title: "Free EN 16931 E-Invoice Validator & ZUGFeRD / XRechnung Reader | DocCraftly",
    metaDescription:
      "Validate and read ZUGFeRD, XRechnung, and Factur-X XML or PDF/A-3 files locally in your browser. Checks EN 16931 BT fields, VAT math, and line totals.",
    h1: "Free EN 16931 E-Invoice Validator & XML / PDF Reader",
    lead: "Drop any ZUGFeRD PDF/A-3, Factur-X PDF, or XRechnung XML file to extract embedded XML locally, verify mandatory EN 16931 BT fields, and inspect a clean visual summary.",
    specificChecklist: [
      "Extracts embedded factur-x.xml or CII/UBL XML from PDF/A-3 files client-side",
      "Checks BT-1 Invoice Number, BT-2 Issue Date, BT-5 Currency, and BT-9 Due Date",
      "Verifies Seller & Buyer legal names and VAT registration identifiers",
      "Audits line-item sum reconciliation against TaxBasisTotalAmount",
      "Confirms Net + Tax = GrandTotalAmount arithmetic accuracy",
    ],
    specificSections: [
      {
        heading: "Read Unreadable XRechnung & ZUGFeRD XML in Seconds",
        body: "Raw UN/CEFACT CII and UBL 2.1 XML files are difficult for humans to inspect. DocCraftly parses the XML locally in your browser and presents seller, buyer, currency, dates, and monetary totals in a structured ledger view.",
      },
      {
        heading: "Automated EN 16931 Business Term (BT) Compliance Audit",
        body: "Every uploaded or pasted e-invoice is evaluated against essential European semantic model rules, flagging missing profile URNs (BT-24), malformed dates, missing currency codes, or header/line total discrepancies.",
      },
      {
        heading: "Direct PDF/A-3 Attachment Extraction Without Uploading Data",
        body: "When you select a ZUGFeRD or Factur-X PDF, DocCraftly scans the binary file inside your browser tab to locate and extract the embedded CrossIndustryInvoice XML payload—zero sensitive financial records leave your device.",
      },
      {
        heading: "Fix Failing Invoices Immediately in the Integrated Workbench",
        body: "Spot a missing VAT ID or broken tax sum? Switch directly to the EU E-Invoice Workbench tab to generate a clean, compliant replacement PDF/A-3 and XML file.",
      },
    ],
    specificFaqs: [
      {
        question: "Are my uploaded XML or PDF invoices sent to an external server?",
        answer: "No. File reading, PDF XML extraction, and EN 16931 validation run 100% locally in your browser.",
      },
      {
        question: "Which e-invoice formats does the validator support?",
        answer: "It supports UN/CEFACT CII XML (ZUGFeRD 2.x, Factur-X, XRechnung CII), UBL 2.1 XML, and hybrid PDF/A-3 files containing embedded XML.",
      },
      {
        question: "What does a Pass vs Warn status mean?",
        answer: "Pass confirms mandatory EN 16931 compliance; Warn highlights recommended fields such as BT-9 due date or seller VAT ID for exempt small businesses.",
      },
      {
        question: "Is the EN 16931 validator completely free?",
        answer: "Yes. Validating and reading XML and PDF/A-3 invoices is 100% free with no account required.",
      },
    ],
    preset: {
      mode: "validator",
    },
  },
  {
    slug: "girocode-sepa-qr-invoice",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "SEPA Zone (EU)",
    standard: "EPC069-12 · GiroCode",
    badge: "Scannable SEPA QR",
    keyword: "GiroCode SEPA QR Invoice Generator",
    subKeywords: ["EPC QR code invoice", "German SEPA bank transfer QR", "BCD 002 payment QR"],
    title: "GiroCode SEPA QR Invoice Generator (EPC069-12 + PDF) | DocCraftly",
    metaDescription:
      "Create invoices with a real scannable EPC069-12 GiroCode SEPA QR code for instant EUR bank transfers in Germany, Austria, Belgium, Netherlands, and Finland.",
    h1: "GiroCode SEPA QR Invoice Generator — Instant EPC069-12 Bank Transfer",
    lead: "Eliminate manual IBAN typing errors. Generate professional EUR invoices with a genuine scannable EPC GiroCode QR code plus optional EN 16931 XML.",
    specificChecklist: [
      "Encodes strict EPC069-12 BCD v002 UTF-8 SCT payload",
      "Renders crisp vector QR code both live on screen and inside exported PDF",
      "Automatically updates QR amount as line items and VAT change",
      "Supports German, Austrian, Dutch, Belgian, and Finnish SEPA banking apps",
      "Combines GiroCode convenience with ZUGFeRD 2.3 PDF/A-3 compliance",
    ],
    specificSections: [
      {
        heading: "Why EPC GiroCode QR Codes Accelerate B2B & Freelance Payments",
        body: "Typing 22-character IBANs and invoice references manually slows down settlement and causes misapplied payments. An EPC069-12 GiroCode pre-fills beneficiary name, IBAN, BIC, exact EUR total, and remittance text in one mobile camera scan.",
      },
      {
        heading: "Strict Compliance with European Payments Council EPC069-12",
        body: "DocCraftly formats all 11 mandatory lines of the EPC standard (BCD, version 002, character set 1 UTF-8, SCT, BIC, beneficiary, IBAN, EUR amount, and unstructured remittance) using ISO/IEC 18004 error correction level M.",
      },
      {
        heading: "Live Vector Rendering in Both Browser and PDF Output",
        body: "Watch the GiroCode QR update in real time as you edit quantities, tax rates, or payment references. When you export your PDF, the exact same crisp matrix is drawn directly onto the document.",
      },
      {
        heading: "Zero-Friction Integration with ZUGFeRD & XRechnung",
        body: "Because GiroCode lives alongside the embedded factur-x.xml inside your PDF/A-3, both automated ERP systems and mobile-banking small business owners can pay your invoice effortlessly.",
      },
    ],
    specificFaqs: [
      {
        question: "Which banking apps can scan the generated GiroCode?",
        answer: "Sparkasse, VR Banking, Deutsche Bank, Commerzbank, ING, DKB, N26, Revolut, Erste Bank, and virtually all SEPA-zone mobile banking apps support EPC069-12 GiroCodes.",
      },
      {
        question: "Does the GiroCode work for non-EUR currencies?",
        answer: "The EPC069-12 SEPA Credit Transfer QR standard is strictly defined for EUR transfers across SEPA countries.",
      },
      {
        question: "Is the BIC mandatory in a GiroCode?",
        answer: "Within the EEA, BIC is optional in EPC v002, though including it ensures compatibility with older legacy banking scanners.",
      },
      {
        question: "Can I verify the QR payload text before downloading?",
        answer: "Yes. The workbench displays the exact scannable SVG QR code alongside your IBAN and calculated EUR payable total.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "RECHNUNG MIT GIROCODE",
      currency: "EUR",
      iban: "DE89370400440532013000",
      bic: "COBADEFFXXX",
    },
  },
  {
    slug: "kleinunternehmer-rechnung-19-ustg",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "Germany",
    standard: "§ 19 UStG · EN 16931",
    badge: "0% MwSt · § 19 UStG",
    keyword: "Kleinunternehmer Rechnung § 19 UStG",
    subKeywords: ["Rechnung ohne Mehrwertsteuer", "Kleinunternehmer E-Rechnung", "§ 19 UStG Pflichtangaben"],
    title: "Kleinunternehmer Rechnung § 19 UStG Generator (PDF + ZUGFeRD) | DocCraftly",
    metaDescription:
      "Create German Kleinunternehmer invoices pursuant to § 19 UStG with 0% VAT, statutory exemption notice, GiroCode QR, and EN 16931 XML support.",
    h1: "Kleinunternehmer Rechnung § 19 UStG — VAT-Exempt Invoice Generator",
    lead: "Generate legally compliant German small-business invoices without VAT, complete with the mandatory § 19 UStG notice, SEPA GiroCode QR, and Category E XML.",
    specificChecklist: [
      "Locks VAT rate to 0% and removes tax charges from line totals",
      "Prints statutory § 19 UStG Kleinunternehmerregelung notice automatically",
      "Sets EN 16931 XML Tax CategoryCode to E (Exempt) with ExemptionReason",
      "Includes Steuernummer / address, invoice date, and sequential number",
      "Embeds scannable EPC GiroCode for fast bank transfer payment",
    ],
    specificSections: [
      {
        heading: "Mandatory § 19 UStG Elements for German Small Businesses",
        body: "German sole proprietors operating under the Kleinunternehmerregelung must never show VAT on invoices and must state the statutory exemption reason. DocCraftly enforces 0% VAT across every line item and inserts the required legal clause.",
      },
      {
        heading: "Do Kleinunternehmer Still Need E-Invoices?",
        body: "Even when exempt from issuing structured e-invoices domestically, many corporate clients prefer receiving ZUGFeRD hybrid PDFs. DocCraftly outputs a valid EN 16931 Category E XML inside your PDF automatically.",
      },
      {
        heading: "Clean Sequential Numbering and Professional Layout",
        body: "Keep your bookkeeping audit-ready with sequential invoice numbers, clear service descriptions, payment due dates, and bank details formatted in a crisp Nordic ledger layout.",
      },
      {
        heading: "Instant Browser Export with No Monthly Bookkeeping Lock-In",
        body: "Issue compliant invoices whenever you bill a client without paying monthly SaaS fees. Use free watermarked drafts to double-check totals, or spend 1 credit for a clean PDF/A-3.",
      },
    ],
    specificFaqs: [
      {
        question: "What legal wording is added for § 19 UStG?",
        answer: "Both the PDF footer and the embedded XML ExemptionReason state that VAT is not charged pursuant to § 19 UStG (Kleinunternehmerregelung).",
      },
      {
        question: "Should I enter my Steuernummer or USt-IdNr?",
        answer: "Enter your Steuernummer (or USt-IdNr if you have one) in the Seller Tax / VAT ID field so it appears clearly in the invoice header.",
      },
      {
        question: "Can I switch back to 19% VAT later?",
        answer: "Yes. Simply uncheck the § 19 UStG Small Business toggle in the workbench to re-enable 19% or 7% VAT calculations.",
      },
      {
        question: "Is the EPC GiroCode included on Kleinunternehmer invoices?",
        answer: "Yes. Whenever an IBAN is provided, the workbench automatically adds a scannable SEPA QR code for the exact net total.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "RECHNUNG (§ 19 UStG)",
      smallBusinessExempt: true,
      currency: "EUR",
      sellerName: "Klara Weber Design Studio",
      sellerVatId: "Steuernr. 14/582/00419",
      items: [
        { id: "ku-1", description: "Webdesign & Markenidentitaet (Pauschale)", quantity: 1, unitCode: "C62", unitPrice: 1250, taxRate: 0 },
      ],
    },
  },
  {
    slug: "german-rechnung-vorlage-pdf",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "Germany",
    standard: "§ 14 UStG · ZUGFeRD 2.3",
    badge: "§ 14 UStG Compliant",
    keyword: "German Rechnung Vorlage PDF",
    subKeywords: ["Rechnung schreiben PDF", "19% & 7% MwSt Rechnung", "§ 14 UStG Pflichtangaben"],
    title: "German Rechnung Vorlage PDF Generator (§ 14 UStG + 19%/7% MwSt) | DocCraftly",
    metaDescription:
      "Create German Rechnung PDF invoices with all mandatory § 14 UStG details, mixed 19% and 7% MwSt tax breakdown, GiroCode QR, and embedded ZUGFeRD XML.",
    h1: "German Rechnung Vorlage PDF — § 14 UStG & Mixed MwSt Generator",
    lead: "Create audit-proof German invoices featuring all statutory § 14 UStG fields, automatic 19% and 7% Mehrwertsteuer splits, SEPA GiroCode QR, and hybrid ZUGFeRD XML.",
    specificChecklist: [
      "Covers every mandatory § 14 Abs. 4 UStG field (Steuernummer/USt-IdNr, Rechnungsnummer, Leistungsdatum)",
      "Supports mixed 19% standard and 7% reduced German VAT rates in one invoice",
      "Generates clean A4 PDF ready for German Finanzamt archiving",
      "Embeds ZUGFeRD 2.3 XML so corporate recipients can import automatically",
      "Includes EPC GiroCode QR for zero-error bank settlement",
    ],
    specificSections: [
      {
        heading: "Every § 14 UStG Mandatory Field Built Into the Layout",
        body: "Missing statutory fields can cause German buyers to lose input-VAT deductibility (Vorsteuerabzug). DocCraftly organizes full seller and buyer addresses, tax IDs, issue and delivery dates, unique invoice numbers, and itemized tax breakdowns in the exact structure German auditors expect.",
      },
      {
        heading: "Automatic 19% & 7% Mehrwertsteuer Tax Breakdown",
        body: "Combine standard 19% services and 7% reduced-rate goods on a single Rechnung. The workbench groups each tax rate into separate net-basis and tax-amount lines automatically.",
      },
      {
        heading: "Future-Proof PDFs with Hybrid E-Invoice XML",
        body: "Unlike static Word or Excel templates, every German Rechnung exported from DocCraftly embeds valid EN 16931 XML inside the PDF/A-3 file.",
      },
      {
        heading: "Mobile-First Editing for On-Site Trades and Consultants",
        body: "Draft and export a Rechnung directly from your phone or laptop with large touch-friendly inputs and instant tax recalculation.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I mix 19% and 7% MwSt items on the same German invoice?",
        answer: "Yes. Set the tax rate per line item and DocCraftly automatically separates 19% and 7% bases and VAT amounts in the totals block.",
      },
      {
        question: "Does this template comply with German GoBD archiving expectations?",
        answer: "PDF/A-3 with embedded structured XML is designed specifically for long-term tamper-evident digital archiving in Germany.",
      },
      {
        question: "Can I customize the payment terms and bank notes?",
        answer: "Yes. Edit the due date, IBAN, BIC, bank name, and footer notes directly in the workbench.",
      },
      {
        question: "Is there a watermark on paid credit exports?",
        answer: "No. Clean credit exports remove the draft watermark completely and produce client-ready PDF/A-3 files.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "RECHNUNG",
      currency: "EUR",
      items: [
        { id: "de-1", description: "IT-Beratung & Systemwartung (19% MwSt)", quantity: 8, unitCode: "HUR", unitPrice: 120, taxRate: 19 },
        { id: "de-2", description: "Fachbuch & gedruckte Dokumentation (7% MwSt)", quantity: 2, unitCode: "C62", unitPrice: 45, taxRate: 7 },
      ],
    },
  },
  {
    slug: "french-facture-electronique-2026",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "France",
    standard: "Facture Électronique 2026",
    badge: "DGFiP Ready",
    keyword: "French Facture Électronique 2026",
    subKeywords: ["Facture B2B France 2026", "Factur-X EN 16931", "TVA 20% facture PDF"],
    title: "French Facture Électronique 2026 Generator (Factur-X PDF/A-3) | DocCraftly",
    metaDescription:
      "Prepare for France's 2026 B2B e-invoicing mandate. Build Facture Électronique PDF/A-3 invoices with embedded Factur-X EN 16931 XML and French TVA breakdown.",
    h1: "French Facture Électronique 2026 — Compliant Factur-X Generator",
    lead: "Issue French B2B electronic invoices engineered for the 2026 DGFiP reform, pairing a clean A4 layout with embedded EN 16931 CII XML.",
    specificChecklist: [
      "Generates Factur-X 1.07 EN 16931 hybrid PDF/A-3 with factur-x.xml",
      "Supports French TVA intracommunautaire, SIREN references, and 20%/10%/5.5% rates",
      "Validates mandatory header and line-item totals prior to PDP submission",
      "Includes SEPA IBAN/BIC payment instructions and scannable GiroCode QR",
      "Clean bilingual-ready layout for domestic French and EU B2B clients",
    ],
    specificSections: [
      {
        heading: "Understanding France's September 2026 E-Invoicing Timeline",
        body: "All French VAT-registered businesses must be ready to receive electronic invoices starting September 2026, with phased mandatory issuance through 2027. Generating Factur-X files today keeps your invoicing pipeline compliant ahead of schedule.",
      },
      {
        heading: "Structured XML + Visual PDF in One File",
        body: "Factur-X solves the transition gap by embedding machine-readable EN 16931 XML inside a standard A4 PDF/A-3 so both PDP platforms and traditional accountants can process your invoice immediately.",
      },
      {
        heading: "Accurate Multi-Rate French TVA and Reverse Charge Support",
        body: "Configure standard 20% TVA, reduced rates, or intra-community VAT reverse charge (autoliquidation) with automatic tax summary rows.",
      },
      {
        heading: "Verify Compliance Before Dispatching to Chorus Pro or PDP",
        body: "Run any generated Factur-X invoice through DocCraftly's built-in EN 16931 validator to confirm zero arithmetic or metadata errors.",
      },
    ],
    specificFaqs: [
      {
        question: "What file name is used for the embedded French XML?",
        answer: "Per the Factur-X specification, the embedded UN/CEFACT CII XML attachment is named factur-x.xml.",
      },
      {
        question: "Can I add a Bon de Commande (PO) number?",
        answer: "Yes. Enter the client's purchase order or Chorus Pro service code in the Buyer Reference (BT-10) field.",
      },
      {
        question: "Does it support autoliquidation (VAT reverse charge)?",
        answer: "Yes. Enable the VAT Reverse Charge toggle to apply 0% tax with CategoryCode AE and the EU Art. 196 clause.",
      },
      {
        question: "Are my French client records stored securely?",
        answer: "Documents are generated locally in your browser. Optional cloud archiving saves files to your private R2 bucket only when you click Save.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "factur-x",
      docTitle: "FACTURE ELECTRONIQUE",
      invoiceNumber: "FE-2026-0891",
      currency: "EUR",
      buyerReference: "BC-FR-2026-0891",
      sellerName: "Atelier Lumiere SAS",
      sellerAddress: "24 Rue du Faubourg Saint-Honore",
      sellerCity: "Paris",
      sellerPostal: "75008",
      sellerCountry: "FR",
      sellerVatId: "FR42891234567",
      sellerEmail: "facturation@atelier-lumiere.example",
      buyerName: "Groupe Horizon SARL",
      buyerAddress: "18 Place Bellecour",
      buyerCity: "Lyon",
      buyerPostal: "69002",
      buyerCountry: "FR",
      buyerVatId: "FR19765432109",
      iban: "FR7630006000011234567890189",
      bic: "AGRIFRPP",
      bankName: "Credit Agricole SA",
      paymentNote: "FE-2026-0891",
      items: [
        { id: "fr-1", description: "Prestation de conseil & integration Factur-X 2026", quantity: 10, unitCode: "HUR", unitPrice: 140, taxRate: 20 },
        { id: "fr-2", description: "Audit de conformite TVA & PDP", quantity: 1, unitCode: "C62", unitPrice: 500, taxRate: 20 },
      ],
      notes: "TVA francaise 20 % applicable. Paiement par virement SEPA sous 30 jours.",
    },
  },
  {
    slug: "japan-qualified-invoice-maker",
    mode: "japan-invoice",
    category: "Japan Invoice",
    region: "Japan",
    standard: "適格請求書 · インボイス制度",
    badge: "T+13 Digit Check",
    keyword: "Japan Qualified Invoice Maker (適格請求書)",
    subKeywords: ["インボイス制度 請求書", "T+13桁 登録番号", "8%・10% 消費税自動計算"],
    title: "Japan Qualified Invoice Maker (適格請求書 インボイス制度 PDF) | DocCraftly",
    metaDescription:
      "Create Japan Qualified Invoices (Tekikaku Seikyusho / 適格請求書) with T+13-digit NTA registration number validation and automatic 8% reduced & 10% standard consumption tax split.",
    h1: "Japan Qualified Invoice Maker (適格請求書) — 8% & 10% Tax Split",
    lead: "Generate NTA-compliant Japanese Qualified Invoices with real-time T+13-digit registration number verification and automatic 8% reduced and 10% standard consumption tax breakdown.",
    specificChecklist: [
      "Validates mandatory NTA Qualified Invoice Registration Number format (T + 13 digits)",
      "Separates 8% reduced consumption tax (軽減税率) and 10% standard tax automatically",
      "Computes tax-excluded subtotal and tax amount per tax rate bucket",
      "Supports JPY zero-decimal currency formatting and Japanese/English headers",
      "Exports clean A4 PDF ready for Japanese corporate accounting & Denshi Chobo Ho",
    ],
    specificSections: [
      {
        heading: "Mandatory Fields Under Japan's Qualified Invoice System (インボイス制度)",
        body: "Since October 2023, Japanese businesses require a Tekikaku Seikyusho (Qualified Invoice) to claim input consumption tax credits. Every invoice must display the issuer's T + 13-digit registration number, transaction date, itemized descriptions, and tax totals separated by 8% and 10% rates.",
      },
      {
        heading: "Real-Time T + 13-Digit Registration Number Validation",
        body: "DocCraftly checks your issuer registration number format (^T\\d{13}$) live as you type, preventing common typos that cause Japanese corporate buyers to reject invoices during month-end closing.",
      },
      {
        heading: "Automatic 8% Reduced and 10% Standard Consumption Tax Split",
        body: "Mix standard 10% services and 8% reduced-rate food or beverage items on the same invoice. The workbench automatically aggregates each tax tier and displays separate basis and tax totals.",
      },
      {
        heading: "Built for Both Domestic Japanese Firms and Cross-Border Vendors",
        body: "Whether you are a Tokyo freelancer or an overseas SaaS/agency billing a Japanese corporation, DocCraftly generates crisp A4 PDFs accepted by Japanese bookkeeping teams.",
      },
    ],
    specificFaqs: [
      {
        question: "How is the Japan Qualified Invoice registration number formatted?",
        answer: "It starts with an uppercase letter T followed by exactly 13 numeric digits (for example, T1234567890123).",
      },
      {
        question: "Can I include both 8% and 10% items on one invoice?",
        answer: "Yes. Set each line item's tax rate to 8% or 10% and DocCraftly automatically separates the taxable base and consumption tax for each rate.",
      },
      {
        question: "Can I switch between a Qualified Invoice (請求書) and Receipt (領収書)?",
        answer: "Yes. Toggle the document type between Qualified Invoice and Ryoshusho Receipt directly inside the Japan Invoice tab.",
      },
      {
        question: "Does this support JPY currency?",
        answer: "Yes. JPY is pre-selected by default, and you can also bill in USD or EUR if needed.",
      },
    ],
    preset: {
      mode: "japan-invoice",
      japanDocType: "invoice",
      japanRegNumber: "T8010401092837",
      docTitle: "QUALIFIED INVOICE (TEKIKAKU SEIKYUSHO)",
      invoiceNumber: "JP-2026-0412",
      currency: "JPY",
      sellerName: "Kurokawa Digital Systems KK",
      sellerAddress: "1-2-3 Shibuya, Shibuya-ku",
      sellerCity: "Tokyo",
      sellerPostal: "150-0002",
      sellerCountry: "JP",
      buyerName: "Sakura Commerce Co., Ltd.",
      buyerAddress: "4-5-6 Umeda, Kita-ku",
      buyerCity: "Osaka",
      buyerPostal: "530-0001",
      buyerCountry: "JP",
      items: [
        { id: "jp-1", description: "Cloud Infrastructure Consulting (10% Standard)", quantity: 1, unitCode: "C62", unitPrice: 180000, taxRate: 10 },
        { id: "jp-2", description: "Client Workshop Refreshments (8% Reduced *)", quantity: 10, unitCode: "C62", unitPrice: 1500, taxRate: 8 },
      ],
    },
  },
  {
    slug: "japan-ryoshusho-receipt-generator",
    mode: "japan-invoice",
    category: "Japan Invoice",
    region: "Japan",
    standard: "適格簡易請求書 · 領収書",
    badge: "Ryoshusho PDF",
    keyword: "Japan Ryoshusho Receipt Generator (領収書)",
    subKeywords: ["適格領収書 PDF", "インボイス対応 領収書", "消費税 8% 10% 領収書"],
    title: "Japan Ryoshusho Receipt Generator (インボイス対応 領収書 PDF) | DocCraftly",
    metaDescription:
      "Generate Japanese Qualified Receipts (Ryoshusho / 領収書) with T+13-digit registration number validation and 8%/10% consumption tax breakdown in PDF.",
    h1: "Japan Ryoshusho Receipt Generator (領収書) — Qualified Tax Receipt",
    lead: "Issue compliant Japanese Ryoshusho payment receipts featuring T+13-digit NTA registration validation, 8%/10% tax breakdown, and crisp A4 PDF export.",
    specificChecklist: [
      "Formatted as a Qualified Simplified Receipt (適格簡易請求書 / 領収書)",
      "Verifies T + 13-digit registration number in real time",
      "Itemizes 8% reduced and 10% standard consumption tax clearly",
      "Records receipt number, payment date, recipient name, and purpose note",
      "Instant browser PDF generation without software installation",
    ],
    specificSections: [
      {
        heading: "Why Japanese Expense Claims Require Qualified Ryoshusho Receipts",
        body: "Under Japan's Invoice System, corporate expense reimbursements require receipts showing the vendor's T + 13-digit registration number and exact consumption tax per rate. DocCraftly builds compliant Ryoshusho PDFs in seconds.",
      },
      {
        heading: "Clear 8% and 10% Tax Rate Breakdown for Bookkeepers",
        body: "Avoid back-and-forth with finance teams by separating reduced-rate items from standard 10% services directly on the receipt summary.",
      },
      {
        heading: "Instant Re-Use for Consultants, Retailers, and Event Organizers",
        body: "Save recurring vendor details in your browser or R2 library to issue numbered Ryoshusho receipts immediately upon payment confirmation.",
      },
      {
        heading: "Paperless PDF Archiving Aligned with Electronic Bookkeeping",
        body: "Clean, high-contrast A4 PDFs make digital storage and expense-management OCR imports fast and accurate.",
      },
    ],
    specificFaqs: [
      {
        question: "What is the difference between Seikyusho and Ryoshusho?",
        answer: "Seikyusho is a bill requesting payment; Ryoshusho is an official receipt confirming payment has already been received.",
      },
      {
        question: "Does a Ryoshusho need a T+13 registration number?",
        answer: "Yes, if you are a registered Qualified Invoice Issuer and your customer needs to claim input consumption tax credits.",
      },
      {
        question: "Can I add a purpose line (Tadashigaki)?",
        answer: "Yes. Enter the payment purpose in the Notes field so it prints clearly on the receipt.",
      },
      {
        question: "Is electronic PDF issuance exempt from Japanese revenue stamps (Inshi)?",
        answer: "Under Japanese stamp tax rules, purely electronic PDF receipts are generally not subject to physical paper revenue stamps; consult your tax advisor for your specific case.",
      },
    ],
    preset: {
      mode: "japan-invoice",
      japanDocType: "receipt",
      japanRegNumber: "T8010401092837",
      docTitle: "OFFICIAL RECEIPT (RYOSHUSHO)",
      invoiceNumber: "RC-JP-2026-098",
      currency: "JPY",
      notes: "Received in full for professional advisory services.",
      items: [
        { id: "jpr-1", description: "Advisory Session & Technical Audit (10%)", quantity: 1, unitCode: "C62", unitPrice: 55000, taxRate: 10 },
      ],
    },
  },
  {
    slug: "commercial-invoice-export-pdf",
    mode: "commercial-export",
    category: "Export & Trade",
    region: "International Customs",
    standard: "Incoterms 2020 · HS Codes",
    badge: "Customs Ready",
    keyword: "Commercial Invoice Export PDF Generator",
    subKeywords: ["customs commercial invoice", "HS code invoice", "FOB CIF DDP export invoice"],
    title: "Commercial Invoice Export PDF Generator (HS Codes & Incoterms) | DocCraftly",
    metaDescription:
      "Create international customs Commercial Invoices with HS tariff codes, Incoterms (FOB/CIF/DDP/EXW), gross/net weights, carton counts, and multi-currency totals.",
    h1: "Commercial Invoice Export PDF Generator — HS Codes & Incoterms 2020",
    lead: "Build customs-ready international Commercial Invoices featuring 6–10 digit HS codes, Incoterms 2020, country of origin, port routing, and gross/net weight totals.",
    specificChecklist: [
      "Captures 6–10 digit Harmonized System (HS) tariff code per line item",
      "Supports Incoterms 2020 (FOB, CIF, DDP, EXW, DAP) and Port of Loading/Discharge",
      "Sums total carton count, net weight (kg), and gross weight (kg) automatically",
      "Supports USD, EUR, GBP, JPY, and multi-currency customs valuation",
      "Clean A4 PDF formatted for DHL, FedEx, UPS, and ocean freight brokers",
    ],
    specificSections: [
      {
        heading: "Prevent Customs Holds with Complete HS Codes and Valuation",
        body: "Missing HS codes, vague item descriptions, or mismatched declared values are the top causes of border delays. DocCraftly structures every customs field clearly so freight forwarders and customs officers clear shipments faster.",
      },
      {
        heading: "Incoterms 2020 and Port-to-Port Routing Clarity",
        body: "Select FOB, CIF, DDP, EXW, or DAP and specify Port of Loading, Port of Discharge, and Country of Origin directly in the export header.",
      },
      {
        heading: "Automatic Net Weight, Gross Weight, and Carton Totals",
        body: "Enter per-line net weight, gross weight, and carton quantities once—DocCraftly computes shipment-wide totals automatically to match your airway bill or bill of lading.",
      },
      {
        heading: "Pair with a Matching Export Packing List in One Click",
        body: "Use the exact same line items and weight figures to issue both your Commercial Invoice and Export Packing List without re-typing SKU data.",
      },
    ],
    specificFaqs: [
      {
        question: "What Incoterms are supported?",
        answer: "DocCraftly supports FOB, CIF, DDP, EXW, and DAP out of the box, printed prominently in the Export & Customs header box.",
      },
      {
        question: "Should export commercial invoices charge domestic VAT?",
        answer: "Export shipments outside your customs territory are typically zero-rated (0% tax). Set item tax rates to 0% for standard international exports.",
      },
      {
        question: "Can I enter 8-digit or 10-digit HS/HTS tariff codes?",
        answer: "Yes. The HS Code field accepts 6-digit global HS codes as well as 8-digit EU CN or 10-digit US HTS codes.",
      },
      {
        question: "Is this accepted by DHL, FedEx, and UPS customs clearance?",
        answer: "Yes. It includes exporter, importer, HS codes, country of origin, weights, currency, and Incoterms required by international couriers.",
      },
    ],
    preset: {
      mode: "commercial-export",
      docTitle: "COMMERCIAL INVOICE",
      invoiceNumber: "CI-2026-7741",
      currency: "USD",
      incoterm: "FOB",
      portOfLoading: "Hamburg, DE",
      portOfDischarge: "Newark, US",
      countryOfOrigin: "DE",
      items: [
        { id: "ex-1", description: "Precision CNC Aluminum Enclosure", quantity: 40, unitCode: "C62", unitPrice: 68, taxRate: 0, hsCode: "7616.99", netWeightKg: 80, grossWeightKg: 88, cartons: 4 },
        { id: "ex-2", description: "Industrial Sensor Module Assembly", quantity: 25, unitCode: "C62", unitPrice: 112, taxRate: 0, hsCode: "9031.80", netWeightKg: 18.5, grossWeightKg: 22, cartons: 2 },
      ],
    },
  },
  {
    slug: "export-packing-list-generator",
    mode: "commercial-export",
    category: "Export & Trade",
    region: "International Freight",
    standard: "Freight & Customs",
    badge: "Weights & Cartons",
    keyword: "Export Packing List Generator",
    subKeywords: ["shipping packing list PDF", "gross net weight packing list", "export carton manifest"],
    title: "Export Packing List Generator (Gross/Net Weight & Cartons PDF) | DocCraftly",
    metaDescription:
      "Create accurate Export Packing Lists with HS codes, carton counts, net and gross weights in kg, Incoterms, and port routing for air and ocean freight.",
    h1: "Export Packing List Generator — Cartons, HS Codes & Weight Manifest",
    lead: "Generate warehouse-ready Export Packing Lists with automatic carton counts, net/gross weight reconciliation, HS codes, and port-to-port routing.",
    specificChecklist: [
      "Calculates total cartons, net weight (kg), and gross weight (kg) automatically",
      "Lists HS tariff code alongside each packed SKU",
      "Displays Incoterm, Country of Origin, Port of Loading, and Port of Discharge",
      "Aligns document number and party details with your Commercial Invoice",
      "Exports crisp A4 PDF ready for freight forwarders and warehouse staff",
    ],
    specificSections: [
      {
        heading: "Why Freight Forwarders Require a Dedicated Export Packing List",
        body: "Carriers and destination customs use the Packing List to verify physical cargo count, container weight limits, and inspection manifests without ambiguity.",
      },
      {
        heading: "Zero-Error Weight and Carton Aggregation",
        body: "Enter net weight, gross weight, and carton counts on each line item. DocCraftly totals every shipment metric automatically so your Packing List matches your Bill of Lading.",
      },
      {
        heading: "Consistent Exporter and Consignee Metadata",
        body: "Keep shipper, consignee, and customs port details synchronized across both your Commercial Invoice and Packing List.",
      },
      {
        heading: "Fast Browser Workflow for Logistics Coordinators",
        body: "Draft, verify, and download clean shipping documents in seconds without fragile spreadsheet macros.",
      },
    ],
    specificFaqs: [
      {
        question: "What is the difference between Net Weight and Gross Weight?",
        answer: "Net weight is the weight of the goods alone; gross weight includes inner packaging, cartons, and pallets.",
      },
      {
        question: "Do I need HS codes on a packing list?",
        answer: "Including HS codes on the packing list helps customs brokers cross-reference items quickly against the Commercial Invoice.",
      },
      {
        question: "Can I use this for both air freight and LCL/FCL ocean shipments?",
        answer: "Yes. Specify the relevant airport or seaport in the Port of Loading and Port of Discharge fields.",
      },
      {
        question: "Can I archive packing lists in R2 cloud storage?",
        answer: "Yes. Signed-in users can save packing lists and re-download PDFs anytime from the Library.",
      },
    ],
    preset: {
      mode: "commercial-export",
      docTitle: "EXPORT PACKING LIST",
      invoiceNumber: "PL-2026-7741",
      currency: "USD",
      incoterm: "CIF",
      portOfLoading: "Rotterdam, NL",
      portOfDischarge: "Los Angeles, US",
      countryOfOrigin: "NL",
    },
  },
  {
    slug: "proforma-invoice-template",
    mode: "commercial-export",
    category: "Export & Trade",
    region: "Global B2B",
    standard: "Pre-Shipment Quote",
    badge: "B2B & Trade",
    keyword: "Proforma Invoice Template Generator",
    subKeywords: ["proforma invoice PDF", "export quotation invoice", "advance payment proforma"],
    title: "Proforma Invoice Template Generator (Export & B2B PDF) | DocCraftly",
    metaDescription:
      "Generate professional Proforma Invoices for advance payments, letters of credit, and customs pre-clearance with Incoterms, HS codes, and bank wire details.",
    h1: "Proforma Invoice Template Generator — Pre-Shipment & Deposit Billing",
    lead: "Issue structured Proforma Invoices for buyer approval, advance deposits, letters of credit, and import license applications with complete trade metadata.",
    specificChecklist: [
      "Clearly titled PROFORMA INVOICE to distinguish from final tax invoices",
      "Includes Incoterms, HS codes, shipping weights, and estimated delivery ports",
      "Displays complete IBAN/BIC bank transfer details for deposit settlement",
      "Calculates multi-currency totals cleanly without accounting errors",
      "Exports clean A4 PDF ready for buyer procurement approval",
    ],
    specificSections: [
      {
        heading: "When to Issue a Proforma Invoice Before Final Billing",
        body: "Use a Proforma Invoice when international buyers need a formal cost commitment to open a Letter of Credit, arrange a wire deposit, or secure an import permit prior to shipment.",
      },
      {
        heading: "Include Exact Incoterms and Customs Classification Upfront",
        body: "Listing HS codes, Incoterms, and estimated gross weights early eliminates surprises when converting the quote into a final Commercial Invoice.",
      },
      {
        heading: "Clear Deposit and Bank Wire Instructions",
        body: "Display your IBAN, BIC, currency, and payment reference prominently so treasury teams can initiate advance transfers without follow-up emails.",
      },
      {
        heading: "Convert to a Final Invoice in Seconds",
        body: "Once the shipment is confirmed, update the title and document number to generate your final Commercial or EN 16931 invoice.",
      },
    ],
    specificFaqs: [
      {
        question: "Is a Proforma Invoice a legally binding VAT invoice?",
        answer: "No. A Proforma Invoice is a preliminary billing document and quotation used before goods are shipped or services delivered.",
      },
      {
        question: "Can buyers use a Proforma Invoice for wire deposits?",
        answer: "Yes. Many corporate treasury departments require a formal Proforma Invoice to release 30%–50% advance deposits.",
      },
      {
        question: "Does it support USD, EUR, and GBP?",
        answer: "Yes. Choose any ISO 4217 currency code in the workbench header.",
      },
      {
        question: "Can I add validity terms in the notes?",
        answer: "Yes. Add quote expiration dates or deposit percentages in the Notes section.",
      },
    ],
    preset: {
      mode: "commercial-export",
      docTitle: "PROFORMA INVOICE",
      invoiceNumber: "PF-2026-3092",
      currency: "USD",
      incoterm: "EXW",
      notes: "Proforma valid for 30 days. 50% advance deposit required to start production.",
    },
  },
  {
    slug: "freelance-invoice-generator",
    mode: "eu-einvoice",
    category: "Global VAT",
    region: "Global & EU",
    standard: "Freelance · EN 16931 Ready",
    badge: "Solo & Consultants",
    keyword: "Freelance Invoice Generator",
    subKeywords: ["independent contractor invoice PDF", "hourly freelance bill", "freelancer invoice template"],
    title: "Freelance Invoice Generator (Clean PDF + Optional EU E-Invoice) | DocCraftly",
    metaDescription:
      "Create clean freelance invoices with hourly or fixed-fee line items, tax rates, payment due dates, and bank details. Supports EU EN 16931 XML & GiroCode QR.",
    h1: "Freelance Invoice Generator — Fast Client Billing & E-Invoice Ready",
    lead: "Bill clients cleanly for hourly retainers, design sprints, or software milestones with automatic tax math, payment terms, and optional EU e-invoice XML.",
    specificChecklist: [
      "Supports hourly (HUR), daily (DAY), and fixed-fee (C62) line items",
      "Calculates subtotals, VAT/sales tax, and net payable automatically",
      "Includes payment due date, IBAN/bank reference, and client PO number",
      "Optional § 19 UStG exemption or EU VAT reverse charge toggle",
      "Generates clean client-ready A4 PDF with optional ZUGFeRD XML",
    ],
    specificSections: [
      {
        heading: "Built for Independent Designers, Developers, and Writers",
        body: "Stop fighting misaligned word-processor tables every month. Enter your hours or milestone fees, and DocCraftly produces a crisp Nordic-styled invoice that procurement teams process quickly.",
      },
      {
        heading: "Bill Domestic and Cross-Border Clients Effortlessly",
        body: "Switch currencies between EUR, USD, GBP, and JPY, apply local VAT, or toggle B2B Reverse Charge when invoicing international corporate clients.",
      },
      {
        heading: "Get Paid Faster with Clear Payment References and SEPA QR",
        body: "Every freelance invoice highlights your due date, bank coordinates, and payment reference—plus a scannable GiroCode QR for European clients.",
      },
      {
        heading: "One-Time Credits Instead of Monthly Accounting Subscriptions",
        body: "Solo freelancers shouldn't pay $25/month just to send five invoices. Use free drafts to verify totals and pay once for credits that never expire.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I bill both hourly work and fixed project fees on one invoice?",
        answer: "Yes. Mix hourly quantities and fixed-price milestone lines freely in the line-item table.",
      },
      {
        question: "What if I am not registered for VAT?",
        answer: "Set tax rates to 0% or enable the small-business VAT exemption toggle so zero tax is added.",
      },
      {
        question: "Can I add my client's Purchase Order number?",
        answer: "Yes. Enter it in the Buyer Reference field so it appears prominently in the top metadata block.",
      },
      {
        question: "Can I try it free before paying?",
        answer: "Yes. Preview live math, run pre-flight validation, and download watermarked draft PDFs free with zero signup. Permanent one-time credit packs start at $19 for 25 clean exports (no free signup credits or recurring fees).",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "FREELANCE INVOICE",
      invoiceNumber: "FL-2026-019",
      currency: "EUR",
      items: [
        { id: "fl-1", description: "Frontend Architecture & UI Engineering", quantity: 32, unitCode: "HUR", unitPrice: 95, taxRate: 19 },
        { id: "fl-2", description: "Performance Audit & Core Web Vitals Tuning", quantity: 1, unitCode: "C62", unitPrice: 650, taxRate: 19 },
      ],
    },
  },
  {
    slug: "contractor-timesheet-invoice",
    mode: "eu-einvoice",
    category: "Global VAT",
    region: "Global B2B",
    standard: "Hourly & Milestone Billing",
    badge: "Time & Materials",
    keyword: "Contractor Timesheet Invoice Generator",
    subKeywords: ["hourly contractor bill PDF", "time and materials invoice", "consulting hours invoice"],
    title: "Contractor Timesheet Invoice Generator (Hourly T&M PDF) | DocCraftly",
    metaDescription:
      "Create itemized contractor timesheet invoices with weekly hours, hourly rates, PO references, and automated tax calculation in PDF and EN 16931 XML.",
    h1: "Contractor Timesheet Invoice Generator — Itemized Hourly Billing",
    lead: "Turn weekly sprint logs and billable hours into crisp, procurement-ready contractor invoices with PO references and automated tax totals.",
    specificChecklist: [
      "Itemizes billable hours per sprint, week, or project workstream",
      "Displays Buyer Reference / PO Number clearly for enterprise AP teams",
      "Supports multi-rate hourly billing across different roles or tasks",
      "Automatic subtotal, tax, and grand total verification",
      "Exports clean A4 PDF plus optional EN 16931 XML for EU enterprises",
    ],
    specificSections: [
      {
        heading: "Structured Time-and-Materials Billing Enterprise AP Teams Love",
        body: "Enterprise accounts payable departments reject vague lump-sum invoices. Breaking your bill into weekly or task-level hour entries speeds up manager sign-off and payment release.",
      },
      {
        heading: "PO Number and Cost-Center Reference Support",
        body: "Place the client's Purchase Order or project code in the Buyer Reference field so automated ERP matching approves your invoice without manual holds.",
      },
      {
        heading: "Support for Multi-Rate Engineering and Advisory Work",
        body: "Bill standard development hours, weekend emergency support, or fixed deliverables at separate rates on the same document.",
      },
      {
        heading: "Archive Monthly Contractor Invoices in One Library",
        body: "Save each billing cycle to your DocCraftly library for quick year-end tax preparation and client audit requests.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I enter decimal hours like 12.5 hours?",
        answer: "Yes. The quantity field supports decimal values and computes exact two-decimal totals.",
      },
      {
        question: "How do I show the billing period?",
        answer: "Include the date range in the line item descriptions or in the invoice Notes field.",
      },
      {
        question: "Does it work for US, UK, and EU contractors?",
        answer: "Yes. Choose USD, GBP, EUR, or any 3-letter currency code and adjust the tax rate to match your jurisdiction.",
      },
      {
        question: "Can I export both PDF and XML for EU corporate clients?",
        answer: "Yes. EU E-Invoice mode automatically embeds factur-x.xml inside the PDF/A-3.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "CONTRACTOR TIMESHEET INVOICE",
      invoiceNumber: "CT-2026-W49",
      currency: "USD",
      items: [
        { id: "ct-1", description: "Week 48 Backend API Delivery (Nov 23-29)", quantity: 38.5, unitCode: "HUR", unitPrice: 110, taxRate: 0 },
        { id: "ct-2", description: "Week 49 Database Migration & QA (Nov 30-Dec 6)", quantity: 40, unitCode: "HUR", unitPrice: 110, taxRate: 0 },
      ],
    },
  },
  {
    slug: "credit-note-gutschrift-maker",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "EU & Global",
    standard: "Credit Note · Gutschrift",
    badge: "Refund & Adjustment",
    keyword: "Credit Note & Gutschrift Generator",
    subKeywords: ["invoice credit memo PDF", "German Gutschrift Stornorechnung", "VAT adjustment credit note"],
    title: "Credit Note & Gutschrift Generator (PDF + EN 16931 XML) | DocCraftly",
    metaDescription:
      "Create compliant Credit Notes (Gutschrift / Stornorechnung / Avoir) referencing original invoice numbers with accurate VAT adjustments in PDF and XML.",
    h1: "Credit Note & Gutschrift Generator — Invoice Corrections & Refunds",
    lead: "Issue formal Credit Notes, German Stornorechnungen, or French Avoirs to correct overbilling, process returns, or adjust VAT cleanly for accounting audits.",
    specificChecklist: [
      "Clearly labeled CREDIT NOTE / GUTSCHRIFT with unique credit note number",
      "References original invoice number in Buyer Reference and Notes",
      "Recalculates net credit and matching VAT adjustment automatically",
      "Compliant with EU bookkeeping rules prohibiting silent invoice deletion",
      "Exports clean A4 PDF plus structured XML archive",
    ],
    specificSections: [
      {
        heading: "Why You Must Issue a Credit Note Instead of Deleting an Invoice",
        body: "Tax authorities across the EU, UK, and Japan prohibit deleting finalized invoices. A numbered Credit Note (Gutschrift / Stornorechnung) creates an auditable paper trail that reverses or reduces the original charge and VAT liability.",
      },
      {
        heading: "Reference Original Invoice Numbers Clearly",
        body: "Enter the original invoice number in the Buyer Reference and Notes fields so both your accountant and your customer's ledger reconcile the adjustment immediately.",
      },
      {
        heading: "Accurate VAT Reversal Matching Original Tax Rates",
        body: "Apply the exact tax percentage used on the original invoice (such as 19%, 20%, or 10%) so input and output VAT adjustments balance cleanly.",
      },
      {
        heading: "Fast Issuance for Partial Discounts or Full Cancellations",
        body: "Adjust a single line item or reverse an entire invoice in seconds and archive the PDF alongside your original billing records.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I use negative amounts for a credit note?",
        answer: "Yes. You can enter negative unit prices or keep positive credit values clearly labeled under CREDIT NOTE per your accountant's preference.",
      },
      {
        question: "Does a German Stornorechnung require its own sequential number?",
        answer: "Yes. Every credit note or cancellation invoice must carry its own unique document number and reference the original invoice.",
      },
      {
        question: "Can I use this for French Avoir or Spanish Factura Rectificativa?",
        answer: "Yes. Customize the document title to AVOIR or FACTURA RECTIFICATIVA and adjust the VAT rate accordingly.",
      },
      {
        question: "Are credit notes saved to my document library?",
        answer: "Yes, when you click Save to Cloud Library while signed in.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      documentType: "credit-note",
      docTitle: "CREDIT NOTE / GUTSCHRIFT",
      invoiceNumber: "CN-2026-0048",
      buyerReference: "Ref Original Invoice DC-2026-1042",
      currency: "EUR",
      notes: "Credit adjustment referencing original invoice DC-2026-1042.",
      items: [
        { id: "cn-1", description: "Credit Adjustment — Returned Hardware License", quantity: 1, unitCode: "C62", unitPrice: -480, taxRate: 19 },
      ],
    },
  },
  {
    slug: "purchase-order-generator",
    mode: "commercial-export",
    category: "Export & Trade",
    region: "Global Procurement",
    standard: "B2B Purchase Order",
    badge: "Procurement",
    keyword: "Purchase Order Generator PDF",
    subKeywords: ["B2B purchase order template", "vendor PO PDF maker", "procurement order form"],
    title: "Purchase Order (PO) Generator PDF — Free B2B Procurement Form | DocCraftly",
    metaDescription:
      "Create structured B2B Purchase Orders with itemized SKU pricing, delivery terms, Incoterms, and tax estimates in clean A4 PDF format.",
    h1: "Purchase Order (PO) Generator — Structured B2B Procurement PDF",
    lead: "Issue formal Purchase Orders to suppliers with unique PO numbers, agreed unit prices, delivery terms, and itemized quantities to lock in procurement budgets.",
    specificChecklist: [
      "Unique PO number, issue date, and required delivery date",
      "Itemized quantities, unit pricing, and optional HS/SKU codes",
      "Specifies Incoterms and destination port or warehouse address",
      "Automatic subtotal and total commitment calculation",
      "Clean A4 PDF ready for supplier acceptance and ERP matching",
    ],
    specificSections: [
      {
        heading: "Control Spend Before Supplier Invoices Arrive",
        body: "Issuing formal Purchase Orders establishes an exact record of approved quantities and unit prices, enabling effortless three-way matching when vendor invoices and delivery notes arrive.",
      },
      {
        heading: "Built for Both Domestic Vendors and Overseas Factories",
        body: "Include Incoterms, destination ports, and carton expectations directly on the PO so overseas manufacturers ship under agreed trade terms.",
      },
      {
        heading: "Consistent Numbering for Accounts Payable Matching",
        body: "Your vendor can copy the PO number straight into their invoice Buyer Reference (BT-10) field for streamlined payment approval.",
      },
      {
        heading: "Instant PDF Creation Without Enterprise ERP Complexity",
        body: "Small operations and growing e-commerce brands can issue crisp, standardized Purchase Orders directly in the browser.",
      },
    ],
    specificFaqs: [
      {
        question: "Who issues a Purchase Order — the buyer or the seller?",
        answer: "The buyer issues a Purchase Order to authorize a supplier to deliver specific goods or services at agreed prices.",
      },
      {
        question: "Can I include delivery deadlines and special instructions?",
        answer: "Yes. Use the Due Date field for the required delivery date and the Notes field for packing or inspection instructions.",
      },
      {
        question: "Does it support multi-currency supplier orders?",
        answer: "Yes. Set USD, EUR, GBP, JPY, or any ISO currency code.",
      },
      {
        question: "Can I export clean unwatermarked PO PDFs?",
        answer: "Yes — download free watermarked drafts anytime or unlock clean print-ready files with any permanent one-time pack from $19.",
      },
    ],
    preset: {
      mode: "commercial-export",
      docTitle: "PURCHASE ORDER",
      invoiceNumber: "PO-2026-5520",
      currency: "USD",
      incoterm: "DDP",
      notes: "Please confirm receipt of this PO within 48 hours and quote PO-2026-5520 on all invoices.",
    },
  },
  {
    slug: "delivery-note-lieferschein",
    mode: "commercial-export",
    category: "Export & Trade",
    region: "EU & Global",
    standard: "Delivery Note · Lieferschein",
    badge: "Dispatch Proof",
    keyword: "Delivery Note & Lieferschein Generator",
    subKeywords: ["Lieferschein PDF erstellen", "dispatch note template", "proof of delivery manifest"],
    title: "Delivery Note & Lieferschein Generator PDF | DocCraftly",
    metaDescription:
      "Generate professional Delivery Notes (Lieferschein / Bon de Livraison) with itemized quantities, carton counts, gross/net weights, and order references.",
    h1: "Delivery Note & Lieferschein Generator — Proof of Dispatch PDF",
    lead: "Accompany every physical shipment with a crisp Delivery Note or German Lieferschein detailing delivered quantities, carton counts, and gross/net weights.",
    specificChecklist: [
      "Records Delivery Note number, dispatch date, and customer PO reference",
      "Lists exact quantities, cartons, and net/gross weight per SKU",
      "Clean shipper and recipient address blocks for warehouse receiving",
      "Matches German Lieferschein and French Bon de Livraison conventions",
      "Exports print-ready A4 PDF for inclusion inside shipping cartons",
    ],
    specificSections: [
      {
        heading: "Streamline Warehouse Receiving and Three-Way Matching",
        body: "A clear Lieferschein lets receiving clerks verify delivered carton counts and weights at the loading dock before signing off for accounts payable.",
      },
      {
        heading: "Accurate Weight and Package Manifest per Line Item",
        body: "Track net weight, gross weight, and carton quantities per SKU so partial deliveries and multi-box consignments remain transparent.",
      },
      {
        heading: "Link Directly to Customer Purchase Orders",
        body: "Display the buyer's PO reference in the document header to accelerate warehouse check-in and invoice approval.",
      },
      {
        heading: "Print or Email Clean PDFs Immediately",
        body: "Download a crisp A4 Delivery Note to include with your carrier pouch or send ahead to the buyer's logistics desk.",
      },
    ],
    specificFaqs: [
      {
        question: "Should a Delivery Note show prices?",
        answer: "Many logistics teams set unit prices to 0.00 on warehouse delivery notes while keeping quantities, weights, and carton counts visible.",
      },
      {
        question: "Can I use this as a German Lieferschein?",
        answer: "Yes. It is pre-titled DELIVERY NOTE / LIEFERSCHEIN and formatted for standard A4 paper.",
      },
      {
        question: "Are carton and weight totals calculated automatically?",
        answer: "Yes. Total cartons, net kg, and gross kg are summed automatically in the header summary.",
      },
      {
        question: "Can I save delivery notes in the cloud library?",
        answer: "Yes. Signed-in accounts can archive delivery notes in Cloudflare R2.",
      },
    ],
    preset: {
      mode: "commercial-export",
      docTitle: "DELIVERY NOTE / LIEFERSCHEIN",
      invoiceNumber: "DN-2026-8834",
      currency: "EUR",
      incoterm: "DAP",
      notes: "Goods inspected prior to dispatch. Please report any transit damage within 48 hours.",
    },
  },
  {
    slug: "sales-receipt-generator",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "Global",
    standard: "Official Payment Receipt",
    badge: "Instant Receipt",
    keyword: "Sales Receipt Generator PDF",
    subKeywords: ["payment receipt PDF maker", "cash receipt template", "itemized sales receipt"],
    title: "Sales Receipt Generator PDF — Itemized Payment Confirmation | DocCraftly",
    metaDescription:
      "Create itemized Sales Receipts and payment confirmations in PDF with tax breakdown, receipt numbers, and seller contact details directly in your browser.",
    h1: "Sales Receipt Generator — Itemized Payment Confirmation PDF",
    lead: "Generate clean, numbered Sales Receipts confirming full payment for retail purchases, services, workshops, or B2B deposits.",
    specificChecklist: [
      "Unique receipt number, payment date, and itemized line breakdown",
      "Automatic subtotal, tax calculation, and total paid confirmation",
      "Includes seller contact information and buyer details",
      "Supports EUR, USD, GBP, JPY, BRL, and other currencies",
      "Exports print-ready and email-ready A4 PDF instantly",
    ],
    specificSections: [
      {
        heading: "Professional Payment Proof for Customers and Expense Reports",
        body: "Whether you sell equipment, run training workshops, or collect service fees on site, an itemized PDF receipt gives buyers immediate documentation for accounting and warranty records.",
      },
      {
        heading: "Automatic Tax Calculation and Clear Paid Total",
        body: "Enter quantities, unit prices, and applicable tax percentages—DocCraftly calculates the exact net, tax, and paid grand total without manual math.",
      },
      {
        heading: "Clean Layout Engineered for Mobile and Desktop",
        body: "Create and share receipts right from a smartphone after completing a job or transaction.",
      },
      {
        heading: "Zero Subscription Overhead",
        body: "Use free drafts anytime or unlock crisp unwatermarked receipts with one-time credit packs.",
      },
    ],
    specificFaqs: [
      {
        question: "When should I send a sales receipt instead of an invoice?",
        answer: "Send a sales receipt when the customer has already paid in full at the time of sale; send an invoice when payment is due later.",
      },
      {
        question: "Can I add the payment method (card, cash, bank transfer)?",
        answer: "Yes. Enter the payment method and transaction ID in the Notes field.",
      },
      {
        question: "Does it calculate sales tax or VAT automatically?",
        answer: "Yes. Specify any tax percentage per item or set 0% for tax-exempt sales.",
      },
      {
        question: "Can I re-download past receipts?",
        answer: "Yes. Save any receipt to your DocCraftly library to re-download the PDF anytime.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "receipt",
      docTitle: "OFFICIAL SALES RECEIPT",
      invoiceNumber: "SR-2026-4410",
      currency: "USD",
      notes: "Paid in full via Bank Transfer. Thank you for your business.",
      items: [
        { id: "sr-1", description: "On-Site Equipment Calibration Service", quantity: 1, unitCode: "C62", unitPrice: 320, taxRate: 8 },
      ],
    },
  },
  {
    slug: "rent-receipt-generator",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "Global",
    standard: "Tenant Rent Receipt",
    badge: "Landlord & Tenant",
    keyword: "Rent Receipt Generator PDF",
    subKeywords: ["monthly rent receipt PDF", "landlord payment receipt", "tenant rent proof"],
    title: "Rent Receipt Generator PDF — Monthly Landlord & Tenant Receipt | DocCraftly",
    metaDescription:
      "Create official monthly Rent Receipts in PDF with property address, rental period, base rent, utilities breakdown, and landlord payment confirmation.",
    h1: "Rent Receipt Generator — Official Monthly Landlord & Tenant PDF",
    lead: "Issue clean monthly Rent Receipts documenting base rent, utility charges, rental period, and payment confirmation for tenants, landlords, and tax deductions.",
    specificChecklist: [
      "Records landlord name, tenant name, and leased property address",
      "Separates base rent, utility prepayments, and parking fees clearly",
      "Displays unique receipt number, payment date, and rental month",
      "Supports zero-VAT residential leases or commercial VAT leases",
      "Generates crisp A4 PDF suitable for rental history and tax filings",
    ],
    specificSections: [
      {
        heading: "Clear Monthly Rent Records for Both Landlords and Tenants",
        body: "Consistent numbered rent receipts protect landlords during audits and give tenants official proof of housing payments for tax deductions, visa applications, or employer housing stipends.",
      },
      {
        heading: "Itemize Base Rent, Utilities, and Parking Separately",
        body: "Add separate line items for monthly base rent, water/heating prepayments, and garage fees so total received funds are transparent.",
      },
      {
        heading: "Support for Residential (0% Tax) and Commercial Leases",
        body: "Keep tax at 0% for standard residential leases, or apply commercial property VAT when billing business tenants.",
      },
      {
        heading: "Fast Monthly Re-Issuance from Your Library",
        body: "Save your tenant's template once and update only the receipt number and rental month each billing cycle.",
      },
    ],
    specificFaqs: [
      {
        question: "Where should I put the rental property address and month?",
        answer: "Enter the rental property address in the Buyer/Tenant address block and note the rental period in the line item description and Notes.",
      },
      {
        question: "Can I include a security deposit receipt?",
        answer: "Yes. Add a line item labeled Security Deposit and note the lease start date in the Notes field.",
      },
      {
        question: "Does it work for EUR, USD, GBP, and CAD?",
        answer: "Yes. Choose any 3-letter currency code in the header.",
      },
      {
        question: "Is my tenant data kept private?",
        answer: "Yes. PDFs are built locally in your browser unless you choose to save them to your private library.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "receipt",
      docTitle: "MONTHLY RENT RECEIPT",
      invoiceNumber: "RR-2026-12",
      currency: "USD",
      notes: "Rent received in full for December 2026 lease period.",
      items: [
        { id: "rr-1", description: "Monthly Residential Rent — Apt 4B (Dec 2026)", quantity: 1, unitCode: "C62", unitPrice: 1850, taxRate: 0 },
        { id: "rr-2", description: "Reserved Parking Space #12", quantity: 1, unitCode: "C62", unitPrice: 120, taxRate: 0 },
      ],
    },
  },
  {
    slug: "german-lohnabrechnung-payslip",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "Germany",
    standard: "Lohnabrechnung · Gehaltsabrechnung",
    badge: "Gross-to-Net",
    keyword: "German Lohnabrechnung Payslip Generator",
    subKeywords: ["Gehaltsabrechnung PDF Vorlage", "Brutto Netto Abrechnung", "German payslip template"],
    title: "German Lohnabrechnung Payslip Generator (Brutto-Netto PDF) | DocCraftly",
    metaDescription:
      "Create structured German Lohnabrechnung / Gehaltsabrechnung payslip statements with gross earnings, itemized tax and social security deductions, and net pay in PDF.",
    h1: "German Lohnabrechnung Payslip Generator — Gross-to-Net Statement",
    lead: "Generate crisp German Gehaltsabrechnung payslips displaying gross salary components, Lohnsteuer, social insurance deductions, and net bank payout.",
    specificChecklist: [
      "Records employer details, employee ID, and payroll period (Abrechnungsmonat)",
      "Itemizes base salary, bonuses, and allowances in gross earnings",
      "Deducts Lohnsteuer, Renten-, Kranken-, Pflege-, and Arbeitslosenversicherung",
      "Calculates exact Net Payable (Auszahlungsbetrag) automatically",
      "Exports clean A4 PDF ready for employee distribution",
    ],
    specificSections: [
      {
        heading: "Clear Brutto-to-Netto Breakdown for Employees",
        body: "A transparent Lohnabrechnung separates gross salary lines from statutory payroll deductions so employees can immediately verify their net transfer amount.",
      },
      {
        heading: "Customizable Statutory Deduction Lines",
        body: "Add or adjust individual deduction items—Lohnsteuer, Solidaritätszuschlag, Kirchensteuer, and social security contributions—and watch Net Pay recalculate live.",
      },
      {
        heading: "Payroll Period and Employee Reference Tracking",
        body: "Include Employee ID, Pay Period (YYYY-MM), and IBAN payout reference directly in the statement header.",
      },
      {
        heading: "Local Browser Generation for Maximum Payroll Confidentiality",
        body: "Sensitive salary figures stay on your device during PDF creation unless you explicitly save to your authenticated cloud library.",
      },
    ],
    specificFaqs: [
      {
        question: "Does DocCraftly calculate statutory German tax classes automatically?",
        answer: "DocCraftly provides flexible deduction lines so you can enter exact Lohnsteuer and social insurance amounts from your payroll schedule or tax advisor.",
      },
      {
        question: "Can I add bonuses or travel allowances?",
        answer: "Yes. Add additional earnings rows in the line items table and they are automatically summed into Gross Pay.",
      },
      {
        question: "How is Net Pay computed?",
        answer: "Net Pay equals Gross Earnings minus the sum of all itemized Deductions.",
      },
      {
        question: "Is the PDF formatted for standard German A4 printing?",
        answer: "Yes. Every payslip exports on crisp A4 dimensions with high-contrast slate typography.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "payslip",
      docTitle: "LOHN- UND GEHALTSABRECHNUNG",
      invoiceNumber: "PAY-DE-2026-12",
      currency: "EUR",
      employeeId: "MA-1042",
      payPeriod: "2026-12",
      items: [
        { id: "lp-1", description: "Grundgehalt (Base Monthly Salary)", quantity: 1, unitCode: "C62", unitPrice: 4800, taxRate: 0 },
        { id: "lp-2", description: "Fahrtkostenzuschuss (Commute Allowance)", quantity: 1, unitCode: "C62", unitPrice: 150, taxRate: 0 },
      ],
      deductions: [
        { id: "d-1", label: "Lohnsteuer (Income Tax)", amount: 785 },
        { id: "d-2", label: "Kranken- & Pflegeversicherung", amount: 462 },
        { id: "d-3", label: "Renten- & Arbeitslosenversicherung", amount: 518 },
      ],
    },
  },
  {
    slug: "japan-kyuyo-meisai-payslip",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "Japan",
    standard: "給与明細 · Kyuyo Meisai",
    badge: "Japan Payroll",
    keyword: "Japan Kyuyo Meisai Payslip Generator (給与明細)",
    subKeywords: ["給与明細書 PDF 作成", "Japanese payslip template", "social insurance deductions JPY"],
    title: "Japan Kyuyo Meisai Payslip Generator (給与明細 PDF) | DocCraftly",
    metaDescription:
      "Generate Japanese Kyuyo Meisai (給与明細) payslip PDFs in JPY with base pay, commute allowance, health/pension insurance, income tax deductions, and net payout.",
    h1: "Japan Kyuyo Meisai Payslip Generator (給与明細) — JPY Payroll PDF",
    lead: "Create clean Japanese monthly salary statements showing base salary, allowances, social insurance and withholding tax deductions, and net JPY payout.",
    specificChecklist: [
      "Pre-configured in JPY with Pay Period and Employee ID tracking",
      "Separates Base Salary, Overtime, and Commute Allowance earnings",
      "Itemizes Health Insurance, Welfare Pension, Employment Insurance, and Withholding Tax",
      "Automatically computes Net Take-Home Pay (差引支給額)",
      "Generates crisp A4 PDF locally in your browser",
    ],
    specificSections: [
      {
        heading: "Standardized Structure for Japanese Monthly Salary Statements",
        body: "Japanese employees expect clear separation between Shikyu (earnings) and Kojo (deductions). DocCraftly organizes every salary line and statutory withholding into a clean A4 layout.",
      },
      {
        heading: "Flexible Allowance and Social Insurance Deduction Rows",
        body: "Add commute stipends, overtime pay, resident tax (Juminzei), or income tax withholding (Shotokuzei) and see net take-home pay update immediately.",
      },
      {
        heading: "Ideal for Startups, Branch Offices, and Bilingual HR Teams",
        body: "Produce clear English/Romanized Japanese payslips accepted by Japanese banks, rental agencies, and international staff.",
      },
      {
        heading: "Private Client-Side PDF Generation",
        body: "Payroll statements are generated directly in your browser without exposing employee compensation to third-party servers.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I enter deductions in Japanese Yen (JPY)?",
        answer: "Yes. Set currency to JPY and enter exact Yen amounts for each earnings and deduction row.",
      },
      {
        question: "Can I add Resident Tax (Juminzei) as a deduction?",
        answer: "Yes. Click Add Deduction in the workbench and label it Resident Tax (Juminzei).",
      },
      {
        question: "Does it show Employee ID and Pay Period?",
        answer: "Yes. Both Employee ID and Pay Period appear cleanly in the payslip header.",
      },
      {
        question: "Are payslips watermarked when exported with credits?",
        answer: "No. Credit exports produce clean, unwatermarked PDFs ready for employee records.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "payslip",
      docTitle: "SALARY STATEMENT (KYUYO MEISAI)",
      invoiceNumber: "PAY-JP-2026-12",
      currency: "JPY",
      employeeId: "JP-0188",
      payPeriod: "2026-12",
      items: [
        { id: "jpp-1", description: "Base Monthly Salary (Kihonkyu)", quantity: 1, unitCode: "C62", unitPrice: 380000, taxRate: 0 },
        { id: "jpp-2", description: "Commute Allowance (Tsukin Teate)", quantity: 1, unitCode: "C62", unitPrice: 15000, taxRate: 0 },
      ],
      deductions: [
        { id: "jpd-1", label: "Health & Welfare Pension (Shakai Hoken)", amount: 54800 },
        { id: "jpd-2", label: "Withholding Income Tax (Shotokuzei)", amount: 12400 },
        { id: "jpd-3", label: "Resident Tax (Juminzei)", amount: 18500 },
      ],
    },
  },
  {
    slug: "uk-vat-invoice-template",
    mode: "regional-tax",
    category: "Global VAT",
    region: "United Kingdom",
    standard: "HMRC VAT Invoice",
    badge: "20% / 5% / 0% VAT",
    keyword: "UK VAT Invoice Template Generator",
    subKeywords: ["HMRC VAT invoice PDF", "UK 20% VAT invoice maker", "GBP business invoice"],
    title: "UK VAT Invoice Template Generator (HMRC 20% VAT PDF) | DocCraftly",
    metaDescription:
      "Create HMRC-compliant UK VAT invoices in GBP with 20% standard, 5% reduced, and 0% zero-rated VAT breakdowns, UK VAT number, and clean PDF export.",
    h1: "UK VAT Invoice Template Generator — HMRC 20% VAT & GBP Billing",
    lead: "Generate HMRC-ready UK VAT invoices in GBP featuring your GB VAT registration number, mixed 20%/5%/0% VAT rate summaries, and crisp A4 PDF export.",
    specificChecklist: [
      "Displays UK GB VAT registration number, unique invoice number, and tax point date",
      "Supports 20% standard, 5% reduced, and 0% zero-rated UK VAT items",
      "Computes net amount, VAT per rate, and gross GBP payable automatically",
      "Includes UK sort-code/IBAN payment details and client PO reference",
      "Exports clean A4 PDF aligned with Making Tax Digital (MTD) record keeping",
    ],
    specificSections: [
      {
        heading: "All HMRC Mandatory VAT Invoice Requirements Covered",
        body: "HMRC requires full VAT invoices to state a unique sequential number, supplier name and address, GB VAT registration number, tax point date, customer details, itemized net prices, VAT rates, and total VAT charged.",
      },
      {
        heading: "Automatic 20%, 5%, and 0% UK VAT Rate Breakdown",
        body: "Combine standard-rated 20% services with zero-rated or reduced-rate goods on a single invoice while maintaining crystal-clear VAT summary totals.",
      },
      {
        heading: "Seamless Cross-Border UK-to-EU Billing",
        body: "Billing an EU corporate client from the UK? Switch currency to EUR and toggle Reverse Charge or 0% export VAT in one click.",
      },
      {
        heading: "Clean Digital Records for Making Tax Digital",
        body: "Export structured PDFs and archive them in your library for effortless quarterly VAT return reconciliation.",
      },
    ],
    specificFaqs: [
      {
        question: "How should I format my UK VAT number?",
        answer: "Enter your 9-digit HMRC VAT number prefixed with GB (for example, GB123456789) in the Seller VAT ID field.",
      },
      {
        question: "Can I mix 20% and 0% VAT lines on one UK invoice?",
        answer: "Yes. Set each item's VAT rate individually and DocCraftly separates the net basis and VAT total per rate.",
      },
      {
        question: "Is GBP supported natively?",
        answer: "Yes. GBP is pre-selected on this template.",
      },
      {
        question: "Can I add UK Sort Code and Account Number?",
        answer: "Yes. Enter your Sort Code and Account Number in the Bank Name or Notes field alongside or in place of IBAN.",
      },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "HMRC UK VAT INVOICE",
      taxLabel: "VAT",
      docTitle: "VAT INVOICE",
      invoiceNumber: "UK-2026-0745",
      currency: "GBP",
      buyerReference: "PO-UK-2026-0745",
      sellerName: "Thames Advisory Systems Ltd",
      sellerAddress: "14 Bishopsgate, EC2N 4BQ",
      sellerCity: "London",
      sellerPostal: "EC2N 4BQ",
      sellerCountry: "GB",
      sellerVatId: "GB349182746",
      sellerEmail: "accounts@thames-advisory.example",
      buyerName: "Midlands Industrial Group plc",
      buyerAddress: "45 Colmore Row",
      buyerCity: "Birmingham",
      buyerPostal: "B3 2BS",
      buyerCountry: "GB",
      buyerVatId: "GB918273645",
      iban: "Sort Code 20-32-53 · Acct 84910234",
      bic: "BUKBGB22",
      bankName: "Barclays Bank UK PLC",
      paymentNote: "UK-2026-0745",
      items: [
        { id: "uk-1", description: "Technical Architecture & Advisory (20% VAT)", quantity: 4, unitCode: "DAY", unitPrice: 750, taxRate: 20 },
      ],
      notes: "UK HMRC VAT Invoice (20% standard VAT). Payment via Faster Payments / BACS within 14 days.",
    },
  },
  {
    slug: "spain-factura-verifactu-template",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "Spain",
    standard: "Factura · IVA 21% · EN 16931",
    badge: "Spain 2026–2027",
    keyword: "Spain Factura VeriFactu Template",
    subKeywords: ["factura IVA 21% PDF", "factura electronica Espana", "NIF CIF factura generator"],
    title: "Spain Factura & VeriFactu Ready Template (IVA 21% + EN 16931) | DocCraftly",
    metaDescription:
      "Create Spanish Facturas with NIF/CIF identifiers, 21%/10%/4% IVA breakdown, SEPA GiroCode QR, and EN 16931 XML ready for Spain's B2B e-invoicing transition.",
    h1: "Spain Factura Template — IVA 21% & EN 16931 E-Invoice Generator",
    lead: "Build compliant Spanish B2B Facturas with NIF/CIF tax IDs, automatic 21%, 10%, and 4% IVA splits, and embedded EN 16931 CII XML.",
    specificChecklist: [
      "Captures Spanish NIF / CIF / ES-VAT identifiers for issuer and recipient",
      "Supports 21% general, 10% reduced, and 4% super-reduced Spanish IVA",
      "Embeds EN 16931 CII XML inside PDF/A-3 for European B2B compatibility",
      "Generates scannable EPC SEPA QR for instant EUR transfers",
      "Clean sequential numbering for Spanish fiscal archiving",
    ],
    specificSections: [
      {
        heading: "Preparing for Spain's Ley Crea y Crece & VeriFactu Era",
        body: "Spanish businesses and autónomos are transitioning toward structured electronic invoicing and tamper-evident billing records. Using standardized EN 16931 PDF/A-3 invoices ensures clean digital workflows with both Spanish and EU corporate buyers.",
      },
      {
        heading: "Accurate Multi-Rate Spanish IVA Calculation",
        body: "Assign 21%, 10%, 4%, or 0% intra-EU reverse charge per line item with automatic base imponible and cuota de IVA totals.",
      },
      {
        heading: "Structured NIF/CIF Metadata and Sequential Series",
        body: "Keep issuer and buyer NIF/CIF identifiers, addresses, and invoice series numbers cleanly formatted in the header.",
      },
      {
        heading: "Instant Local Validation Before Dispatch",
        body: "Verify all EN 16931 fields and VAT arithmetic inside DocCraftly before sending your Factura to clients or accountants.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I include Spanish NIF or CIF numbers?",
        answer: "Yes. Enter your NIF/CIF (or ES-prefixed intra-EU VAT ID) in the Seller and Buyer VAT ID fields.",
      },
      {
        question: "Does it support 21%, 10%, and 4% IVA on the same invoice?",
        answer: "Yes. Every line item can carry its own IVA percentage and is grouped cleanly in the tax summary.",
      },
      {
        question: "Can I invoice EU clients outside Spain with 0% IVA?",
        answer: "Yes. Enable the VAT Reverse Charge toggle for intra-community B2B services.",
      },
      {
        question: "Is SEPA GiroCode QR included?",
        answer: "Yes, whenever you provide a Spanish ES IBAN in the payment section.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "FACTURA",
      invoiceNumber: "ES-2026-0512",
      currency: "EUR",
      sellerCountry: "ES",
      buyerCountry: "ES",
      sellerVatId: "ESB87654321",
      buyerVatId: "ESA12345678",
      iban: "ES9121000418450200051332",
      bic: "CAIXESBBXXX",
      items: [
        { id: "es-1", description: "Desarrollo de Software & Integracion API (21% IVA)", quantity: 1, unitCode: "C62", unitPrice: 2400, taxRate: 21 },
      ],
    },
  },
  {
    slug: "brazil-recibo-pagamento-pdf",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "Brazil & Lusophone",
    standard: "Recibo de Pagamento",
    badge: "BRL & EUR Ready",
    keyword: "Brazil Recibo de Pagamento PDF",
    subKeywords: ["recibo de pagamento simples PDF", "recibo prestacao de servicos", "CPF CNPJ recibo"],
    title: "Brazil Recibo de Pagamento PDF Generator (CPF/CNPJ & BRL) | DocCraftly",
    metaDescription:
      "Create clean Brazilian Recibos de Pagamento in PDF with BRL currency, CPF/CNPJ tax fields, itemized service descriptions, and instant download.",
    h1: "Brazil Recibo de Pagamento PDF — Service & Payment Receipt Maker",
    lead: "Generate professional Brazilian Recibos de Pagamento in BRL with CPF/CNPJ identification, itemized service breakdowns, and instant browser PDF export.",
    specificChecklist: [
      "Pre-configured in BRL with CPF / CNPJ identification fields",
      "Itemizes services or goods received with clear total confirmation",
      "Records receipt number, issue date, and payment confirmation notes",
      "Clean high-contrast A4 layout ready for WhatsApp, email, or printing",
      "Zero registration required for instant calculation and draft export",
    ],
    specificSections: [
      {
        heading: "Fast, Verifiable Payment Proof for Freelancers and Small Businesses",
        body: "Brazilian service providers, consultants, and landlords rely on clear Recibos de Pagamento to document PIX transfers, bank deposits, and cash settlements.",
      },
      {
        heading: "Include CPF or CNPJ Clearly in Header Blocks",
        body: "Enter issuer and payer CPF or CNPJ identifiers in the Tax ID fields so both parties have complete accounting documentation.",
      },
      {
        heading: "Note PIX Transaction IDs and Payment Terms",
        body: "Record PIX keys, E2E transaction IDs, or installment numbers in the Notes field for dispute-free recordkeeping.",
      },
      {
        heading: "Mobile-Friendly Generation on Any Device",
        body: "Create and download a crisp Recibo PDF directly from your phone immediately after receiving payment.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I use Brazilian Real (BRL) currency?",
        answer: "Yes. BRL is pre-selected on this template.",
      },
      {
        question: "Where do I enter CPF or CNPJ?",
        answer: "Enter the issuer's CPF/CNPJ in the Seller Tax ID field and the payer's CPF/CNPJ in the Buyer Tax ID field.",
      },
      {
        question: "Can I record a PIX payment confirmation?",
        answer: "Yes. Add the PIX payment date and reference ID in the Notes field.",
      },
      {
        question: "Does it require a monthly subscription?",
        answer: "No. DocCraftly offers free drafts and one-time credit packs that never expire.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "receipt",
      docTitle: "RECIBO DE PAGAMENTO",
      invoiceNumber: "REC-BR-2026-104",
      currency: "BRL",
      sellerCountry: "BR",
      buyerCountry: "BR",
      sellerVatId: "CNPJ 12.345.678/0001-90",
      notes: "Recebemos a importancia acima via PIX referente aos servicos descritos.",
      items: [
        { id: "br-1", description: "Consultoria Tecnica & Manutencao de Sistemas", quantity: 1, unitCode: "C62", unitPrice: 3500, taxRate: 0 },
      ],
    },
  },
  {
    slug: "construction-progress-invoice",
    mode: "eu-einvoice",
    category: "Global VAT",
    region: "EU & Global",
    standard: "Abschlagsrechnung · AIA Progress",
    badge: "Milestone Billing",
    keyword: "Construction Progress Invoice Generator",
    subKeywords: ["Abschlagsrechnung PDF", "construction milestone bill", "trade contractor invoice"],
    title: "Construction Progress Invoice Generator (Milestone & Abschlagsrechnung) | DocCraftly",
    metaDescription:
      "Create itemized Construction Progress Invoices and German Abschlagsrechnungen with labor/material splits, project references, and VAT or reverse charge.",
    h1: "Construction Progress Invoice Generator — Milestone & Trade Billing",
    lead: "Bill construction phases, site materials, and trade labor cleanly with project references, VAT or construction reverse-charge rules, and PDF/A-3 export.",
    specificChecklist: [
      "Separates site labor, materials, and completed milestone percentages",
      "Displays Project / Site Reference clearly in Buyer Reference (BT-10)",
      "Supports standard VAT or B2B construction reverse charge (§ 13b UStG)",
      "Calculates phase subtotals and tax breakdown accurately",
      "Exports clean A4 PDF plus EN 16931 XML for corporate general contractors",
    ],
    specificSections: [
      {
        heading: "Structured Phase Billing for General Contractors and Subcontractors",
        body: "Construction projects span months and multiple draw requests. Clear milestone invoices detailing phase completion, materials, and labor reduce payment disputes and keep cash flow steady.",
      },
      {
        heading: "Support for Construction Reverse Charge Rules",
        body: "When billing VAT-registered general contractors under domestic construction reverse-charge rules, toggle Reverse Charge to apply 0% VAT with the statutory clause.",
      },
      {
        heading: "Reference Site Codes and Contract Numbers Clearly",
        body: "Enter the project ID or draw number in the Buyer Reference field so project managers approve payment draws rapidly.",
      },
      {
        heading: "Mobile-Ready for Site Supervisors",
        body: "Create and review progress invoices right from a tablet or smartphone on the job site.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I use this for German Abschlagsrechnungen?",
        answer: "Yes. Title the document ABSCHLAGSRECHNUNG and specify the milestone number in the line items and Notes.",
      },
      {
        question: "Does it support reverse charge for construction subcontractors?",
        answer: "Yes. Enable the VAT Reverse Charge toggle to set 0% VAT and include the reverse-charge notice.",
      },
      {
        question: "Can I separate labor and materials for tax deduction clarity?",
        answer: "Yes. List labor hours and material deliveries on separate rows.",
      },
      {
        question: "Is EN 16931 XML included for EU commercial builders?",
        answer: "Yes. Every EU E-Invoice export embeds factur-x.xml inside the PDF/A-3.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "PROGRESS INVOICE (PHASE 2)",
      invoiceNumber: "CP-2026-204",
      buyerReference: "SITE-BER-09 / DRAW #2",
      currency: "EUR",
      items: [
        { id: "cp-1", description: "Phase 2 Electrical Rough-In Labor (60% Complete)", quantity: 48, unitCode: "HUR", unitPrice: 82, taxRate: 19 },
        { id: "cp-2", description: "Conduit, Distribution Panel & Cabling Materials", quantity: 1, unitCode: "C62", unitPrice: 2150, taxRate: 19 },
      ],
    },
  },
  {
    slug: "consulting-retainer-invoice",
    mode: "eu-einvoice",
    category: "Global VAT",
    region: "Global B2B",
    standard: "Monthly Retainer · EN 16931",
    badge: "Advisory & Agencies",
    keyword: "Consulting Retainer Invoice Generator",
    subKeywords: ["monthly retainer invoice PDF", "agency retainer billing", "advisory fee invoice"],
    title: "Consulting Retainer Invoice Generator (Monthly Advisory PDF) | DocCraftly",
    metaDescription:
      "Generate executive Consulting Retainer Invoices for management, legal, marketing, and engineering retainers with PO references, VAT, and EN 16931 XML.",
    h1: "Consulting Retainer Invoice Generator — Monthly Advisory Billing",
    lead: "Send crisp, executive-grade monthly retainer invoices for advisory, legal, agency, or fractional leadership engagements with clear scope and payment terms.",
    specificChecklist: [
      "Clearly itemizes monthly retainer fee plus any out-of-scope hours",
      "Displays engagement code and client PO number prominently",
      "Supports domestic VAT, 0% export services, or EU reverse charge",
      "Includes SEPA GiroCode QR and bank wire coordinates",
      "Exports clean A4 PDF/A-3 with optional EN 16931 XML",
    ],
    specificSections: [
      {
        heading: "Executive Polish for Fractional Leaders and Advisory Firms",
        body: "Your invoice reflects your advisory brand. DocCraftly's Nordic Ledger Cobalt typography and structured ledger tables give corporate finance teams a clean, authoritative document.",
      },
      {
        heading: "Combine Base Retainers with Overage Hours Cleanly",
        body: "List your fixed monthly retainer on line one and any approved additional hours or pass-through expenses on subsequent rows.",
      },
      {
        heading: "Zero Friction with Corporate Procurement Portals",
        body: "Including Buyer Reference (BT-10) and embedded EN 16931 XML ensures enterprise clients in Europe can ingest your retainer bill automatically.",
      },
      {
        heading: "Re-Use Retainer Templates Month After Month",
        body: "Archive your monthly retainer in DocCraftly's library so next month's invoice takes under 20 seconds.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I bill quarterly or annual retainers?",
        answer: "Yes. Adjust the description and billing period dates to match monthly, quarterly, or annual schedules.",
      },
      {
        question: "How do I bill cross-border US-to-EU or EU-to-US consulting?",
        answer: "Select the agreed currency and enable Reverse Charge or 0% tax as appropriate for your cross-border tax rules.",
      },
      {
        question: "Can I add wire transfer instructions for USD?",
        answer: "Yes. Enter SWIFT/BIC and routing details in the Bank Name and Notes fields.",
      },
      {
        question: "Do credits expire if I only bill a few retainer clients per month?",
        answer: "Never. One-time credit packs stay in your account permanently.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "CONSULTING RETAINER INVOICE",
      invoiceNumber: "CR-2026-1201",
      currency: "EUR",
      items: [
        { id: "cr-1", description: "Monthly Fractional CTO Advisory Retainer (Dec 2026)", quantity: 1, unitCode: "C62", unitPrice: 4500, taxRate: 19 },
      ],
    },
  },
  {
    slug: "saas-b2b-vat-reverse-charge",
    mode: "eu-einvoice",
    category: "EU E-Invoice",
    region: "Cross-Border EU B2B",
    standard: "EU VAT Art. 196 · Category AE",
    badge: "Reverse Charge AE",
    keyword: "SaaS B2B VAT Reverse Charge Invoice",
    subKeywords: ["intra-EU B2B reverse charge invoice", "EU VAT Art 196 XML", "cross-border SaaS invoice"],
    title: "SaaS B2B VAT Reverse Charge Invoice Generator (EU Art. 196 + XML) | DocCraftly",
    metaDescription:
      "Create cross-border EU B2B SaaS and digital service invoices with 0% VAT Reverse Charge (Category AE), both VAT IDs, and compliant EN 16931 CII XML.",
    h1: "SaaS B2B VAT Reverse Charge Invoice — EU Art. 196 & Category AE",
    lead: "Generate compliant cross-border EU B2B invoices for SaaS, agencies, and digital services with 0% VAT Reverse Charge, mandatory VAT IDs, and EN 16931 Category AE XML.",
    specificChecklist: [
      "Locks VAT to 0% and prints EU VAT Directive Art. 196 Reverse Charge notice",
      "Sets EN 16931 XML Tax CategoryCode to AE (VAT Reverse Charge)",
      "Requires and highlights both Seller and Buyer EU VAT registration IDs",
      "Embeds factur-x.xml inside PDF/A-3 for automated EU ERP ingestion",
      "Includes SEPA IBAN/BIC and EPC GiroCode QR for fast EUR settlement",
    ],
    specificSections: [
      {
        heading: "How Intra-EU B2B VAT Reverse Charge Works",
        body: "When a VAT-registered business in one EU member state supplies SaaS or digital services to a VAT-registered business in another member state, VAT liability shifts to the buyer under EU VAT Directive Article 196. Both VAT IDs and the explicit Reverse Charge clause must appear on the invoice.",
      },
      {
        heading: "Proper EN 16931 CategoryCode AE in Embedded XML",
        body: "Many generic tools output CategoryCode Z or E by mistake, causing EU accounting imports to fail. DocCraftly explicitly sets CategoryCode AE and the official ExemptionReason in the CII XML.",
      },
      {
        heading: "Built for Cross-Border SaaS Founders, Agencies, and B2B Vendors",
        body: "Bill annual enterprise licenses, API usage, or international retainers across Germany, France, Netherlands, Ireland, and Spain with zero tax-code guesswork.",
      },
      {
        heading: "Verify Reverse Charge XML Instantly",
        body: "Inspect your generated XML in DocCraftly's validator to confirm both VAT IDs, 0.00 tax total, and matching net/gross totals before emailing the client.",
      },
    ],
    specificFaqs: [
      {
        question: "What XML tax category code is used for EU Reverse Charge?",
        answer: "DocCraftly writes UNCL5305 CategoryCode 'AE' (VAT Reverse Charge) with RateApplicablePercent 0.00 and the EU Art. 196 ExemptionReason.",
      },
      {
        question: "Do I need the buyer's EU VAT ID for Reverse Charge?",
        answer: "Yes. Both seller and buyer valid EU VAT registration numbers are mandatory to apply intra-community B2B reverse charge.",
      },
      {
        question: "Can I use this for annual SaaS enterprise wire invoices?",
        answer: "Yes. Enterprise buyers often require a formal reverse-charge PDF/A-3 invoice to pay annual subscriptions via SEPA wire.",
      },
      {
        question: "Can I switch back to domestic VAT on the same workbench?",
        answer: "Yes. Simply uncheck the Reverse Charge toggle to restore standard VAT rates.",
      },
    ],
    preset: {
      mode: "eu-einvoice",
      euProfile: "zugferd",
      docTitle: "B2B REVERSE CHARGE INVOICE",
      invoiceNumber: "RC-EU-2026-0615",
      reverseCharge: true,
      currency: "EUR",
      sellerCountry: "NL",
      sellerVatId: "NL854321987B01",
      buyerCountry: "DE",
      buyerVatId: "DE314789021",
      items: [
        { id: "rc-1", description: "Enterprise SaaS Platform Annual License (2027)", quantity: 1, unitCode: "C62", unitPrice: 3600, taxRate: 0 },
      ],
    },
  },
  {
    slug: "us-pay-stub-generator-tax-calculator",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "United States (US)",
    standard: "US Payroll · Federal/FICA/Medicare",
    badge: "US Payroll · Gross-to-Net",
    keyword: "US pay stub generator",
    subKeywords: ["online paystub maker with deductions", "employee earnings statement PDF", "self-employed pay stub template"],
    title: "US Pay Stub Generator Online — Gross-to-Net Earnings Statement PDF",
    metaDescription: "Generate clean US pay stubs (earnings statements) locally in your browser with gross wages, federal/state tax withholding, Social Security (6.2%), Medicare (1.45%), and instant net pay PDF.",
    h1: "US Pay Stub Generator — Instant Gross-to-Net Earnings Statement",
    lead: "Create accurate US employee and contractor earnings statements with itemized gross wages, Federal/State withholding, FICA Social Security and Medicare deductions, and instant net-pay calculation — 100% browser-local.",
    specificChecklist: [
      "Itemizes regular hours, overtime, bonuses, and pre/post-tax payroll deductions",
      "Supports Federal Income Tax, State Tax, Social Security (6.2%), and Medicare (1.45%) lines",
      "Displays pay period dates, employee ID, employer address, and verified Net Pay",
      "100% browser-local PDF export — payroll data never leaves your device",
    ],
    specificSections: [
      {
        heading: "Why Small Employers and Self-Employed Founders Need Clean US Pay Stubs",
        body: "Most US states require employers to provide an itemized written or electronic wage statement on every payday showing gross pay, itemized tax withholdings, and net take-home pay. Independent contractors and S-Corp owners also need clean earnings records for bookkeeping and year-end W-2/1099 reconciliation.",
      },
      {
        heading: "Zero-Upload Browser Privacy for Sensitive Payroll Figures",
        body: "Pay stubs contain employee names, pay rates, and withholding figures. DocCraftly computes every line locally in your browser and exports a print-ready PDF without storing sensitive payroll data on third-party servers.",
      },
    ],
    specificFaqs: [
      {
        question: "Does this US pay stub generator calculate net pay automatically?",
        answer: "Yes. Enter gross earnings and each withholding line (Federal, State, FICA, Medicare, 401k) and DocCraftly automatically reconciles gross-to-net pay.",
      },
      {
        question: "Can I add custom deductions like health insurance or 401(k)?",
        answer: "Yes. Add or rename any deduction line item inside the workbench before exporting your clean PDF.",
      },
      {
        question: "Does DocCraftly file Form W-2 or Form 941 with the IRS?",
        answer: "No. DocCraftly generates formatted earnings statement PDFs from your payroll figures; IRS payroll tax filings must be submitted via your CPA or payroll provider.",
      },
      {
        question: "Is my payroll information uploaded to a server?",
        answer: "No. All calculations and PDF rendering happen locally in your browser.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "payslip",
      docTitle: "EARNINGS STATEMENT / PAY STUB",
      invoiceNumber: "PAY-US-2026-1201",
      currency: "USD",
      sellerName: "Summit Craft Digital LLC",
      sellerAddress: "410 Congress Ave, Suite 900",
      sellerCity: "Austin",
      sellerPostal: "78701",
      sellerCountry: "US",
      sellerVatId: "EIN 84-2910456",
      buyerName: "Jordan Ellis",
      buyerAddress: "2214 S Lamar Blvd",
      buyerCity: "Austin",
      buyerPostal: "78704",
      buyerCountry: "US",
      employeeId: "EMP-1084",
      payPeriod: "2026-11-16 to 2026-11-30",
      deductions: [
        { id: "us-fed", label: "Federal Income Tax Withholding", amount: 512.4 },
        { id: "us-ss", label: "FICA Social Security (6.2%)", amount: 210.8 },
        { id: "us-med", label: "FICA Medicare (1.45%)", amount: 49.3 },
      ],
      items: [
        { id: "us-pay-1", description: "Regular Salary / Bi-Weekly Hours (80 hrs)", quantity: 80, unitCode: "HUR", unitPrice: 42.5, taxRate: 0 },
      ],
      notes: "Direct deposit settled via ACH. Retain for annual W-2 reconciliation.",
    },
  },
  {
    slug: "hotel-restaurant-itemized-receipt-maker",
    mode: "receipt-payslip",
    category: "Receipts & Payroll",
    region: "Global · Business Travel & Hospitality",
    standard: "Expense Report · Itemized Folio & Tax Receipt",
    badge: "Travel & Hospitality · Itemized PDF",
    keyword: "itemized hotel and restaurant receipt generator",
    subKeywords: ["business travel expense receipt PDF", "restaurant itemized receipt maker", "corporate reimbursement folio template"],
    title: "Hotel & Restaurant Itemized Receipt Maker — Expense Report PDF",
    metaDescription: "Create clean itemized hotel, restaurant, and business travel expense receipts in PDF with room/meal line items, local occupancy or sales tax split, payment method, and instant totals.",
    h1: "Hotel & Restaurant Itemized Receipt Maker — Clean Expense PDF",
    lead: "Generate audit-ready itemized hospitality, dining, and business travel receipts with separated room/meal charges, sales/VAT tax lines, and payment confirmation — built for corporate expense reports and small hospitality venues.",
    specificChecklist: [
      "Separates room nights, meals, gratuities, and local sales tax / VAT rates cleanly",
      "Includes merchant name, tax ID, receipt number, date, and card/cash settlement note",
      "Formats cleanly for Expensify, SAP Concur, Ramp, and corporate AP reimbursement",
      "Supports USD, EUR, GBP, CAD, AUD, and JPY with instant browser-local PDF export",
    ],
    specificSections: [
      {
        heading: "Why Finance Teams Require Itemized Hospitality Receipts",
        body: "Corporate expense policies and tax authorities reject summary credit-card slips that hide alcohol, local occupancy taxes, or per-diem meal splits. An itemized receipt shows every line item, applicable tax rate, and settled grand total.",
      },
      {
        heading: "Built for Boutique Hotels, Cafés, Caterers, and Expense Documentation",
        body: "Whether you operate a guesthouse issuing guest folios or a catering business delivering paid-in-full meal receipts, DocCraftly generates crisp A4/Letter PDF receipts locally with zero monthly software fees.",
      },
    ],
    specificFaqs: [
      {
        question: "Can I separate food, beverages, and local sales tax or VAT?",
        answer: "Yes. Add separate line items with individual tax percentages (e.g., 8.25% sales tax, 10% hospitality VAT, or 0% tip) and DocCraftly automatically calculates the per-rate tax breakdown.",
      },
      {
        question: "Is this accepted by corporate expense software like Concur or Expensify?",
        answer: "Yes. The exported PDF contains clean selectable text for merchant, date, itemized charges, tax, and total so OCR expense tools read it accurately.",
      },
      {
        question: "Can I change the currency to EUR, GBP, or CAD?",
        answer: "Yes. Switch the currency code in one click to match any domestic or international travel expense.",
      },
      {
        question: "Are my receipts stored on DocCraftly servers?",
        answer: "No. PDF generation runs 100% locally in your browser unless you explicitly save a copy to your private library.",
      },
    ],
    preset: {
      mode: "receipt-payslip",
      payslipMode: "receipt",
      docTitle: "ITEMIZED HOSPITALITY RECEIPT",
      invoiceNumber: "RCP-2026-4418",
      currency: "USD",
      sellerName: "Harborview Bistro & Boutique Inn",
      sellerAddress: "184 Embarcadero Way",
      sellerCity: "San Francisco",
      sellerPostal: "94105",
      sellerCountry: "US",
      sellerVatId: "TAX ID 94-3812044",
      buyerName: "Client Dining & Business Travel Folio",
      buyerAddress: "Corporate Expense Reimbursement",
      buyerCity: "San Francisco",
      buyerPostal: "94105",
      buyerCountry: "US",
      deductions: [],
      items: [
        { id: "hr-1", description: "Deluxe King Room — 2 Nights (Check-in Dec 08)", quantity: 2, unitCode: "DAY", unitPrice: 215, taxRate: 14 },
        { id: "hr-2", description: "Client Business Dinner — Tasting Menu (2 Guests)", quantity: 2, unitCode: "C62", unitPrice: 68, taxRate: 8.625 },
      ],
      notes: "Paid in full via Corporate Visa ending 4821. Thank you for your stay.",
    },
  },
  {
    slug: "australia-gst-tax-invoice-abn",
    mode: "regional-tax",
    category: "Global VAT",
    region: "Australia (AU) — ATO GST",
    standard: "ATO Tax Invoice · ABN 11-Digit · 10% GST",
    badge: "AU · ATO 10% GST & ABN",
    keyword: "Australia GST tax invoice generator",
    subKeywords: ["ATO compliant tax invoice ABN", "Australian 10% GST invoice PDF", "freelance ABN invoice template Australia"],
    title: "Australia GST Tax Invoice Generator — ATO 10% GST & ABN PDF",
    metaDescription: "Create ATO-compliant Australian Tax Invoices with 11-digit ABN, 10% GST calculation, AUD currency, BSB/Account bank details, and instant browser-local PDF export.",
    h1: "Australia GST Tax Invoice Generator — ATO Compliant ABN & 10% GST",
    lead: "Generate Australian Taxation Office (ATO) compliant Tax Invoices in AUD with your 11-digit ABN, automatic 10% GST breakdown (or 0% GST-free export), and BSB/Account settlement instructions.",
    specificChecklist: [
      "Displays prominent 'TAX INVOICE' header required by the ATO for sales over AUD $82.50",
      "Validates 11-digit Australian Business Number (ABN) and separates 10% GST vs 0% GST-free lines",
      "Formats totals in AUD with exact subtotal, 10% GST amount, and GST-inclusive total",
      "Includes BSB + Account Number / PayID payment reference for fast Australian settlement",
    ],
    specificSections: [
      {
        heading: "ATO Mandatory Fields for Australian Tax Invoices (Under & Over $1,000)",
        body: "Under ATO GST rules, a valid Australian Tax Invoice must clearly state 'Tax Invoice', the seller's identity and 11-digit ABN, issue date, brief description and quantity of items, and the exact 10% GST payable. For invoices of AUD $1,000 or more, the buyer's identity or ABN must also appear.",
      },
      {
        heading: "Built for Australian Sole Traders, Agencies, and Tradies",
        body: "Switch effortlessly between 10% taxable domestic services and 0% GST-free exports for overseas clients, then export a clean AUD PDF ready for Xero, MYOB, or QuickBooks Australia.",
      },
    ],
    specificFaqs: [
      {
        question: "When must an Australian business issue a formal Tax Invoice?",
        answer: "If you are registered for GST (mandatory at $75,000+ turnover) and make a taxable sale over $82.50 (including GST), you must provide a Tax Invoice within 28 days of request.",
      },
      {
        question: "Does this support 0% GST for non-GST-registered ABN sole traders?",
        answer: "Yes. Set the line tax rate to 0% (or toggle Small Business Exempt) and change the document title to 'INVOICE' if you are not registered for GST.",
      },
      {
        question: "Can I put my Australian BSB and Account Number on the invoice?",
        answer: "Yes. Enter your BSB and Account Number in the bank payment block and PayID reference in the payment note.",
      },
      {
        question: "How long must I keep Australian tax invoices for the ATO?",
        answer: "The ATO requires businesses to retain tax invoices and financial records for at least 5 years.",
      },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "ATO 10% GST · ABN",
      taxLabel: "GST",
      docTitle: "TAX INVOICE",
      invoiceNumber: "INV-AU-2026-0812",
      currency: "AUD",
      buyerReference: "PO-AU-2026-0812",
      sellerName: "Southern Cross Digital Pty Ltd",
      sellerAddress: "Level 12, 180 George Street",
      sellerCity: "Sydney NSW",
      sellerPostal: "2000",
      sellerCountry: "AU",
      sellerVatId: "ABN 51 824 753 556",
      sellerEmail: "accounts@southerncross.example",
      buyerName: "Melbourne Retail Group Pty Ltd",
      buyerAddress: "300 Collins Street",
      buyerCity: "Melbourne VIC",
      buyerPostal: "3000",
      buyerCountry: "AU",
      buyerVatId: "ABN 33 102 417 032",
      iban: "BSB 062-000 · ACC 1048 9215",
      bic: "CTBAAU2S",
      bankName: "Commonwealth Bank of Australia",
      paymentNote: "INV-AU-2026-0812",
      items: [
        { id: "au-1", description: "E-Commerce Conversion Audit & UX Sprint", quantity: 1, unitCode: "C62", unitPrice: 2400, taxRate: 10 },
        { id: "au-2", description: "Technical SEO Implementation (Hours)", quantity: 6, unitCode: "HUR", unitPrice: 165, taxRate: 10 },
      ],
      notes: "Total includes 10% GST. Please reference INV-AU-2026-0812 via EFT or PayID.",
    },
  },
  {
    slug: "canada-gst-hst-invoice-template",
    mode: "regional-tax",
    category: "Global VAT",
    region: "Canada (CA) — CRA GST / HST",
    standard: "CRA GST/HST · 9-Digit RT0001 · CAD",
    badge: "CA · CRA GST / HST / QST",
    keyword: "Canada GST HST invoice generator",
    subKeywords: ["CRA compliant GST HST invoice PDF", "Canadian freelance invoice template CAD", "Ontario 13% HST invoice maker"],
    title: "Canada GST / HST Invoice Generator — CRA Compliant CAD PDF",
    metaDescription: "Generate CRA-compliant Canadian GST/HST/QST invoices in CAD with your 15-character Business Number (BN RT0001), provincial tax rates (5% GST, 13% HST, 15% HST), and instant PDF export.",
    h1: "Canada GST / HST Invoice Generator — CRA Compliant CAD PDF",
    lead: "Create Canada Revenue Agency (CRA) compliant invoices in CAD with your GST/HST Registration Number (RT0001), accurate provincial rates (5% GST, 13% Ontario HST, 15% Atlantic HST), and instant browser-local PDF export.",
    specificChecklist: [
      "Displays CRA 15-character GST/HST registration number (e.g. 123456789 RT0001) required over $30",
      "Supports 5% federal GST, 13% Ontario HST, 15% Nova Scotia/NB/NL/PEI HST, and 0% zero-rated exports",
      "Calculates exact CAD subtotal, per-rate tax totals, and grand total payable",
      "Ready for Interac e-Transfer or EFT wire instructions with zero monthly fees",
    ],
    specificSections: [
      {
        heading: "CRA Input Tax Credit (ITC) Documentation Rules in Canada",
        body: "For Canadian B2B clients to claim Input Tax Credits (ITCs) on purchases of $150 or more, CRA requires the supplier's legal name, invoice date, GST/HST registration number, buyer name, itemized description, and the exact GST/HST charged.",
      },
      {
        heading: "Provincial Tax Flexibility Across Ontario, BC, Alberta, and Quebec",
        body: "Set any line rate to 5% (AB/BC/SK/MB), 13% (ON), 15% (Atlantic provinces), or 14.975% combined GST+QST (QC), or zero-rate cross-border US client billing in CAD or USD.",
      },
    ],
    specificFaqs: [
      {
        question: "When do I need to display my CRA GST/HST number on invoices?",
        answer: "Once registered for GST/HST (mandatory above $30,000 in 4 consecutive quarters), you must show your BN (e.g., 123456789 RT0001) on all taxable invoices of $30 or more.",
      },
      {
        question: "Can I bill US clients at 0% GST/HST from Canada?",
        answer: "Yes. Most exported services to non-resident US clients are zero-rated (0% GST/HST) — simply set the tax rate to 0% and switch currency to USD if needed.",
      },
      {
        question: "How long must Canadian businesses keep invoices for CRA audits?",
        answer: "CRA requires retaining invoices and supporting tax records for 6 years from the end of the last tax year to which they relate.",
      },
      {
        question: "Does DocCraftly support Interac e-Transfer payment notes?",
        answer: "Yes. Add your Interac e-Transfer email and EFT transit/institution numbers right in the payment section.",
      },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "CRA GST / HST · BN RT0001",
      taxLabel: "GST/HST",
      docTitle: "INVOICE / FACTURE (GST/HST)",
      invoiceNumber: "INV-CA-2026-0419",
      currency: "CAD",
      buyerReference: "PO-CA-2026-0419",
      sellerName: "Maple Leaf Cloud Advisory Inc.",
      sellerAddress: "100 King Street West, Suite 5600",
      sellerCity: "Toronto, ON",
      sellerPostal: "M5X 1C9",
      sellerCountry: "CA",
      sellerVatId: "BN 849201456 RT0001",
      sellerEmail: "billing@mapleleaf-advisory.example",
      buyerName: "Northstar Logistics Corp.",
      buyerAddress: "888 Dunsmuir Street",
      buyerCity: "Vancouver, BC",
      buyerPostal: "V6C 3K4",
      buyerCountry: "CA",
      buyerVatId: "BN 712049811 RT0001",
      iban: "EFT Transit 01042 · Inst 003 · Acct 104-892-1",
      bic: "ROYCCAT2",
      bankName: "Royal Bank of Canada (RBC)",
      paymentNote: "INV-CA-2026-0419",
      items: [
        { id: "ca-1", description: "Fractional CTO & Cloud Architecture Advisory (Nov 2026)", quantity: 1, unitCode: "C62", unitPrice: 3200, taxRate: 13 },
      ],
      notes: "Ontario 13% HST applied. Payable via Interac e-Transfer or Canadian EFT within 14 days.",
    },
  },
  {
    slug: "malaysia-lhdn-myinvois-einvoice-template",
    mode: "regional-tax",
    category: "Global VAT",
    region: "Malaysia (MY) — LHDN MyInvois",
    standard: "LHDN MyInvois · TIN · SST · UBL 2.1",
    badge: "MY · LHDN MyInvois 2026",
    keyword: "Malaysia LHDN MyInvois e-invoice template",
    subKeywords: ["Malaysia e-invoice generator TIN SST", "LHDN MyInvois UBL XML invoice", "Malaysia 8% SST tax invoice PDF"],
    title: "Malaysia LHDN MyInvois E-Invoice Template — TIN & 8% SST PDF/XML",
    metaDescription: "Prepare Malaysia LHDN MyInvois-ready e-invoices in MYR with Supplier/Buyer TIN, SST 8%/6% tax breakdown, classification fields, and structured EN/UBL XML + PDF export.",
    h1: "Malaysia LHDN MyInvois E-Invoice Generator — TIN & SST Ready",
    lead: "Format clean Malaysian business e-invoices in MYR aligned with LHDN MyInvois 2026 rollout fields — including Supplier & Buyer TIN, SST (8% / 6% / 0%) breakdown, MSIC/classification notes, and browser-local PDF + XML export.",
    specificChecklist: [
      "Includes mandatory Supplier & Buyer Tax Identification Number (TIN) and BRN/SSM registration fields",
      "Calculates Malaysian Service Tax (8% / 6%) or 0% exempt lines cleanly in MYR (RM)",
      "Exports both human-readable A4 PDF and structured XML for internal MyInvois ERP reconciliation",
      "100% browser-local processing with zero subscription lock-in",
    ],
    specificSections: [
      {
        heading: "Malaysia LHDN MyInvois 2026 Phased Mandate Overview",
        body: "Malaysia's Inland Revenue Board (LHDN) continues rolling out mandatory MyInvois e-invoicing across revenue tiers through 2026, requiring structured supplier/buyer TIN, SSM/BRN registration numbers, item classification codes, and SST tax amounts for B2B transactions.",
      },
      {
        heading: "Clean Client Copy & Pre-Submission Audit Before MyInvois Portal",
        body: "Use DocCraftly to verify line-item math, SST splits, and TIN formatting before issuing final validated e-invoices through the official LHDN MyInvois Portal or your ERP API integration.",
      },
    ],
    specificFaqs: [
      {
        question: "Does DocCraftly submit e-invoices directly to the LHDN MyInvois API?",
        answer: "No. DocCraftly generates compliant MYR e-invoice PDFs and structured XML locally for verification and client records; official IRBM/LHDN validation and QR stamping must be completed via the MyInvois Portal or an integrated ERP.",
      },
      {
        question: "Can I set Malaysia's 8% Service Tax (SST) or 0% exempt rate?",
        answer: "Yes. Configure 8%, 6%, or 0% per line item and DocCraftly automatically summarizes the MYR tax breakdown.",
      },
      {
        question: "Where do I enter the Supplier TIN and SSM/BRN number?",
        answer: "Enter your LHDN TIN (e.g. C 25845632020) and SSM registration number directly in the Seller/Buyer Tax ID fields.",
      },
      {
        question: "How long must Malaysian businesses keep e-invoice records?",
        answer: "Under Malaysia's Income Tax Act 1967, businesses must retain invoice and accounting records for at least 7 years.",
      },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "LHDN MYINVOIS · SST",
      taxLabel: "SST",
      docTitle: "E-INVOICE (LHDN MYINVOIS)",
      invoiceNumber: "INV-MY-2026-0914",
      currency: "MYR",
      buyerReference: "PO-MY-2026-0914",
      sellerName: "Kuala Lumpur Tech Solutions Sdn. Bhd.",
      sellerAddress: "Level 18, Menara KLCC, Jalan Ampang",
      sellerCity: "Kuala Lumpur",
      sellerPostal: "50450",
      sellerCountry: "MY",
      sellerVatId: "TIN C25845632020 · SST W10-2401-32001234",
      sellerEmail: "billing@kltech-solutions.example",
      buyerName: "Penang Precision Components Sdn. Bhd.",
      buyerAddress: "Bayan Lepas Free Industrial Zone",
      buyerCity: "Penang",
      buyerPostal: "11900",
      buyerCountry: "MY",
      buyerVatId: "TIN C21984012090",
      iban: "Maybank MY · Acct 5140 1234 5678",
      bic: "MBBEMYKL",
      bankName: "Malayan Banking Berhad (Maybank)",
      paymentNote: "INV-MY-2026-0914",
      items: [
        { id: "my-1", description: "Enterprise ERP MyInvois Integration Consulting", quantity: 1, unitCode: "C62", unitPrice: 8500, taxRate: 8 },
      ],
      notes: "8% Malaysian Service Tax (SST) applied. Verify official LHDN MyInvois QR upon portal clearance.",
    },
  },
  {
    slug: "swiss-qr-bill-rechnung-iso-20022",
    mode: "regional-tax",
    category: "Global VAT",
    region: "Switzerland (CH) — SIX ISO 20022",
    standard: "Swiss QR-Bill (QR-Rechnung) · 8.1% MWST",
    badge: "CH · Mandatory ISO 20022 QR-Bill",
    keyword: "Swiss QR-Bill invoice generator ISO 20022",
    subKeywords: ["QR-Rechnung erstellen CHF 8.1% MWST", "SIX SPC v0200 Swiss Cross QR invoice", "Switzerland CH-IBAN invoice PDF"],
    title: "Swiss QR-Bill (QR-Rechnung) Generator — ISO 20022 & 8.1% MWST PDF",
    metaDescription: "Generate compliant Swiss QR-Bill (QR-Rechnung) invoices in CHF or EUR with live SIX ISO 20022 SPC v0200 QR code (official Swiss Cross), 8.1% MWST split, and CH-IBAN validation.",
    h1: "Swiss QR-Bill (QR-Rechnung) Generator — Live ISO 20022 QR",
    lead: "Create mandatory Swiss QR-Bill invoices in CHF or EUR featuring a live scannable SIX ISO 20022 SPC v0200 QR code (with official Swiss Cross), Switzerland's 8.1% MWST VAT rate, and CHE-UID tax ID formatting.",
    specificChecklist: [
      "Generates a live scannable SIX ISO 20022 SPC v0200 Swiss QR-Bill with official Swiss Cross",
      "Supports Switzerland's statutory 8.1% standard MWST, 2.6% reduced, and 3.8% lodging rates",
      "Validates 21-character CH / LI IBAN format and CHE-xxx.xxx.xxx MWST UID numbers",
      "100% browser-local CHF/EUR PDF & SVG export with zero monthly Bexio subscription",
    ],
    specificSections: [
      {
        heading: "Mandatory Swiss QR-Bill (QR-Rechnung) Standard Under SIX ISO 20022",
        body: "Switzerland retired legacy red and orange ESR payment slips completely. Every Swiss business invoice payable via PostFinance, UBS, Raiffeisen, or ZKB must follow the SIX Swiss Payment Standards (SPC v0200) carrying a scannable Swiss Cross QR code.",
      },
      {
        heading: "Updated 8.1% Swiss MWST & CHE-UID Compliance",
        body: "Switzerland's standard VAT rate is 8.1% (with 2.6% reduced and 3.8% accommodation). DocCraftly calculates CHF/EUR subtotals, displays your CHE-xxx.xxx.xxx MWST identifier, and renders a live downloadable QR-Bill SVG.",
      },
    ],
    specificFaqs: [
      { question: "Is the generated Swiss QR code scannable by UBS, PostFinance, and Raiffeisen apps?", answer: "Yes. DocCraftly encodes the official SIX SPC v0200 ISO 20022 payload with the centered Swiss Cross emblem at Error Correction Level M." },
      { question: "What is Switzerland's current standard MWST (VAT) rate?", answer: "8.1% standard rate, 2.6% reduced rate (food/books), and 3.8% special accommodation rate." },
      { question: "Can I issue Swiss QR-Bills in both CHF and EUR?", answer: "Yes. Switch between CHF and EUR inside both the live Swiss QR-Bill widget and the invoice workbench." },
      { question: "How long must Swiss businesses archive invoices under Swiss law?", answer: "Under Art. 958f of the Swiss Code of Obligations (OR / GeBüV), business invoices and accounting records must be retained for 10 years." },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "SWISS QR-BILL · ISO 20022",
      taxLabel: "MWST",
      docTitle: "QR-RECHNUNG / SWISS QR-BILL",
      invoiceNumber: "CH-2026-0841",
      currency: "CHF",
      buyerReference: "CH-REF-2026-0841",
      sellerName: "Helvetia Precision Advisory AG",
      sellerAddress: "Bahnhofstrasse 42",
      sellerCity: "Zuerich",
      sellerPostal: "8001",
      sellerCountry: "CH",
      sellerVatId: "CHE-116.281.710 MWST",
      sellerEmail: "billing@helvetia-advisory.example",
      buyerName: "Alpenwerk Maschinenbau GmbH",
      buyerAddress: "Aeschenvorstadt 18",
      buyerCity: "Basel",
      buyerPostal: "4051",
      buyerCountry: "CH",
      buyerVatId: "CHE-294.810.332 MWST",
      iban: "CH93 0076 2011 6238 5295 7",
      bic: "UBSWCHZH80A",
      bankName: "UBS Switzerland AG",
      paymentNote: "CH-2026-0841",
      items: [
        { id: "ch-1", description: "ISO 20022 ERP Architecture & Compliance Review", quantity: 1, unitCode: "C62", unitPrice: 3800, taxRate: 8.1 },
      ],
      notes: "Zahlbar innert 30 Tagen per Swiss QR-Rechnung (ISO 20022). MwSt 8.1 %.",
    },
  },
  {
    slug: "saudi-zatca-fatoora-einvoice-template",
    mode: "regional-tax",
    category: "Global VAT",
    region: "Saudi Arabia (KSA) — ZATCA Fatoora",
    standard: "ZATCA Phase 2 · TLV Base64 QR · 15% VAT",
    badge: "KSA · ZATCA Fatoora 15% VAT",
    keyword: "Saudi ZATCA Fatoora e-invoice generator",
    subKeywords: ["ZATCA TLV Base64 QR code generator", "Saudi 15% VAT tax invoice SAR PDF", "Fatoora Phase 2 UBL 2.1 XML invoice"],
    title: "Saudi ZATCA Fatoora E-Invoice Generator — Live TLV QR & 15% VAT",
    metaDescription: "Generate Saudi ZATCA Fatoora-formatted tax invoices in SAR with a live binary TLV Base64 QR code (Tags 1–5), 15-digit VAT validation, 15% KSA VAT breakdown, and browser-local PDF/XML.",
    h1: "Saudi ZATCA Fatoora E-Invoice & Live TLV QR Generator",
    lead: "Build Saudi ZATCA-aligned tax invoices in SAR featuring a live binary TLV Base64 QR code (Tags 1–5), 15-digit Saudi VAT number check, exact 15% VAT arithmetic, and browser-local PDF & XML export.",
    specificChecklist: [
      "Encodes real ZATCA binary TLV Base64 QR codes (Tags 1–5: Seller, VAT #, Timestamp, Total, VAT)",
      "Validates 15-digit Saudi VAT registration numbers (format 3xxxxxxxxxxxxx3)",
      "Calculates exact 15% Saudi Arabia VAT and displays SAR subtotals cleanly",
      "100% browser-local processing with instant downloadable ZATCA QR SVG and PDF",
    ],
    specificSections: [
      {
        heading: "ZATCA Fatoora E-Invoicing Requirements in Saudi Arabia",
        body: "Saudi Arabia's Zakat, Tax and Customs Authority (ZATCA) mandates structured electronic invoices with a machine-readable TLV Base64 QR code, 15-digit seller VAT number, issue timestamp, itemized 15% VAT breakdown, and sequential invoice numbering.",
      },
      {
        heading: "Live Client-Side TLV Base64 QR Encoder & Pre-Clearance Verification",
        body: "Verify your TLV Base64 string and scannable QR code locally before integrating with ZATCA Phase 2 cryptographic stamping (CSID / Fatoora portal clearance).",
      },
    ],
    specificFaqs: [
      { question: "Does the QR code follow ZATCA's official binary TLV Base64 specification?", answer: "Yes. Tags 1 through 5 (Seller Name, 15-digit VAT Number, ISO-8601 Timestamp, Invoice Total with VAT, and VAT Total) are encoded as binary Tag-Length-Value bytes and Base64-encoded before QR rendering." },
      { question: "Does DocCraftly clear Phase 2 invoices directly with ZATCA's Fatoora API?", answer: "No. DocCraftly generates verified SAR tax invoices and TLV Base64 QR codes locally; Phase 2 cryptographic signing (ECDSA) and real-time clearance require your ZATCA-integrated ERP or CSID gateway." },
      { question: "What is Saudi Arabia's standard VAT rate?", answer: "15% standard VAT rate on taxable domestic goods and services in SAR." },
      { question: "How long must KSA businesses store ZATCA e-invoices?", answer: "ZATCA requires retaining e-invoices and associated XML/records for at least 6 years." },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "ZATCA FATOORA · TLV QR",
      taxLabel: "VAT",
      docTitle: "TAX INVOICE / فاتورة ضريبية (ZATCA)",
      invoiceNumber: "KSA-2026-1092",
      currency: "SAR",
      buyerReference: "KSA-PO-1092",
      sellerName: "Riyadh Cloud Engineering LLC",
      sellerAddress: "King Fahd Road, Olaya District",
      sellerCity: "Riyadh",
      sellerPostal: "12214",
      sellerCountry: "SA",
      sellerVatId: "310122393500003",
      sellerEmail: "billing@riyadh-cloud.example",
      buyerName: "Jeddah Industrial Supply Co.",
      buyerAddress: "Prince Mohammed Bin Abdulaziz St",
      buyerCity: "Jeddah",
      buyerPostal: "23432",
      buyerCountry: "SA",
      buyerVatId: "300491827300003",
      iban: "SA03 8000 0000 6080 1016 7519",
      bic: "RJHISARI",
      bankName: "Al Rajhi Bank",
      paymentNote: "KSA-2026-1092",
      items: [
        { id: "sa-1", description: "Enterprise ERP Cloud Migration & Compliance Setup", quantity: 1, unitCode: "C62", unitPrice: 12000, taxRate: 15 },
      ],
      notes: "15% KSA VAT applied. ZATCA TLV Base64 QR verified locally.",
    },
  },
  {
    slug: "us-contractor-1099-nec-invoice-w9",
    mode: "regional-tax",
    category: "Receipts & Payroll",
    region: "United States (US) — IRS 1099-NEC / W-9",
    standard: "IRS Form 1099-NEC · W-9 TIN · $600 Threshold",
    badge: "US IRS · 1099-NEC & W-9 Ready",
    keyword: "US 1099-NEC contractor invoice & W-9 generator",
    subKeywords: ["IRS 1099-NEC contractor billing PDF", "W-9 EIN independent contractor invoice", "US freelancer tax invoice template"],
    title: "US 1099-NEC Contractor Invoice & W-9 Compliance Checker (PDF)",
    metaDescription: "Create IRS 1099-NEC ready US independent contractor invoices with live 9-digit W-9 EIN/TIN format check, $600 reporting threshold tracker, ACH wire details, and browser-local PDF export.",
    h1: "US 1099-NEC Contractor Invoice & W-9 Compliance Workbench",
    lead: "Bill US corporate clients cleanly with an IRS 1099-NEC ready independent contractor invoice featuring a live 9-digit W-9 EIN/TIN validator, $600 annual reporting threshold check, and instant browser-local PDF export.",
    specificChecklist: [
      "Validates 9-digit W-9 EIN/TIN formatting so Accounts Payable clears payment without 24% backup withholding",
      "Tracks the IRS $600 annual nonemployee compensation threshold for Form 1099-NEC",
      "Includes itemized consulting/deliverable lines, PO reference, and US ACH routing/account details",
      "100% browser-local PDF export — never uploads sensitive EIN or bank routing numbers",
    ],
    specificSections: [
      {
        heading: "Why US Accounts Payable Teams Hold Contractor Payouts Without W-9 / 1099-NEC Fields",
        body: "Under IRS rules, US businesses paying $600 or more to an independent contractor must file Form 1099-NEC by January 31. Invoices that clearly display the contractor's legal W-9 entity name, EIN, and itemized nonemployee services clear AP approval significantly faster.",
      },
      {
        heading: "Clean Year-End Bookkeeping for Schedule C & CPA Reconciliation",
        body: "Keep sequential invoice numbering, exact USD totals, and payment terms in one audit-ready PDF archive ready for IRS Schedule C filing and year-end 1099-NEC matching.",
      },
    ],
    specificFaqs: [
      { question: "When is a US client required to issue Form 1099-NEC?", answer: "When they pay an independent contractor, LLC (non-C/S-Corp), or freelancer $600 or more for business services during a calendar year." },
      { question: "Should I put my EIN or SSN on contractor invoices?", answer: "Using an IRS-issued Employer Identification Number (EIN) is strongly recommended over a personal SSN for privacy on commercial invoices; submit your official Form W-9 separately through your client's secure portal." },
      { question: "Does DocCraftly e-file Form 1099-NEC with the IRS?", answer: "No. DocCraftly generates audit-ready contractor invoices and checks W-9/1099-NEC readiness; official IRS IRIS/FIRE e-filing must be done via your CPA or payroll service." },
      { question: "Is my EIN or ACH routing number stored on a server?", answer: "No. Everything is rendered locally inside your browser." },
    ],
    preset: {
      mode: "regional-tax",
      documentType: "1099-nec",
      regionalStandard: "IRS FORM 1099-NEC · W-9",
      taxLabel: "Tax",
      docTitle: "IRS 1099-NEC CONTRACTOR STATEMENT",
      invoiceNumber: "US-1099-2026-0318",
      currency: "USD",
      buyerReference: "W9-2026-0318",
      sellerName: "Apex Systems Consulting LLC",
      sellerAddress: "548 Market Street, PMB 42100",
      sellerCity: "San Francisco, CA",
      sellerPostal: "94104",
      sellerCountry: "US",
      sellerVatId: "EIN 84-2910456 (W-9 on File)",
      sellerEmail: "billing@apexsystems.example",
      buyerName: "Horizon FinTech Corp.",
      buyerAddress: "350 Fifth Avenue, Suite 4800",
      buyerCity: "New York, NY",
      buyerPostal: "10118",
      buyerCountry: "US",
      buyerVatId: "EIN 47-9081234",
      iban: "ACH Routing 021000021 · Acct 884019283",
      bic: "CHASUS33",
      bankName: "JPMorgan Chase Bank, N.A.",
      paymentNote: "US-1099-2026-0318",
      deductions: [],
      items: [
        { id: "us1099-1", description: "Senior Backend Engineering Services (Nov 2026 — 40 hrs)", quantity: 40, unitCode: "HUR", unitPrice: 145, taxRate: 0 },
      ],
      notes: "Nonemployee compensation (IRS Form 1099-NEC reportable). Signed Form W-9 available on request.",
    },
  },
  {
    slug: "uae-pint-ae-peppol-einvoice-template",
    mode: "regional-tax",
    category: "Global VAT",
    region: "United Arab Emirates (FTA)",
    standard: "UAE PINT AE · Peppol UBL 2.1 (2027 Mandate)",
    badge: "UAE PINT AE 2027",
    keyword: "UAE PINT AE Peppol E-Invoice Generator",
    subKeywords: ["UAE e-invoicing 2027 template", "FTA 15-digit TRN tax invoice", "PINT AE UBL XML generator"],
    title: "UAE PINT AE Peppol E-Invoice & 5% VAT Generator | DocCraftly",
    metaDescription:
      "Generate UAE FTA-compliant Tax Invoices with 15-digit TRN validation, 5% UAE VAT calculation, AED totals, and downloadable PINT AE Peppol UBL 2.1 XML for the 2027 B2B mandate.",
    h1: "UAE PINT AE Peppol E-Invoice & FTA Tax Invoice Generator",
    lead: "Prepare for the UAE Ministry of Finance & FTA mandatory B2B e-invoicing rollout (Jan 1, 2027 for revenue ≥ AED 50M; Jul 1, 2027 for all other UAE businesses). Validate 15-digit TRNs, compute 5% VAT in AED, and export PINT AE UBL 2.1 XML + clean A4 PDF locally.",
    specificChecklist: [
      "Validates 15-digit UAE FTA Tax Registration Numbers (TRN starting with 100) for both supplier and buyer",
      "Computes 5% standard UAE VAT, 0% zero-rated exports, and AED net/VAT/gross totals automatically",
      "Generates downloadable UAE PINT AE Peppol UBL 2.1 XML with CustomizationID for testing and archiving",
      "Displays UAE IBAN (23-char AE...), commercial license details, and clear TAX INVOICE header",
      "100% browser-local — zero TRN or commercial invoice data leaves your device",
    ],
    specificSections: [
      {
        heading: "UAE Mandatory B2B E-Invoicing Timeline (PINT AE 2027)",
        body: "Under the UAE Ministry of Finance and Federal Tax Authority (FTA) decentralized 5-corner Peppol model (PINT AE), large businesses (revenue ≥ AED 50M) go live on January 1, 2027 and SMEs (< AED 50M) follow on July 1, 2027. Structuring your tax invoices cleanly now prevents ERP and Accredited Service Provider (ASP) onboarding delays.",
      },
      {
        heading: "15-Digit FTA TRN Validation & 5% UAE VAT Breakdown",
        body: "Every UAE Tax Invoice must clearly display the words 'TAX INVOICE', the supplier's 15-digit TRN, the recipient's TRN (for B2B supplies), invoice date, AED unit prices, 5% VAT amount, and gross payable total.",
      },
    ],
    specificFaqs: [
      { question: "When is UAE PINT AE e-invoicing mandatory?", answer: "Phase 1 (businesses with revenue ≥ AED 50 million) is mandatory from January 1, 2027; Phase 2 (revenue < AED 50 million) is mandatory from July 1, 2027." },
      { question: "How many digits is a UAE FTA TRN?", answer: "A UAE Federal Tax Authority Tax Registration Number (TRN) is exactly 15 numeric digits (typically beginning with 100)." },
      { question: "Does this transmit invoices directly to an Accredited Service Provider (ASP)?", answer: "No. DocCraftly generates PINT AE UBL 2.1 XML and clean A4 PDF tax invoices locally for preparation, testing, and direct B2B billing; live clearance requires an FTA-accredited ASP." },
      { question: "Can I bill in AED or USD for UAE free-zone and mainland entities?", answer: "Yes. AED is pre-selected with 5% UAE VAT, and you can switch to 0% zero-rated export or USD/EUR when needed." },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "UAE FTA PINT AE · 5% VAT",
      taxLabel: "VAT",
      docTitle: "TAX INVOICE (UAE FTA / PINT AE)",
      invoiceNumber: "AE-2027-0192",
      currency: "AED",
      buyerReference: "AE-PO-2027-0192",
      sellerName: "Al Noor Digital Infrastructure LLC",
      sellerAddress: "DIFC Gate Avenue, South Zone, Office 408",
      sellerCity: "Dubai",
      sellerPostal: "506700",
      sellerCountry: "AE",
      sellerVatId: "100482910300003",
      sellerEmail: "billing@alnoor-infra.example",
      buyerName: "Emirates Precision Trading FZCO",
      buyerAddress: "Jebel Ali Free Zone, Plot S204",
      buyerCity: "Dubai",
      buyerPostal: "17000",
      buyerCountry: "AE",
      buyerVatId: "100591028400003",
      iban: "AE070331234567890123456",
      bic: "EBILAEAD",
      bankName: "Emirates NBD Bank PJSC",
      paymentNote: "AE-2027-0192",
      items: [
        { id: "ae-1", description: "Cloud Security Architecture & PINT AE Readiness Audit", quantity: 1, unitCode: "C62", unitPrice: 18500, taxRate: 5 },
      ],
      notes: "UAE Federal Tax Authority (FTA) Tax Invoice — 5% Standard VAT applied in AED.",
    },
  },
  {
    slug: "singapore-invoicenow-iras-gst-template",
    mode: "regional-tax",
    category: "Global VAT",
    region: "Singapore (IRAS / IMDA)",
    standard: "InvoiceNow · PINT SG Peppol UBL 2.1 (GST 9%)",
    badge: "SG InvoiceNow 2026",
    keyword: "Singapore InvoiceNow IRAS GST E-Invoice Generator",
    subKeywords: ["Singapore GST 9% tax invoice", "InvoiceNow Peppol ID 0195:SGUEN", "IRAS GST e-invoicing 2026"],
    title: "Singapore InvoiceNow & IRAS 9% GST Generator | DocCraftly",
    metaDescription:
      "Create IRAS-compliant Singapore 9% GST Tax Invoices with ACRA UEN validation, InvoiceNow Peppol ID (0195:SGUEN...) builder, and downloadable PINT SG UBL 2.1 XML locally in your browser.",
    h1: "Singapore InvoiceNow & IRAS 9% GST Tax Invoice Generator",
    lead: "Built for Singapore's IRAS GST InvoiceNow mandate (mandatory from Nov 2025 / Apr 2026 for new voluntary GST registrants and expanding through 2028). Validate ACRA UENs, derive official 0195:SGUEN Peppol IDs, calculate 9% GST in SGD, and export PINT SG UBL 2.1 XML + clean A4 PDF.",
    specificChecklist: [
      "Validates Singapore ACRA UEN format (9 or 10 alphanumeric characters) and derives your 0195:SGUEN Peppol Participant ID",
      "Calculates Singapore 9% standard-rated GST and 0% zero-rated international services automatically in SGD",
      "Generates downloadable PINT SG InvoiceNow UBL 2.1 XML for ERP testing, Peppol AP onboarding, and archiving",
      "Displays mandatory IRAS Tax Invoice header, GST Registration Number, PayNow UEN, and SGD totals",
      "100% browser-local — zero UEN, GST, or client billing data uploaded to any server",
    ],
    specificSections: [
      {
        heading: "Singapore IRAS GST InvoiceNow Rollout (2025–2028)",
        body: "IRAS and IMDA require newly incorporated voluntary GST registrants (from Nov 1, 2025) and all new voluntary GST registrants (from Apr 1, 2026) to transmit invoice data via the InvoiceNow (Peppol) network, with broader phased adoption continuing through 2028.",
      },
      {
        heading: "Official 0195:SGUEN Peppol Participant ID & 9% GST Accuracy",
        body: "Every Singapore InvoiceNow participant is addressed on the Peppol SML/SMP directory using scheme 0195 followed by SGUEN and their ACRA UEN (for example, 0195:SGUEN202012345K). DocCraftly formats both your human-readable 9% GST Tax Invoice PDF and structured PINT SG XML automatically.",
      },
    ],
    specificFaqs: [
      { question: "What is the current Singapore GST rate?", answer: "Singapore's standard GST rate is 9% (effective since January 1, 2024). Zero-rated exports of goods and international services use 0%." },
      { question: "How is a Singapore InvoiceNow Peppol ID formatted?", answer: "It combines ICD scheme 0195 with 'SGUEN' and your ACRA Unique Entity Number (e.g., 0195:SGUEN202012345K)." },
      { question: "Does DocCraftly submit GST invoice data directly to IRAS?", answer: "No. DocCraftly generates PINT SG UBL 2.1 XML and IRAS-formatted Tax Invoice PDFs locally; live transmission to IRAS requires an IMDA-accredited InvoiceNow Access Point." },
      { question: "Can I include PayNow Corporate UEN payment instructions?", answer: "Yes. Enter your PayNow UEN or DBS/OCBC/UOB FAST bank account details directly in the payment section." },
    ],
    preset: {
      mode: "regional-tax",
      regionalStandard: "IRAS INVOICENOW · PINT SG",
      taxLabel: "GST",
      docTitle: "TAX INVOICE (SINGAPORE GST 9%)",
      invoiceNumber: "SG-INV-2026-0842",
      currency: "SGD",
      buyerReference: "SG-PO-2026-0842",
      sellerName: "Marina Bay Cloud Engineering Pte. Ltd.",
      sellerAddress: "10 Marina Boulevard, #39-01 MBFC Tower 2",
      sellerCity: "Singapore",
      sellerPostal: "018983",
      sellerCountry: "SG",
      sellerVatId: "GST Reg / UEN: 202012345K",
      sellerEmail: "billing@marinabay-cloud.example",
      buyerName: "Raffles Precision Systems Pte. Ltd.",
      buyerAddress: "1 Raffles Place, #24-02 One Raffles Place",
      buyerCity: "Singapore",
      buyerPostal: "048616",
      buyerCountry: "SG",
      buyerVatId: "UEN: 201898765M",
      iban: "DBS Corporate FAST: 003-948201-5 · PayNow UEN 202012345K",
      bic: "DBSSSGSG",
      bankName: "DBS Bank Ltd (Singapore)",
      paymentNote: "SG-INV-2026-0842",
      items: [
        { id: "sg-1", description: "Enterprise Data Platform Maintenance & InvoiceNow Integration", quantity: 1, unitCode: "C62", unitPrice: 6800, taxRate: 9 },
      ],
      notes: "IRAS GST Tax Invoice (9% GST). Peppol Participant ID: 0195:SGUEN202012345K.",
    },
  },
];

export const DOC_TEMPLATES: DocTemplateDefinition[] = SEEDS.map((seed) => ({
  slug: seed.slug,
  mode: seed.mode,
  category: seed.category,
  region: seed.region,
  standard: seed.standard,
  badge: seed.badge,
  title: seed.title,
  metaDescription: seed.metaDescription,
  h1: seed.h1,
  lead: seed.lead,
  ogImage: `/og/templates/${seed.slug}.png`,
  ogAlt: `${seed.keyword} — ${seed.standard} compliance document workbench on DocCraftly`,
  sections: seed.specificSections,
  checklist: seed.specificChecklist,
  faqs: seed.specificFaqs,
  preset: seed.preset,
}));

export function getDocTemplateBySlug(slug: string): DocTemplateDefinition | undefined {
  return DOC_TEMPLATES.find((t) => t.slug === slug);
}

export function getMergedPayloadForTemplate(template?: DocTemplateDefinition): DocumentPayload {
  if (!template) return { ...DEFAULT_DOCUMENT_PAYLOAD };
  const p = template.preset;
  const isGermanTemplate =
    (!p.sellerCountry || p.sellerCountry === "DE") &&
    template.mode === "eu-einvoice" &&
    !["spain-factura-verifactu-template", "french-facture-electronique-2026"].includes(template.slug);

  const neutralBase: DocumentPayload = isGermanTemplate
    ? { ...DEFAULT_DOCUMENT_PAYLOAD }
    : {
        ...DEFAULT_DOCUMENT_PAYLOAD,
        buyerReference: p.buyerReference ?? p.invoiceNumber ?? "",
        sellerName: p.sellerName ?? "Your Company Name",
        sellerAddress: p.sellerAddress ?? "",
        sellerCity: p.sellerCity ?? "",
        sellerPostal: p.sellerPostal ?? "",
        sellerCountry: p.sellerCountry ?? "US",
        sellerVatId: p.sellerVatId ?? "",
        sellerEmail: p.sellerEmail ?? "",
        buyerName: p.buyerName ?? "Client Company",
        buyerAddress: p.buyerAddress ?? "",
        buyerCity: p.buyerCity ?? "",
        buyerPostal: p.buyerPostal ?? "",
        buyerCountry: p.buyerCountry ?? p.sellerCountry ?? "US",
        buyerVatId: p.buyerVatId ?? "",
        iban: p.iban ?? "",
        bic: p.bic ?? "",
        bankName: p.bankName ?? "",
        paymentNote: p.paymentNote ?? p.invoiceNumber ?? "",
        notes: p.notes ?? "",
        deductions: p.deductions ?? [],
      };

  return {
    ...neutralBase,
    ...p,
    mode: template.mode,
    items: p.items ?? DEFAULT_DOCUMENT_PAYLOAD.items,
    deductions: p.deductions ?? neutralBase.deductions,
  };
}
