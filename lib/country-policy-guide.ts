import type { DocTemplateDefinition } from "@/lib/doc-templates";

export interface CountryPolicyProfile {
  jurisdiction: string;
  statuteBadge: string;
  authorityTitle: string;
  summary: string;
  mandatoryFields: Array<{ code: string; field: string; rule: string }>;
  retentionRule: string;
  effectiveWindow: string;
  legalBoundary: string;
}

export function getCountryPolicyProfile(tpl: DocTemplateDefinition): CountryPolicyProfile {
  const s = tpl.slug;

  if (s === "kleinunternehmer-rechnung-19-ustg") {
    return {
      jurisdiction: "Germany (DE) — Small Business (§19 UStG)",
      statuteBadge: "§19 UStG · §14 UStG · GoBD",
      authorityTitle: "German §19 UStG Kleinunternehmer & 2025–2027 E-Invoice Policy",
      summary:
        "German small businesses under §19 UStG (2025 threshold: €25,000 prior-year / €100,000 current-year turnover) are exempt from charging VAT and must never show a VAT amount or tax rate. Since January 1, 2025, Kleinunternehmer must still be able to receive incoming EN 16931 e-invoices while remaining exempt from mandatory B2B e-invoice issuance under §34a UStDV.",
      mandatoryFields: [
        { code: "§19 UStG", field: "Mandatory VAT-Exemption Clause", rule: "Explicit statutory wording ('Gemäß § 19 UStG wird keine Umsatzsteuer berechnet') and EN 16931 CategoryCode E / VATEX-EU-E." },
        { code: "§14 Abs. 4", field: "Steuernummer or USt-IdNr.", rule: "Your Finanzamt Steuernummer or DE VAT ID plus full legal seller & buyer addresses." },
        { code: "BT-1 / BT-2", field: "Sequential Invoice # & Delivery Date", rule: "Unique sequential Rechnungsnummer, issue date, and Leistungsdatum (service/delivery date)." },
        { code: "0.00% Guard", field: "Zero VAT Line Validation", rule: "Pre-Flight Audit blocks any 19%/7% VAT rate left on a Kleinunternehmer invoice to prevent §14c UStG tax liability." },
      ],
      retentionRule: "8 years under §147 Abs. 1 Nr. 4 AO (reduced from 10 years by BEG IV effective 2025; original PDF/XML must stay GoBD-unaltered).",
      effectiveWindow: "Active 2025–2027 (§19 UStG Reform + §34a UStDV)",
      legalBoundary: "Confirm your annual turnover eligibility with your Steuerberater before omitting VAT; erroneously showing VAT triggers §14c UStG liability.",
    };
  }

  if (s === "german-lohnabrechnung-payslip") {
    return {
      jurisdiction: "Germany (DE) — Payroll & Employment",
      statuteBadge: "§108 GewO · EntgBescheinV",
      authorityTitle: "German Entgeltabrechnung (§108 GewO) Statutory Payslip Rules",
      summary:
        "Under §108 Gewerbeordnung (GewO) and the Entgeltbescheinigungsverordnung (EntgBescheinV), German employers must issue a clear written or electronic remuneration statement whenever payment amounts or deductions change.",
      mandatoryFields: [
        { code: "§108 GewO", field: "Pay Period & Gross/Net Breakdown", rule: "Exact Abrechnungszeitraum, Bruttoentgelt, itemised allowances, and Auszahlungsbetrag (Netto)." },
        { code: "EntgBescheinV", field: "Tax & Social Security Deductions", rule: "Lohnsteuer, Solidaritätszuschlag, Kirchensteuer, and employee shares for KV, RV, AV, and PV." },
        { code: "Employer ID", field: "Employer & Employee Identification", rule: "Legal employer name/address, employee name, personnel number, and tax class (Steuerklasse)." },
        { code: "§108 Abs. 3", field: "Electronic Delivery Consent", rule: "Printable PDF layout suitable for secure employee payroll portals and bookkeeping archives." },
      ],
      retentionRule: "6 years for payroll accounts (§41 EStG / §147 AO) and 8 years for underlying accounting vouchers.",
      effectiveWindow: "Current German Federal Law (§108 GewO)",
      legalBoundary: "DocCraftly formats clean payslip PDFs from your supplied payroll figures; statutory ELStAM tax calculation and SV-Meldung filings must be performed via certified payroll software or a Steuerberater.",
    };
  }

  if (
    s === "zugferd-invoice-generator" ||
    s === "xrechnung-xml-generator" ||
    s === "en-16931-einvoice-validator" ||
    s === "girocode-sepa-qr-invoice" ||
    s === "german-rechnung-vorlage-pdf" ||
    s === "credit-note-gutschrift-maker" ||
    s === "delivery-note-lieferschein"
  ) {
    return {
      jurisdiction: "Germany (DE) & DACH — EU EN 16931",
      statuteBadge: "EN 16931 · §14 UStG · Wachstumschancengesetz",
      authorityTitle: "Germany 2025–2027 E-Rechnungspflicht & §14 UStG Compliance",
      summary:
        "Under Germany's Wachstumschancengesetz (§14 Abs. 1 UStG), all domestic B2B businesses must receive structured EN 16931 e-invoices (ZUGFeRD 2.3 / XRechnung 3.0) since Jan 1, 2025. Mandatory B2B issuance begins Jan 1, 2027 (>€800k turnover) and Jan 1, 2028 (all B2B), while public-sector contracts (B2G) already require XRechnung with Leitweg-ID.",
      mandatoryFields: [
        { code: "BT-24", field: "EN 16931 / XRechnung 3.0 URN", rule: "Embeds valid GuidelineSpecifiedDocumentContextParameter URN inside PDF/A-3 factur-x.xml or standalone CII XML." },
        { code: "BT-10", field: "Leitweg-ID / Buyer Reference", rule: "Mandatory BuyerReference for German public-sector (Bund/Länder) XRechnung portals (BR-DE-15)." },
        { code: "§14 Abs. 4", field: "USt-IdNr., Tax Buckets & Leistungsdatum", rule: "Seller VAT ID (BT-31) or Steuernummer, separate 19%/7% tax bases, and delivery/service date." },
        { code: "EPC069-12", field: "SEPA GiroCode QR (BG-17)", rule: "Validated ISO-7064 Mod-97 IBAN and scannable GiroCode QR for instant German online-banking payment." },
      ],
      retentionRule: "8 years GoBD-compliant electronic archiving of the original structured XML / PDF/A-3 file (§147 AO / BEG IV).",
      effectiveWindow: "Receive: Jan 2025 · Issue: Jan 2027 / Jan 2028",
      legalBoundary: "Produces valid EN 16931 CII XML and PDF/A-3 files locally; store the unaltered original XML/PDF in a GoBD-compliant DMS and verify VAT treatment with your Steuerberater.",
    };
  }

  if (s === "factur-x-invoice-maker" || s === "french-facture-electronique-2026") {
    return {
      jurisdiction: "France (FR) — Réforme Facturation Électronique",
      statuteBadge: "Factur-X EN 16931 · Art. 289 CGI · PDP",
      authorityTitle: "France 2026–2027 Mandatory Factur-X & Code Général des Impôts Rules",
      summary:
        "France's B2B e-invoicing reform requires all French VAT-registered companies to receive electronic invoices via a Plateforme Agréée (PA, formerly PDP) from September 1, 2026, with mandatory issuance for large/ETI firms in Sept 2026 and SMEs/micro-enterprises in Sept 2027. Factur-X (PDF/A-3 + EN 16931 CII XML) is one of the 3 official French formats.",
      mandatoryFields: [
        { code: "SIREN/SIRET", field: "Seller & Buyer SIREN + TVA Intracom.", rule: "French 9-digit SIREN / 14-digit SIRET, RCS + Ville, and FR 11-character TVA intracommunautaire." },
        { code: "Art. 289 CGI", field: "Sequential Number, HT/TVA/TTC & Mentions", rule: "Unique invoice number, TVA breakdown (20% / 10% / 5.5%), payment deadline, and late-penalty notice (indemnité forfaitaire €40)." },
        { code: "PDF/A-3", field: "Embedded factur-x.xml (EN 16931)", rule: "Hybrid archival PDF/A-3 carrying synchronized UN/CEFACT CII XML ready for Chorus Pro & PDP intake." },
        { code: "Décret 2022", field: "Delivery Address & Operation Category", rule: "Distinguish goods vs. services (livraison de biens / prestation de services) and VAT-on-debits option if applicable." },
      ],
      retentionRule: "6 years tax audit retention (LPF Art. L102 B) and 10 years commercial code retention (Code de commerce Art. L123-22).",
      effectiveWindow: "Receive: Sept 1, 2026 · SME Issue: Sept 1, 2027",
      legalBoundary: "Generates compliant Factur-X PDF/A-3 + CII XML locally; direct transmission to Chorus Pro or an accredited PDP requires uploading the exported file to your registered platform.",
    };
  }

  if (
    s === "japan-qualified-invoice-maker" ||
    s === "japan-ryoshusho-receipt-generator" ||
    s === "japan-kyuyo-meisai-payslip"
  ) {
    return {
      jurisdiction: "Japan (JP) — National Tax Agency (国税庁)",
      statuteBadge: "インボイス制度 · 電子帳簿保存法 · 消費税法",
      authorityTitle: "Japan Qualified Invoice (適格請求書) & Electronic Book Preservation Policy",
      summary:
        "Since October 1, 2023, Japanese B2B buyers require a compliant Qualified Invoice (適格請求書) or Qualified Simplified Receipt (適格簡易請求書/領収書) carrying an NTA T+13-digit registration number and separated 8%/10% consumption tax totals to claim input tax credits (仕入税額控除).",
      mandatoryFields: [
        { code: "T + 13桁", field: "登録番号 (NTA Registration Number)", rule: "Validates T + 13 digits format required on 適格請求書 and 領収書 for corporate buyers." },
        { code: "8% / 10%", field: "税率ごとに区分した合計額 (Split Tax Buckets)", rule: "Automatically separates 8% reduced-rate food/newspaper items (※軽減税率対象) from 10% standard-rate totals." },
        { code: "端数処理", field: "One-Per-Rate Tax Rounding Rule", rule: "NTA mandates rounding consumption tax once per tax rate per invoice (not per line item) — enforced automatically." },
        { code: "電子取引", field: "電子帳簿保存法 & 印紙税 Distinction", rule: "Electronic PDF 領収書 are exempt from physical revenue stamps (収入印紙), and must be archived electronically with searchable date/amount/counterparty." },
      ],
      retentionRule: "7 years statutory tax retention (corporations: 7–10 years under 法人税法 / 電子帳簿保存法 electronic transaction rules).",
      effectiveWindow: "Active since Oct 2023 (Invoice System) & Jan 2024 (電帳法)",
      legalBoundary: "Validates T+13 syntax locally; verify active registration status on the NTA (国税庁適格請求書発行事業者公表サイト) and consult your zeirishi for payroll/social insurance filings.",
    };
  }

  if (s === "uk-vat-invoice-template") {
    return {
      jurisdiction: "United Kingdom (UK) — HMRC VAT",
      statuteBadge: "HMRC VAT Notice 700 · Making Tax Digital",
      authorityTitle: "UK HMRC VAT Invoice & Making Tax Digital (MTD) Requirements",
      summary:
        "UK VAT-registered businesses issuing supplies over £250 must provide a full VAT invoice meeting HMRC VAT Notice 700 §16.3, showing GB VAT registration number, tax point (time of supply), and separate VAT rate totals (20% standard, 5% reduced, 0% zero-rated).",
      mandatoryFields: [
        { code: "GB VAT ID", field: "9-Digit HMRC VAT Registration Number", rule: "Mandatory on all taxable B2B VAT invoices issued by UK VAT-registered entities." },
        { code: "Tax Point", field: "Time of Supply & Invoice Date", rule: "Both issue date and tax point date when different, plus unique sequential invoice number." },
        { code: "20%/5%/0%", field: "Per-Rate Net & VAT Summary", rule: "Unit prices excluding VAT, applicable VAT rate per line, total net excluding VAT, and total VAT payable in GBP." },
        { code: "MTD Ready", field: "Digital Recordkeeping Structure", rule: "Clean machine-readable PDF/CSV output suitable for HMRC Making Tax Digital (MTD) software archives." },
      ],
      retentionRule: "6 years mandatory HMRC VAT record retention (10 years for VAT MOSS / OSS records).",
      effectiveWindow: "Current HMRC VAT Notice 700 & MTD",
      legalBoundary: "Does not submit MTD VAT returns directly to HMRC; retain exported PDFs inside your MTD-compatible accounting ledger.",
    };
  }

  if (s === "spain-factura-verifactu-template") {
    return {
      jurisdiction: "Spain (ES) — AEAT Factura & VeriFactu",
      statuteBadge: "RD 1619/2012 · RD 1007/2023 (VeriFactu)",
      authorityTitle: "Spain Statutory Factura (NIF/CIF, IVA, IRPF) & VeriFactu Transition Rules",
      summary:
        "Spanish invoices under Real Decreto 1619/2012 require seller and buyer NIF/CIF, sequential Serie + Número, itemised IVA (21% / 10% / 4%) and optional IRPF withholding for autónomos. Under RD 1007/2023 (VeriFactu), Spain is phasing in tamper-evident billing software rules and QR verification for Spanish tax-resident issuers.",
      mandatoryFields: [
        { code: "NIF / CIF", field: "Spanish Tax Identification (NIF/NIE/CIF)", rule: "Both issuer and recipient Spanish NIF/CIF plus full fiscal addresses (Domicilio fiscal)." },
        { code: "Serie + Nº", field: "Correlative Invoice Numbering", rule: "Unbroken chronological numbering per series (e.g. F-2026-0001) plus Fecha de expedición and Fecha de operación." },
        { code: "IVA / IRPF", field: "Base Imponible, Cuota IVA & IRPF", rule: "Clear separation of net tax base, applicable IVA rate (21%/10%/4%), and autónomo IRPF deduction where applicable." },
        { code: "VeriFactu", field: "AEAT Integrity Readiness Notice", rule: "Clean structured layout for cross-border & draft invoices; Spanish resident issuers subject to RD 1007/2023 must register final chained hashes via certified SIF/VeriFactu software." },
      ],
      retentionRule: "4 years under Ley General Tributaria (6 years under Código de Comercio Art. 30).",
      effectiveWindow: "RD 1619/2012 Active · VeriFactu & Crea y Crece Rollout 2027–2028",
      legalBoundary: "DocCraftly does not transmit real-time VeriFactu XML hash chains to AEAT; use certified Spanish SIF software when direct AEAT VeriFactu submission is legally required.",
    };
  }

  if (s === "brazil-recibo-pagamento-pdf") {
    return {
      jurisdiction: "Brazil (BR) — Código Civil & Receita Federal",
      statuteBadge: "Art. 320 Código Civil · CPF/CNPJ",
      authorityTitle: "Brazil Recibo de Pagamento (Quitação) Legal Proof Rules",
      summary:
        "Under Article 320 of the Brazilian Civil Code (Código Civil), a valid Recibo de Pagamento proving settlement (quitação) must specify the amount in BRL, payment purpose, payer/payee full names with CPF or CNPJ, date, and place of signature.",
      mandatoryFields: [
        { code: "CPF / CNPJ", field: "Payer & Payee Federal Tax IDs", rule: "11-digit CPF (individual) or 14-digit CNPJ (company) for both issuer and payer." },
        { code: "Art. 320 CC", field: "Value, Purpose & Quitação Wording", rule: "Exact BRL amount, clear description of services/goods settled, payment method (PIX / TED / Boleto), and date/city." },
        { code: "NF-e Note", field: "Recibo vs. Nota Fiscal Boundary", rule: "Clearly distinguishes a civil payment receipt (Recibo) from municipal NFS-e / state NF-e tax invoices." },
        { code: "PIX Ready", field: "Clear Settlement Reference", rule: "Includes structured reference ID for matching against PIX/bank statements and Receita Federal Carnê-Leão / IRPF records." },
      ],
      retentionRule: "5 years statutory tax retention under Código Tributário Nacional (CTN Art. 173).",
      effectiveWindow: "Active Brazilian Civil & Tax Law",
      legalBoundary: "A Recibo proves payment receipt under Art. 320 CC; it does not replace municipal NFS-e or state NF-e where a formal Nota Fiscal Eletrônica is mandated.",
    };
  }

  if (
    s === "commercial-invoice-export-pdf" ||
    s === "export-packing-list-generator" ||
    s === "proforma-invoice-template"
  ) {
    return {
      jurisdiction: "International Customs & Cross-Border Trade",
      statuteBadge: "Incoterms 2020 · WCO HS-6 · Customs Clearance",
      authorityTitle: "International Commercial Invoice, Packing List & Customs Clearance Policy",
      summary:
        "Air couriers (DHL, FedEx, UPS) and customs brokers reject export paperwork missing 6–10 digit HS tariff codes, Country of Origin, Incoterms 2020 delivery terms, or net/gross carton weight reconciliation between the Commercial Invoice and Packing List.",
      mandatoryFields: [
        { code: "HS / HTS", field: "6–10 Digit Harmonized System Code", rule: "Mandatory per line item for customs duty assessment across EU TARIC, US HTSUS, and Japan Customs." },
        { code: "Incoterms", field: "ICC Incoterms 2020 (EXW/FOB/CIF/DAP/DDP)", rule: "Explicitly assigns freight, insurance, and import-duty liability between exporter and consignee." },
        { code: "Origin/EORI", field: "Country of Origin & Exporter EORI / Tax ID", rule: "Required for preferential tariff verification and EU/UK/US customs declarations." },
        { code: "Net/Gross kg", field: "Weight & Carton Reconciliation", rule: "Exact carton count, net weight (kg), and gross weight (kg) matching air waybill / bill of lading manifests." },
      ],
      retentionRule: "5–7 years customs audit retention (5 years US CBP 19 CFR 163; 3–10 years EU Union Customs Code Art. 51).",
      effectiveWindow: "ICC Incoterms 2020 · WCO HS 2022/2027",
      legalBoundary: "Generates customs-ready commercial PDFs; exporters remain responsible for accurate HS classification, dual-use export controls, and Certificates of Origin.",
    };
  }

  if (s === "saas-b2b-vat-reverse-charge") {
    return {
      jurisdiction: "EU Cross-Border B2B & International SaaS",
      statuteBadge: "EU VAT Directive Art. 196 · Reverse Charge (AE)",
      authorityTitle: "EU Cross-Border B2B Reverse Charge (0% VAT) Statutory Rules",
      summary:
        "Under Articles 44 and 196 of the EU VAT Directive (2006/112/EC), cross-border B2B services between VAT-registered businesses in different EU Member States are billed at 0% VAT using the Reverse Charge mechanism — provided both VAT IDs and the mandatory Reverse Charge legend appear on the invoice.",
      mandatoryFields: [
        { code: "BT-31/BT-48", field: "Seller & Buyer Valid EU VAT IDs", rule: "Both supplier and customer VAT numbers must be displayed and verified via EU VIES prior to billing." },
        { code: "Cat: AE", field: "EN 16931 CategoryCode AE + VATEX-EU-AE", rule: "Machine-readable CII XML encodes CategoryCode 'AE', 0.00% rate, and VATEX-EU-AE exemption reason code." },
        { code: "Art. 226(11a)", field: "Mandatory 'Reverse Charge' Wording", rule: "Explicit legal legend ('Reverse charge — VAT payable by recipient under EU VAT Directive Art. 196')." },
        { code: "EC Sales", field: "Recapitulative Statement Readiness", rule: "Structured net totals and buyer VAT ID ready for monthly/quarterly EC Sales List (ZM / DES) reporting." },
      ],
      retentionRule: "6–10 years depending on supplier Member State (plus VIES check timestamp proof).",
      effectiveWindow: "EU VAT Directive 2006/112/EC + ViDA 2025–2030",
      legalBoundary: "Always verify the buyer's VAT ID on the official European Commission VIES portal before applying 0% Reverse Charge.",
    };
  }

  return {
    jurisdiction: `${tpl.region} — Commercial B2B Billing`,
    statuteBadge: `${tpl.standard} · Audit-Ready`,
    authorityTitle: `${tpl.region} Commercial Document & Tax Recordkeeping Policy`,
    summary:
      `Commercial invoices, purchase orders, timesheets, progress bills, and payment receipts in ${tpl.region} must maintain sequential numbering, unambiguous party identification, line-item math reconciliation, and clear payment terms to hold up during tax audits and client AP approval.`,
    mandatoryFields: [
      { code: "ID / Date", field: "Sequential Document # & Issue/Due Dates", rule: "Chronological reference numbering with explicit issue date, service period, and settlement deadline." },
      { code: "Tax ID", field: "Legal Entity Names & Tax Registration", rule: "Full legal supplier and client names, physical billing addresses, and applicable EIN / VAT / ABN / Tax ID." },
      { code: "Math Check", field: "Itemized Subtotal, Tax & Gross Proof", rule: "Per-line unit prices, quantities, separated tax rates, and verified grand total with zero rounding drift." },
      { code: "Settlement", field: "Payment Instructions & Proof Trail", rule: "Clear IBAN / ACH / wire details, PO/project reference, and immutable PDF output for AP archiving." },
    ],
    retentionRule: "5–7 years standard statutory business & tax bookkeeping retention (IRS 3–7 yrs / HMRC 6 yrs / EU 6–10 yrs).",
    effectiveWindow: "Current International B2B Accounting Standards",
    legalBoundary: "Verify industry-specific withholding taxes, construction retainage statutes, or local sales-tax nexus obligations with a qualified accountant.",
  };
}
