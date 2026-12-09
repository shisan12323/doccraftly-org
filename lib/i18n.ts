export type LocaleCode = "en" | "de" | "fr" | "ja" | "es" | "pt";

export const SUPPORTED_LOCALES: LocaleCode[] = ["en", "de", "fr", "ja", "es", "pt"];
export const NON_DEFAULT_LOCALES: Exclude<LocaleCode, "en">[] = ["de", "fr", "ja", "es", "pt"];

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
}

export const LOCALE_MAP: Record<LocaleCode, LocaleMeta> = {
  en: {
    code: "en",
    label: "EN",
    nativeName: "English",
    href: "/",
    htmlLang: "en",
    heroBadge: "EU EN 16931 · ZUGFeRD 2.3 · XRechnung 3.0 · Japan Qualified Invoice",
    heroTitle: "Compliance Invoice & EU E-Invoice Workbench",
    heroSubtitle:
      "Generate valid UN/CEFACT CII XML embedded in PDF/A-3, scannable EPC GiroCode SEPA QR codes, Japan Qualified Invoices, and Export Packing Lists directly in your browser.",
    ctaWorkbench: "Start Creating Now",
    ctaPricing: "One-Time Credit Packs",
    navWorkbench: "Workbench",
    navTemplates: "28 Templates",
    navValidator: "XML Validator",
    navPricing: "Pricing",
    navLibrary: "Library",
    navSignIn: "Sign In",
    complianceHeading: "Built for Statutory Invoicing Mandates",
    templatesHeading: "28 Compliance Invoice & Trade Document Templates",
    defaultTemplateSlug: "zugferd-invoice-generator",
  },
  de: {
    code: "de",
    label: "DE",
    nativeName: "Deutsch",
    href: "/de",
    htmlLang: "de",
    heroBadge: "E-Rechnung Pflicht 2025–2027 · ZUGFeRD 2.3 · XRechnung 3.0 · GiroCode",
    heroTitle: "E-Rechnung Generator für ZUGFeRD 2.3 & XRechnung 3.0",
    heroSubtitle:
      "Erstellen Sie EN-16931-konforme E-Rechnungen als PDF/A-3 mit eingebetteter factur-x.xml, scannbarem EPC-GiroCode SEPA-QR und kostenloser XML-Prüfung direkt im Browser.",
    ctaWorkbench: "E-Rechnung erstellen",
    ctaPricing: "Einmalige Credit-Pakete",
    navWorkbench: "Werkbank",
    navTemplates: "28 Vorlagen",
    navValidator: "XML-Prüfer",
    navPricing: "Preise",
    navLibrary: "Archiv",
    navSignIn: "Anmelden",
    complianceHeading: "Bereit für die deutsche B2B-E-Rechnungspflicht",
    templatesHeading: "28 Vorlagen für E-Rechnungen, Export & Lohnabrechnung",
    defaultTemplateSlug: "zugferd-invoice-generator",
  },
  fr: {
    code: "fr",
    label: "FR",
    nativeName: "Français",
    href: "/fr",
    htmlLang: "fr",
    heroBadge: "Facture Électronique 2026 · Factur-X EN 16931 · XML CII · SEPA QR",
    heroTitle: "Générateur Factur-X & Facture Électronique 2026",
    heroSubtitle:
      "Produisez des factures hybrides PDF/A-3 avec XML UN/CEFACT CII conforme à la norme EN 16931, QR SEPA GiroCode et validation instantanée des champs BT.",
    ctaWorkbench: "Créer une Factur-X",
    ctaPricing: "Packs de Crédits Uniques",
    navWorkbench: "Atelier",
    navTemplates: "28 Modèles",
    navValidator: "Validateur XML",
    navPricing: "Tarifs",
    navLibrary: "Bibliothèque",
    navSignIn: "Connexion",
    complianceHeading: "Conforme à la réforme Facture Électronique 2026",
    templatesHeading: "28 Modèles de Factures Conformes & Documents Export",
    defaultTemplateSlug: "factur-x-invoice-maker",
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
    navTemplates: "28テンプレート",
    navValidator: "XML検証",
    navPricing: "料金",
    navLibrary: "保存一覧",
    navSignIn: "ログイン",
    complianceHeading: "インボイス制度・越境B2B請求書に完全対応",
    templatesHeading: "28種類の法定請求書・領収書・貿易書類テンプレート",
    defaultTemplateSlug: "japan-qualified-invoice-maker",
  },
  es: {
    code: "es",
    label: "ES",
    nativeName: "Español",
    href: "/es",
    htmlLang: "es",
    heroBadge: "Factura Electrónica UE EN 16931 · VeriFactu · Factura Comercial",
    heroTitle: "Generador de Factura Electrónica EN 16931 y VeriFactu",
    heroSubtitle:
      "Crea facturas electrónicas con XML UN/CEFACT CII incrustado en PDF/A-3, códigos QR SEPA GiroCode, facturas de exportación y recibos listos para auditoría.",
    ctaWorkbench: "Crear Factura Ahora",
    ctaPricing: "Paquetes de Créditos",
    navWorkbench: "Panel",
    navTemplates: "28 Plantillas",
    navValidator: "Validador XML",
    navPricing: "Precios",
    navLibrary: "Archivo",
    navSignIn: "Acceder",
    complianceHeading: "Diseñado para Facturación Electrónica Europea e Internacional",
    templatesHeading: "28 Plantillas de Facturas y Documentos Comerciales",
    defaultTemplateSlug: "spain-factura-verifactu-template",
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
    navTemplates: "28 Modelos",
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
