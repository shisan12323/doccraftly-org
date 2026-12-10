export type LocaleCode =
  | "en"
  | "de"
  | "fr"
  | "es"
  | "pl"
  | "nl"
  | "it"
  | "sv"
  | "nb"
  | "da"
  | "fi"
  | "ja"
  | "pt";

export const SUPPORTED_LOCALES: LocaleCode[] = [
  "en",
  "de",
  "fr",
  "es",
  "pl",
  "nl",
  "it",
  "sv",
  "nb",
  "da",
  "fi",
  "ja",
  "pt",
];

export const NON_DEFAULT_LOCALES: Exclude<LocaleCode, "en">[] = [
  "de",
  "fr",
  "es",
  "pl",
  "nl",
  "it",
  "sv",
  "nb",
  "da",
  "fi",
  "ja",
  "pt",
];

export interface LocaleMeta {
  code: LocaleCode;
  label: string;
  nativeName: string;
  href: string;
  htmlLang: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaWorkbench: string;
  ctaPricing: string;
  navWorkbench: string;
  navTemplates: string;
  navValidator: string;
  navPricing: string;
  navLibrary: string;
  navSignIn: string;
  complianceHeading: string;
  templatesHeading: string;
  defaultTemplateSlug: string;
  featuredViewerPath?: string;
  featuredViewerLabel?: string;
}

export const LOCALE_MAP: Record<LocaleCode, LocaleMeta> = {
  en: {
    code: "en",
    label: "EN",
    nativeName: "English",
    href: "/",
    htmlLang: "en",
    heroBadge: "EU EN 16931 · ZUGFeRD 2.3 · XRechnung 3.0 · Nordic EHF / OIOUBL / Finvoice",
    heroTitle: "Compliance Invoice & EU E-Invoice Workbench",
    heroSubtitle:
      "Generate valid UN/CEFACT CII XML embedded in PDF/A-3, scannable EPC GiroCode SEPA QR codes, Japan Qualified Invoices, and parse European & Nordic XML/.p7m e-invoices locally.",
    ctaWorkbench: "Start Creating Now",
    ctaPricing: "One-Time Credit Packs",
    navWorkbench: "Workbench",
    navTemplates: "28 Templates",
    navValidator: "XML Validator",
    navPricing: "Pricing",
    navLibrary: "Library",
    navSignIn: "Sign In",
    complianceHeading: "Built for European, Nordic & Global Invoicing Mandates",
    templatesHeading: "28 Compliance Invoice & Trade Document Templates",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/xml-invoice-viewer",
    featuredViewerLabel: "Open Zero-Upload EU XML Viewer",
  },
  de: {
    code: "de",
    label: "DE",
    nativeName: "Deutsch",
    href: "/de",
    htmlLang: "de",
    heroBadge: "E-Rechnung Pflicht 2025–2027 · ZUGFeRD 2.3 · XRechnung 3.0 · GiroCode",
    heroTitle: "E-Rechnung Generator & Viewer für ZUGFeRD 2.3 & XRechnung 3.0",
    heroSubtitle:
      "Erstellen und prüfen Sie EN-16931-konforme E-Rechnungen als PDF/A-3 mit eingebetteter factur-x.xml, scannbarem EPC-GiroCode SEPA-QR und DATEV-Stapel-Export lokal im Browser.",
    ctaWorkbench: "E-Rechnung erstellen",
    ctaPricing: "Einmalige Credit-Pakete",
    navWorkbench: "Werkbank",
    navTemplates: "Vorlagen",
    navValidator: "XML-Prüfer",
    navPricing: "Preise",
    navLibrary: "Archiv",
    navSignIn: "Anmelden",
    complianceHeading: "Bereit für die deutsche B2B-E-Rechnungspflicht",
    templatesHeading: "28 Vorlagen für E-Rechnungen, Export & Lohnabrechnung",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/de/xrechnung-viewer",
    featuredViewerLabel: "XRechnung & ZUGFeRD Viewer öffnen",
  },
  fr: {
    code: "fr",
    label: "FR",
    nativeName: "Français",
    href: "/fr",
    htmlLang: "fr",
    heroBadge: "Facture Électronique 2026–2027 · Factur-X EN 16931 · XML CII · FEC",
    heroTitle: "Générateur & Lecteur Factur-X — Facture Électronique 2026",
    heroSubtitle:
      "Produisez et lisez des factures hybrides PDF/A-3 avec XML EN 16931, QR SEPA GiroCode et export FEC 18 colonnes 100 % local dans le navigateur.",
    ctaWorkbench: "Créer une Factur-X",
    ctaPricing: "Packs de Crédits Uniques",
    navWorkbench: "Atelier",
    navTemplates: "Modèles",
    navValidator: "Validateur XML",
    navPricing: "Tarifs",
    navLibrary: "Bibliothèque",
    navSignIn: "Connexion",
    complianceHeading: "Conforme à la réforme Facture Électronique 2026–2027",
    templatesHeading: "28 Modèles de Factures Conformes & Documents Export",
    defaultTemplateSlug: "factur-x-invoice-maker",
    featuredViewerPath: "/fr/lecteur-factur-x",
    featuredViewerLabel: "Ouvrir le Lecteur Factur-X & Export FEC",
  },
  es: {
    code: "es",
    label: "ES",
    nativeName: "Español",
    href: "/es",
    htmlLang: "es",
    heroBadge: "Facturae 3.2.2 · VeriFactu RD 1007/2023 · EN 16931 · QR SEPA",
    heroTitle: "Generador y Visor de Facturae XML, VeriFactu y Facturas EN 16931",
    heroSubtitle:
      "Abre archivos Facturae XML sin subir datos al servidor, genera facturas PDF/A-3 con XML EN 16931 y agrupa lotes mensuales en Excel contable al instante.",
    ctaWorkbench: "Crear Factura Ahora",
    ctaPricing: "Paquetes de Créditos",
    navWorkbench: "Panel",
    navTemplates: "Plantillas",
    navValidator: "Visor XML",
    navPricing: "Precios",
    navLibrary: "Archivo",
    navSignIn: "Acceder",
    complianceHeading: "Diseñado para Facturae, VeriFactu y Facturación Europea",
    templatesHeading: "28 Plantillas de Facturas y Documentos Comerciales",
    defaultTemplateSlug: "spain-factura-verifactu-template",
    featuredViewerPath: "/es/visor-facturae-xml",
    featuredViewerLabel: "Abrir Visor Facturae XML sin subida",
  },
  pl: {
    code: "pl",
    label: "PL",
    nativeName: "Polski",
    href: "/pl",
    htmlLang: "pl",
    heroBadge: "KSeF FA(2)/FA(3) XML · EN 16931 · 100% Lokalnie (RODO)",
    heroTitle: "Czytnik Faktur KSeF XML oraz Generator Faktur UE EN 16931",
    heroSubtitle:
      "Otwieraj faktury KSeF FA(3) i Peppol XML lokalnie w przeglądarce bez wysyłania na serwer, sprawdzaj numer NIP i eksportuj zbiorcze zestawienia Excel oraz czyste PDF.",
    ctaWorkbench: "Otwórz narzędzie",
    ctaPricing: "Jednorazowe Pakiety",
    navWorkbench: "Panel",
    navTemplates: "Szablony",
    navValidator: "Czytnik KSeF",
    navPricing: "Cennik",
    navLibrary: "Biblioteka",
    navSignIn: "Zaloguj się",
    complianceHeading: "Gotowe na obowiązkowy KSeF i standard EN 16931",
    templatesHeading: "28 Szablonów Faktur i Dokumentów Handlowych",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/pl/czytnik-ksef-xml",
    featuredViewerLabel: "Otwórz Czytnik KSeF XML FA(3)",
  },
  nl: {
    code: "nl",
    label: "NL",
    nativeName: "Nederlands",
    href: "/nl",
    htmlLang: "nl",
    heroBadge: "Peppol BIS 3.0 · UBL 2.1 · België 2026 & Nederland · AVG-proof",
    heroTitle: "Peppol BIS 3.0 & UBL Factuur Viewer en EN 16931 Generator",
    heroSubtitle:
      "Open Peppol- en UBL-XML-facturen 100% lokaal in je browser zonder upload, controleer BTW-nummers en IBAN en exporteer hele maandbundels naar Excel of PDF.",
    ctaWorkbench: "Direct starten",
    ctaPricing: "Eenmalige Credits",
    navWorkbench: "Werkbank",
    navTemplates: "Sjablonen",
    navValidator: "Peppol Viewer",
    navPricing: "Prijzen",
    navLibrary: "Archief",
    navSignIn: "Inloggen",
    complianceHeading: "Klaar voor Belgische Peppol-verplichting & Nederlandse UBL",
    templatesHeading: "28 Zakelijke Factuur- & Exportsjablonen",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/nl/peppol-xml-viewer",
    featuredViewerLabel: "Open Peppol BIS 3.0 XML Viewer",
  },
  it: {
    code: "it",
    label: "IT",
    nativeName: "Italiano",
    href: "/it",
    htmlLang: "it",
    heroBadge: "FatturaPA .P7M & XML SDI · GDPR 100% Locale · PDF & Excel",
    heroTitle: "Aprire File .P7M Fattura Elettronica e Generatore EN 16931",
    heroSubtitle:
      "Decifra buste firmate .xml.p7m e FatturaPA XML localmente nel browser senza inviare file ai server, verifica Partita IVA e Codice Destinatario ed esporta PDF e Excel.",
    ctaWorkbench: "Inizia ora",
    ctaPricing: "Pacchetti Crediti",
    navWorkbench: "Strumento",
    navTemplates: "Modelli",
    navValidator: "Apri .P7M",
    navPricing: "Prezzi",
    navLibrary: "Archivio",
    navSignIn: "Accedi",
    complianceHeading: "Progettato per FatturaPA SDI e Fatturazione Europea",
    templatesHeading: "28 Modelli di Fatture e Documenti Commerciali",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/it/aprire-file-p7m",
    featuredViewerLabel: "Apri File .P7M Fattura Elettronica",
  },
  sv: {
    code: "sv",
    label: "SV",
    nativeName: "Svenska",
    href: "/sv",
    htmlLang: "sv",
    heroBadge: "Peppol BIS 3.0 · Svefaktura · UBL XML · 100 % Lokalt (GDPR)",
    heroTitle: "Peppol BIS 3.0 & XML-Faktura Visare och EN 16931 Verktyg",
    heroSubtitle:
      "Öppna svenska Peppol- och UBL-fakturor direkt i webbläsaren utan filuppladdning, kontrollera moms och OCR/IBAN och sammanställ hela månadens fakturor till Excel och PDF.",
    ctaWorkbench: "Börja nu",
    ctaPricing: "Engångskrediter",
    navWorkbench: "Verktyg",
    navTemplates: "Mallar",
    navValidator: "Peppol-visare",
    navPricing: "Priser",
    navLibrary: "Arkiv",
    navSignIn: "Logga in",
    complianceHeading: "Anpassat för svensk e-faktura, Peppol BIS 3.0 och bokföring",
    templatesHeading: "28 Mallar för E-fakturor, Export & Affärsdokument",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/sv/peppol-faktura-visare",
    featuredViewerLabel: "Öppna Peppol & Svefaktura XML-visare",
  },
  nb: {
    code: "nb",
    label: "NB",
    nativeName: "Norsk",
    href: "/nb",
    htmlLang: "nb",
    heroBadge: "EHF 3.0 · Peppol BIS 3.0 · MVA & Org.nr · 100 % Lokalt (GDPR)",
    heroTitle: "EHF 3.0 Faktura Visning, XML til PDF & EN 16931 Arbeidsbenk",
    heroSubtitle:
      "Les norske EHF 3.0- og Peppol-fakturaer lokalt i nettleseren uten opplasting, valider organisasjonsnummer (Mod-11), MVA og KID og eksporter til Excel eller ren PDF.",
    ctaWorkbench: "Start nå",
    ctaPricing: "Engangspakker",
    navWorkbench: "Verktøy",
    navTemplates: "Maler",
    navValidator: "EHF-viser",
    navPricing: "Priser",
    navLibrary: "Arkiv",
    navSignIn: "Logg inn",
    complianceHeading: "Bygget for norsk EHF 3.0, Bokføringsloven og Peppol",
    templatesHeading: "28 Maler for Faktura, Eksport og Regnskapsdokumenter",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/nb/ehf-faktura-visning",
    featuredViewerLabel: "Åpne EHF 3.0 Faktura-viser",
  },
  da: {
    code: "da",
    label: "DA",
    nativeName: "Dansk",
    href: "/da",
    htmlLang: "da",
    heroBadge: "OIOUBL · NemHandel · Peppol BIS 3.0 · CVR & Moms · 100 % Lokalt",
    heroTitle: "OIOUBL & NemHandel XML Faktura Viewer og EN 16931 Værktøj",
    heroSubtitle:
      "Åbn danske OIOUBL- og Peppol-fakturaer lokalt i browseren uden server-upload, verificer 8-cifret CVR-nummer og moms og saml hele månedens bilag i Excel og PDF.",
    ctaWorkbench: "Kom i gang",
    ctaPricing: "Engangskreditter",
    navWorkbench: "Værktøj",
    navTemplates: "Skabeloner",
    navValidator: "OIOUBL Viewer",
    navPricing: "Priser",
    navLibrary: "Arkiv",
    navSignIn: "Log ind",
    complianceHeading: "Klar til dansk Bogføringslov, OIOUBL og NemHandel",
    templatesHeading: "28 Skabeloner til Fakturaer, Eksport og Bilag",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/da/oioubl-faktura-viewer",
    featuredViewerLabel: "Åbn OIOUBL & NemHandel Viewer",
  },
  fi: {
    code: "fi",
    label: "FI",
    nativeName: "Suomi",
    href: "/fi",
    htmlLang: "fi",
    heroBadge: "Finvoice 3.0 · Peppol BIS 3.0 · ALV 25,5 % · Y-tunnus · 100 % Paikallinen",
    heroTitle: "Finvoice 3.0 XML-lukija, Verkkolasku PDF:ksi & EN 16931",
    heroSubtitle:
      "Avaa suomalaiset Finvoice 3.0- ja Peppol-verkkolaskut paikallisesti selaimessa ilman tiedostojen lähetystä, tarkista Y-tunnus, ALV ja viitenumero ja vie Exceliin tai PDF:ksi.",
    ctaWorkbench: "Aloita nyt",
    ctaPricing: "Kertamaksupaketit",
    navWorkbench: "Työkalu",
    navTemplates: "Pohjat",
    navValidator: "Finvoice-lukija",
    navPricing: "Hinnat",
    navLibrary: "Arkisto",
    navSignIn: "Kirjaudu",
    complianceHeading: "Suunniteltu suomalaiseen Finvoice 3.0- ja kirjanpitokäyttöön",
    templatesHeading: "28 Lasku- ja Kauppa-asiakirjapohjaa",
    defaultTemplateSlug: "zugferd-invoice-generator",
    featuredViewerPath: "/fi/finvoice-xml-lukija",
    featuredViewerLabel: "Avaa Finvoice 3.0 XML-lukija",
  },
  ja: {
    code: "ja",
    label: "JA",
    nativeName: "日本語",
    href: "/ja",
    htmlLang: "ja",
    heroBadge: "インボイス制度対応 · 適格請求書 · 領収書 · 8%/10%消費税自動区分",
    heroTitle: "適格請求書（インボイス）・領収書・EU電子請求書作成ツール",
    heroSubtitle:
      "T＋13桁の登録番号チェックと8%軽減税率・10%標準税率の自動計算に対応。適格請求書、領収書、給与明細、輸出インボイスをブラウザ上で即時にPDF出力できます。",
    ctaWorkbench: "今すぐ作成する",
    ctaPricing: "買い切りクレジットパック",
    navWorkbench: "作成ツール",
    navTemplates: "テンプレート",
    navValidator: "XML検証",
    navPricing: "料金",
    navLibrary: "保存一覧",
    navSignIn: "ログイン",
    complianceHeading: "インボイス制度・越境B2B請求書に完全対応",
    templatesHeading: "28種類の法定請求書・領収書・貿易書類テンプレート",
    defaultTemplateSlug: "japan-qualified-invoice-maker",
  },
  pt: {
    code: "pt",
    label: "PT",
    nativeName: "Português",
    href: "/pt",
    htmlLang: "pt",
    heroBadge: "Fatura Eletrónica UE EN 16931 · Recibo de Pagamento · Exportação",
    heroTitle: "Gerador de Faturas EN 16931, Recibos e Documentos Comerciais",
    heroSubtitle:
      "Gere faturas PDF/A-3 com XML EN 16931 embutido, QR SEPA GiroCode, recibos de pagamento profissionais e faturas comerciais de exportação diretamente no navegador.",
    ctaWorkbench: "Criar Documento",
    ctaPricing: "Pacotes de Créditos",
    navWorkbench: "Painel",
    navTemplates: "Modelos",
    navValidator: "Validador XML",
    navPricing: "Preços",
    navLibrary: "Arquivo",
    navSignIn: "Entrar",
    complianceHeading: "Conformidade Fiscal para Europa, Brasil e Comércio Exterior",
    templatesHeading: "28 Modelos de Faturas, Recibos e Packing Lists",
    defaultTemplateSlug: "brazil-recibo-pagamento-pdf",
  },
};

export function isSupportedLocale(value: string): value is LocaleCode {
  return (SUPPORTED_LOCALES as string[]).includes(value);
}
