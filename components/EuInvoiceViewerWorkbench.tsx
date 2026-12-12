"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderUp,
  Layers,
  Lock,
  QrCode,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  buildBatchCsv,
  buildBatchExcelXml,
  buildDatevExtfCsv,
  buildFrenchFecTxt,
  buildZipArchive,
  getSampleXmlByFormat,
  parseDroppedInvoiceFile,
  parseEuInvoiceXml,
  parsedInvoiceToDocumentPayload,
  verifyIbanMod97,
  type EuInvoiceFormat,
  type ParsedEuInvoice,
} from "@/lib/eu-viewer-engine";
import { renderGiroCodeSvg } from "@/lib/girocode";
import { buildCompliancePdf } from "@/lib/pdf-builder";
import { PaywallModal } from "@/components/PaywallModal";
import { loadDraftState, saveDraftState, trackFunnelEvent } from "@/lib/tracking";

export type ViewerLocaleCode = "de" | "fr" | "it" | "pl" | "nl" | "es" | "sv" | "nb" | "da" | "fi" | "ro" | "hr" | "el" | "sk" | "en";

export interface ViewerUiLabels {
  privacyBadge: string;
  noLoginHint: string;
  tabSingle: string;
  tabBatch: string;
  dropTitle: string;
  dropSubtitle: string;
  btnSelectFiles: string;
  btnLoadSample: string;
  btnLoadBatchSample: string;
  btnDraftPdf: string;
  btnCleanPdf: string;
  btnDownloadXml: string;
  btnInspectXml: string;
  btnHideXml: string;
  btnClear: string;
  btnBatchExcel: string;
  btnBatchCsv: string;
  btnBatchDatev: string;
  btnBatchFec: string;
  btnBatchZip: string;
  emptyHint: string;
  invoiceWord: string;
  issueLabel: string;
  dueLabel: string;
  sellerLabel: string;
  buyerLabel: string;
  vatLabel: string;
  colDesc: string;
  colQty: string;
  colUnit: string;
  colVat: string;
  colNet: string;
  netSubtotal: string;
  vatTotal: string;
  totalPayable: string;
  giroTitle: string;
  giroSub: string;
  copiedLabel: string;
  copyIban: string;
  copyInvNo: string;
  copyAmount: string;
  kpiCount: string;
  kpiNet: string;
  kpiVat: string;
  kpiGross: string;
  batchBarTitle: string;
  avgScoreLabel: string;
  colDate: string;
  colInvNo: string;
  colVendor: string;
  colAction: string;
  btnInspectRow: string;
  ctaGetPack: string;
}

const LOCALE_UI: Record<ViewerLocaleCode, ViewerUiLabels> = {
  en: {
    privacyBadge: "100% Browser-Local · GDPR Compliant · 0 Bytes Uploaded",
    noLoginHint: "No Login Required for Preview",
    tabSingle: "Single Invoice Viewer & Audit",
    tabBatch: "Batch Aggregator (10–100 XML → Excel / DATEV / FEC / ZIP)",
    dropTitle: "Drop XML, .P7M, or ZUGFeRD / Factur-X PDF files here",
    dropSubtitle: "Supports XRechnung, ZUGFeRD (incl. FlateDecode), Factur-X, Italy FatturaPA (.p7m/.xml), Poland KSeF FA(3) & Belgium Peppol BIS 3.0",
    btnSelectFiles: "Select Invoice Files",
    btnLoadSample: "Load Sample File",
    btnLoadBatchSample: "Try 10-Invoice Batch",
    btnDraftPdf: "Free Draft PDF",
    btnCleanPdf: "Clean A4 PDF (1 Credit)",
    btnDownloadXml: "Download Extracted .XML",
    btnInspectXml: "Inspect Raw XML",
    btnHideXml: "Hide Raw XML",
    btnClear: "Clear",
    btnBatchExcel: "Export Excel Ledger (.xls)",
    btnBatchCsv: "Export CSV (.csv)",
    btnBatchDatev: "German DATEV EXTF (.csv)",
    btnBatchFec: "French FEC 18-Col (.txt)",
    btnBatchZip: "All Clean PDFs (.zip)",
    emptyHint: "Drop 1 file for instant human-readable preview, or drag 10–100 supplier invoices to aggregate a ready-to-book accounting ledger.",
    invoiceWord: "Invoice",
    issueLabel: "Issue",
    dueLabel: "Due",
    sellerLabel: "Seller / Supplier",
    buyerLabel: "Buyer / Recipient",
    vatLabel: "VAT / Tax ID",
    colDesc: "Description",
    colQty: "Qty",
    colUnit: "Unit Price",
    colVat: "VAT %",
    colNet: "Line Net",
    netSubtotal: "Net Subtotal",
    vatTotal: "VAT / Tax Total",
    totalPayable: "Total Payable",
    giroTitle: "Scan to Pay (EPC GiroCode SEPA QR)",
    giroSub: "Open your banking app & scan to pre-fill IBAN, amount, and reference.",
    copiedLabel: "Copied",
    copyIban: "Copy IBAN",
    copyInvNo: "Copy #",
    copyAmount: "Copy Total",
    kpiCount: "Invoices Parsed",
    kpiNet: "Aggregated Net",
    kpiVat: "Aggregated VAT",
    kpiGross: "Aggregated Gross",
    batchBarTitle: "One-Click Batch Accounting & PDF ZIP Export",
    avgScoreLabel: "Avg Compliance",
    colDate: "Date",
    colInvNo: "Invoice #",
    colVendor: "Vendor",
    colAction: "Action",
    btnInspectRow: "Inspect",
    ctaGetPack: "Get One-Time Credit Pack ($19)",
  },
  de: {
    privacyBadge: "100 % lokal im Browser · DSGVO-konform · 0 Bytes Server-Upload",
    noLoginHint: "Ohne Anmeldung nutzbar",
    tabSingle: "Einzelne E-Rechnung anzeigen & prüfen",
    tabBatch: "Stapel-Export (10–100 XML → DATEV / Excel / ZIP)",
    dropTitle: "XRechnung XML, ZUGFeRD PDF oder .P7M hier ablegen",
    dropSubtitle: "Erkennt XRechnung 3.0 (CII & UBL), komprimierte ZUGFeRD 2.3 PDF/A-3 (FlateDecode), Factur-X, Peppol, FatturaPA & KSeF.",
    btnSelectFiles: "Dateien auswählen",
    btnLoadSample: "Beispiel-Rechnung laden",
    btnLoadBatchSample: "10er-Monatsstapel testen",
    btnDraftPdf: "Entwurf-PDF kostenlos",
    btnCleanPdf: "Sauberes A4-PDF (1 Credit)",
    btnDownloadXml: "Original-.XML laden",
    btnInspectXml: "Roh-XML anzeigen",
    btnHideXml: "Roh-XML ausblenden",
    btnClear: "Leeren",
    btnBatchExcel: "Excel-Journal (.xls)",
    btnBatchCsv: "CSV exportieren (.csv)",
    btnBatchDatev: "DATEV EXTF Buchungsstapel",
    btnBatchFec: "Französisches FEC (.txt)",
    btnBatchZip: "Alle A4-PDFs als ZIP",
    emptyHint: "Ziehen Sie 1 Beleg für die Sofortprüfung oder 10–100 Lieferantenrechnungen für Ihren DATEV-/Excel-Monatsabschluss hinein.",
    invoiceWord: "Rechnung",
    issueLabel: "Datum",
    dueLabel: "Fällig",
    sellerLabel: "Verkäufer / Aussteller",
    buyerLabel: "Käufer / Empfänger",
    vatLabel: "USt-IdNr. / Steuernr.",
    colDesc: "Leistungsbeschreibung",
    colQty: "Menge",
    colUnit: "Einzelpreis",
    colVat: "MwSt. %",
    colNet: "Netto",
    netSubtotal: "Nettobetrag",
    vatTotal: "Umsatzsteuer",
    totalPayable: "Bruttobetrag",
    giroTitle: "GiroCode SEPA-QR zum Bezahlen",
    giroSub: "Mit der Banking-App scannen — IBAN, Betrag & Verwendungszweck werden vorausgefüllt.",
    copiedLabel: "Kopiert",
    copyIban: "IBAN kopieren",
    copyInvNo: "Nr. kopieren",
    copyAmount: "Betrag kopieren",
    kpiCount: "Geprüfte Belege",
    kpiNet: "Summe Netto",
    kpiVat: "Summe MwSt.",
    kpiGross: "Summe Brutto",
    batchBarTitle: "1-Klick Buchhaltungs- & PDF-ZIP-Stapel-Export",
    avgScoreLabel: "Ø Konformität",
    colDate: "Datum",
    colInvNo: "Rechnungsnr.",
    colVendor: "Lieferant",
    colAction: "Aktion",
    btnInspectRow: "Prüfen",
    ctaGetPack: "Einmal-Credit-Paket sichern (ab $19)",
  },
  fr: {
    privacyBadge: "100 % local dans le navigateur · Conforme RGPD · 0 octet envoyé",
    noLoginHint: "Sans inscription pour l'aperçu",
    tabSingle: "Lecteur Factur-X individuel & Audit",
    tabBatch: "Lot Comptable (10–100 XML → FEC / Excel / ZIP)",
    dropTitle: "Déposez vos fichiers Factur-X (.xml / .pdf) ou XML ici",
    dropSubtitle: "Lit Factur-X (y compris PDF/A-3 compressé FlateDecode), ZUGFeRD, XRechnung, Peppol BIS 3.0, FatturaPA (.p7m) et KSeF.",
    btnSelectFiles: "Choisir des fichiers",
    btnLoadSample: "Charger un exemple",
    btnLoadBatchSample: "Tester un lot de 10 factures",
    btnDraftPdf: "Brouillon PDF gratuit",
    btnCleanPdf: "PDF A4 propre (1 crédit)",
    btnDownloadXml: "Télécharger le .XML",
    btnInspectXml: "Voir le XML brut",
    btnHideXml: "Masquer le XML",
    btnClear: "Effacer",
    btnBatchExcel: "Journal Excel (.xls)",
    btnBatchCsv: "Exporter CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Export FEC 18 colonnes (.txt)",
    btnBatchZip: "Tous les PDF renommés (.zip)",
    emptyHint: "Déposez 1 facture pour un contrôle immédiat ou 10–100 factures fournisseurs pour générer votre FEC et tableau Excel.",
    invoiceWord: "Facture",
    issueLabel: "Émission",
    dueLabel: "Échéance",
    sellerLabel: "Vendeur / Fournisseur",
    buyerLabel: "Acheteur / Client",
    vatLabel: "N° TVA / SIREN",
    colDesc: "Désignation",
    colQty: "Qté",
    colUnit: "Prix unit.",
    colVat: "TVA %",
    colNet: "Montant HT",
    netSubtotal: "Total HT",
    vatTotal: "Total TVA",
    totalPayable: "Net à payer TTC",
    giroTitle: "QR SEPA GiroCode (Virement instantané)",
    giroSub: "Scannez avec votre appli bancaire pour pré-remplir l'IBAN et le montant.",
    copiedLabel: "Copié",
    copyIban: "Copier IBAN",
    copyInvNo: "Copier N°",
    copyAmount: "Copier TTC",
    kpiCount: "Factures analysées",
    kpiNet: "Total HT du lot",
    kpiVat: "Total TVA du lot",
    kpiGross: "Total TTC du lot",
    batchBarTitle: "Export Comptable FEC / Excel & Archive PDF ZIP",
    avgScoreLabel: "Score conformité",
    colDate: "Date",
    colInvNo: "N° Facture",
    colVendor: "Fournisseur",
    colAction: "Action",
    btnInspectRow: "Ouvrir",
    ctaGetPack: "Obtenir un pack unique ($19)",
  },
  it: {
    privacyBadge: "Decodifica .P7M / XML 100 % locale · Privacy GDPR · 0 byte inviati",
    noLoginHint: "Nessun account per l'anteprima",
    tabSingle: "Apri singola Fattura .P7M / XML",
    tabBatch: "Lotto Massivo (10–100 file → Excel / CSV / PDF ZIP)",
    dropTitle: "Trascina qui i file .xml.p7m, FatturaPA .xml o PDF/A-3",
    dropSubtitle: "Rimuove la firma CAdES (.p7m) localmente e legge FatturaPA SDI, XRechnung, ZUGFeRD, Factur-X, Peppol e KSeF.",
    btnSelectFiles: "Seleziona file .P7M / .XML",
    btnLoadSample: "Carica esempio FatturaPA",
    btnLoadBatchSample: "Prova lotto da 10 fatture",
    btnDraftPdf: "Bozza PDF gratuita",
    btnCleanPdf: "PDF A4 pulito (1 credito)",
    btnDownloadXml: "Scarica .XML estratto",
    btnInspectXml: "Ispeziona XML",
    btnHideXml: "Nascondi XML",
    btnClear: "Pulisci",
    btnBatchExcel: "Esporta registro Excel (.xls)",
    btnBatchCsv: "Esporta CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "FEC Francese (.txt)",
    btnBatchZip: "Tutti i PDF rinominati (.zip)",
    emptyHint: "Trascina 1 file per la lettura immediata o 10–100 fatture fornitori per creare il registro IVA in Excel e lo ZIP di PDF.",
    invoiceWord: "Fattura",
    issueLabel: "Data",
    dueLabel: "Scadenza",
    sellerLabel: "Cedente / Fornitore",
    buyerLabel: "Cessionario / Cliente",
    vatLabel: "Partita IVA / CF",
    colDesc: "Descrizione",
    colQty: "Q.tà",
    colUnit: "Prezzo unit.",
    colVat: "IVA %",
    colNet: "Imponibile",
    netSubtotal: "Totale Imponibile",
    vatTotal: "Totale IVA",
    totalPayable: "Totale Documento",
    giroTitle: "QR SEPA EPC per Bonifico Rapido",
    giroSub: "Inquadra con l'app della banca per precompilare IBAN, importo e causale.",
    copiedLabel: "Copiato",
    copyIban: "Copia IBAN",
    copyInvNo: "Copia N°",
    copyAmount: "Copia Totale",
    kpiCount: "Fatture lette",
    kpiNet: "Imponibile totale",
    kpiVat: "IVA totale",
    kpiGross: "Totale lordo",
    batchBarTitle: "Esportazione Massiva Excel, CSV & Pacchetto PDF ZIP",
    avgScoreLabel: "Conformità media",
    colDate: "Data",
    colInvNo: "N° Fattura",
    colVendor: "Fornitore",
    colAction: "Azione",
    btnInspectRow: "Apri",
    ctaGetPack: "Acquista crediti una tantum ($19)",
  },
  pl: {
    privacyBadge: "100 % lokalnie w przeglądarce · Zgodność z RODO · 0 bajtów wysłanych",
    noLoginHint: "Podgląd bez logowania",
    tabSingle: "Podgląd pojedynczej faktury KSeF",
    tabBatch: "Paczka KSeF (10–100 XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Upuść pliki KSeF XML (FA(2)/FA(3)) lub unijne XML tutaj",
    dropSubtitle: "Odczytuje polskie KSeF FA(2)/FA(3) z kontrolą NIP oraz XRechnung, ZUGFeRD, Factur-X, Peppol i FatturaPA (.p7m).",
    btnSelectFiles: "Wybierz pliki XML",
    btnLoadSample: "Wczytaj przykład KSeF FA(3)",
    btnLoadBatchSample: "Przetestuj paczkę 10 faktur",
    btnDraftPdf: "Darmowy szkic PDF",
    btnCleanPdf: "Czysty PDF A4 (1 kredyt)",
    btnDownloadXml: "Pobierz źródłowy .XML",
    btnInspectXml: "Podgląd kodu XML",
    btnHideXml: "Ukryj kod XML",
    btnClear: "Wyczyść",
    btnBatchExcel: "Eksport zestawienia Excel (.xls)",
    btnBatchCsv: "Eksport CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Francuski FEC (.txt)",
    btnBatchZip: "Wszystkie PDF w ZIP",
    emptyHint: "Upuść 1 plik XML, aby natychmiast zobaczyć fakturę A4, lub 10–100 faktur, aby wygenerować zestawienie Excel i paczkę PDF ZIP.",
    invoiceWord: "Faktura",
    issueLabel: "Wystawiono",
    dueLabel: "Termin",
    sellerLabel: "Sprzedawca (Podmiot1)",
    buyerLabel: "Nabywca (Podmiot2)",
    vatLabel: "NIP / VAT",
    colDesc: "Nazwa towaru / usługi",
    colQty: "Ilość",
    colUnit: "Cena jedn.",
    colVat: "VAT %",
    colNet: "Wartość netto",
    netSubtotal: "Razem netto",
    vatTotal: "Razem VAT",
    totalPayable: "Do zapłaty brutto",
    giroTitle: "Kod QR SEPA (Przelew EUR)",
    giroSub: "Zeskanuj aplikacją bankową, aby automatycznie uzupełnić IBAN i kwotę.",
    copiedLabel: "Skopiowano",
    copyIban: "Kopiuj konto",
    copyInvNo: "Kopiuj nr",
    copyAmount: "Kopiuj kwotę",
    kpiCount: "Wczytane faktury",
    kpiNet: "Suma netto",
    kpiVat: "Suma VAT",
    kpiGross: "Suma brutto",
    batchBarTitle: "Zbiorczy eksport Excel, CSV i paczki nazwanych PDF (ZIP)",
    avgScoreLabel: "Śr. zgodność",
    colDate: "Data",
    colInvNo: "Nr faktury",
    colVendor: "Sprzedawca",
    colAction: "Akcja",
    btnInspectRow: "Podgląd",
    ctaGetPack: "Kup jednorazowy pakiet ($19)",
  },
  nl: {
    privacyBadge: "100 % lokaal in uw browser · AVG / GDPR-veilig · 0 bytes geüpload",
    noLoginHint: "Geen account nodig voor weergave",
    tabSingle: "Enkele Peppol XML bekijken & controleren",
    tabBatch: "Batch Overzicht (10–100 XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Sleep uw Peppol UBL .xml of Europese e-facturen hierheen",
    dropSubtitle: "Ondersteunt Peppol BIS 3.0 (BE/NL UBL 2.1), XRechnung, ZUGFeRD (FlateDecode), Factur-X, FatturaPA (.p7m) en KSeF.",
    btnSelectFiles: "Kies XML-bestanden",
    btnLoadSample: "Laad Peppol-voorbeeld",
    btnLoadBatchSample: "Test batch van 10 facturen",
    btnDraftPdf: "Gratis concept-PDF",
    btnCleanPdf: "Nette A4-PDF (1 credit)",
    btnDownloadXml: "Download .XML-bestand",
    btnInspectXml: "Ruwe XML bekijken",
    btnHideXml: "XML verbergen",
    btnClear: "Wissen",
    btnBatchExcel: "Exporteer Excel-overzicht (.xls)",
    btnBatchCsv: "Exporteer CSV (.csv)",
    btnBatchDatev: "Duitse DATEV EXTF (.csv)",
    btnBatchFec: "Franse FEC (.txt)",
    btnBatchZip: "Alle A4-PDF's als ZIP",
    emptyHint: "Sleep 1 factuur voor directe A4-weergave of 10–100 aankoopfacturen om een volledig Excel-overzicht en PDF-ZIP te maken.",
    invoiceWord: "Factuur",
    issueLabel: "Datum",
    dueLabel: "Vervaldatum",
    sellerLabel: "Leverancier",
    buyerLabel: "Klant / Ontvanger",
    vatLabel: "BTW-nummer",
    colDesc: "Omschrijving",
    colQty: "Aantal",
    colUnit: "Eenheidsprijs",
    colVat: "BTW %",
    colNet: "Netto",
    netSubtotal: "Subtotaal excl. BTW",
    vatTotal: "Totaal BTW",
    totalPayable: "Totaal te betalen",
    giroTitle: "SEPA QR-code (Direct betalen)",
    giroSub: "Scan met uw bankapp om IBAN, bedrag en mededeling direct over te nemen.",
    copiedLabel: "Gekopieerd",
    copyIban: "Kopieer IBAN",
    copyInvNo: "Kopieer nr.",
    copyAmount: "Kopieer bedrag",
    kpiCount: "Facturen gelezen",
    kpiNet: "Totaal netto",
    kpiVat: "Totaal BTW",
    kpiGross: "Totaal bruto",
    batchBarTitle: "1-Klik Batch Boekhouding & PDF-ZIP Export",
    avgScoreLabel: "Gem. conformiteit",
    colDate: "Datum",
    colInvNo: "Factuurnr.",
    colVendor: "Leverancier",
    colAction: "Actie",
    btnInspectRow: "Bekijk",
    ctaGetPack: "Koop eenmalige credits ($19)",
  },
  es: {
    privacyBadge: "100 % local en el navegador · RGPD seguro · 0 bytes subidos",
    noLoginHint: "Sin registro para ver y comprobar",
    tabSingle: "Visor individual y validación XML",
    tabBatch: "Lote contable (10–100 XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Arrastra tus archivos Facturae .xml o facturas electrónicas UE aquí",
    dropSubtitle: "Compatible con Facturae 3.2.2 (FACe / VeriFactu), UBL 2.1, Peppol BIS 3.0, ZUGFeRD, Factur-X y FatturaPA (.p7m).",
    btnSelectFiles: "Seleccionar XML",
    btnLoadSample: "Cargar Facturae de ejemplo",
    btnLoadBatchSample: "Probar lote de 10 facturas",
    btnDraftPdf: "PDF borrador gratis",
    btnCleanPdf: "PDF A4 limpio (1 crédito)",
    btnDownloadXml: "Descargar .XML extraído",
    btnInspectXml: "Ver XML original",
    btnHideXml: "Ocultar XML",
    btnClear: "Limpiar",
    btnBatchExcel: "Exportar Excel contable (.xls)",
    btnBatchCsv: "Exportar CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "FEC Francia (.txt)",
    btnBatchZip: "Todos los PDF limpios (.zip)",
    emptyHint: "Arrastra 1 XML para leerla al instante como A4, o de 10 a 100 facturas para generar un libro de Excel y un ZIP de PDFs.",
    invoiceWord: "Factura",
    issueLabel: "Fecha emisión",
    dueLabel: "Vencimiento",
    sellerLabel: "Emisor / Proveedor",
    buyerLabel: "Receptor / Cliente",
    vatLabel: "NIF / CIF",
    colDesc: "Concepto",
    colQty: "Cant.",
    colUnit: "Precio Ud.",
    colVat: "IVA %",
    colNet: "Base",
    netSubtotal: "Base imponible",
    vatTotal: "Cuota IVA",
    totalPayable: "Total factura",
    giroTitle: "Código QR SEPA (Transferencia)",
    giroSub: "Escanea con tu app bancaria para rellenar IBAN, importe y concepto sin errores.",
    copiedLabel: "Copiado",
    copyIban: "Copiar IBAN",
    copyInvNo: "Copiar nº",
    copyAmount: "Copiar total",
    kpiCount: "Facturas leídas",
    kpiNet: "Base total",
    kpiVat: "IVA total",
    kpiGross: "Total bruto",
    batchBarTitle: "Exportación contable en lote y PDF ZIP en 1 clic",
    avgScoreLabel: "Conformidad media",
    colDate: "Fecha",
    colInvNo: "Nº Factura",
    colVendor: "Emisor",
    colAction: "Acción",
    btnInspectRow: "Ver",
    ctaGetPack: "Comprar créditos únicos ($19)",
  },
  sv: {
    privacyBadge: "100 % lokalt i webbläsaren · GDPR-säkert · 0 byte uppladdat",
    noLoginHint: "Inget konto krävs för förhandsvisning",
    tabSingle: "Visa & kontrollera enskild faktura",
    tabBatch: "Batch-sammanställning (10–100 XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Släpp dina Peppol BIS 3.0 / Svefaktura .xml-filer här",
    dropSubtitle: "Stödjer Peppol BIS 3.0, Svefaktura, UBL 2.1, XRechnung, ZUGFeRD (FlateDecode), EHF 3.0, OIOUBL och Finvoice 3.0.",
    btnSelectFiles: "Välj XML-filer",
    btnLoadSample: "Ladda svenskt exempel",
    btnLoadBatchSample: "Testa batch (10 fakturor)",
    btnDraftPdf: "Gratis utkast-PDF",
    btnCleanPdf: "Ren A4-PDF (1 kredit)",
    btnDownloadXml: "Ladda ner .XML",
    btnInspectXml: "Visa rå XML",
    btnHideXml: "Dölj XML",
    btnClear: "Rensa",
    btnBatchExcel: "Exportera Excel (.xls)",
    btnBatchCsv: "Exportera CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Fransk FEC (.txt)",
    btnBatchZip: "Alla rena PDF:er (.zip)",
    emptyHint: "Släpp 1 XML-faktura för direkt A4-visning eller 10–100 leverantörsfakturor för att exportera komplett Excel-reskontra och PDF-ZIP.",
    invoiceWord: "Faktura",
    issueLabel: "Fakturadatum",
    dueLabel: "Förfallodatum",
    sellerLabel: "Leverantör",
    buyerLabel: "Kund / Mottagare",
    vatLabel: "Momsreg.nr",
    colDesc: "Beskrivning",
    colQty: "Antal",
    colUnit: "À-pris",
    colVat: "Moms %",
    colNet: "Netto",
    netSubtotal: "Summa exkl. moms",
    vatTotal: "Moms totalt",
    totalPayable: "Att betala",
    giroTitle: "SEPA / EPC QR-kod",
    giroSub: "Skanna med bankappen för att fylla i IBAN, belopp och OCR-referens direkt.",
    copiedLabel: "Kopierad",
    copyIban: "Kopiera IBAN",
    copyInvNo: "Kopiera nr",
    copyAmount: "Kopiera belopp",
    kpiCount: "Lästa fakturor",
    kpiNet: "Totalt netto",
    kpiVat: "Total moms",
    kpiGross: "Totalt brutto",
    batchBarTitle: "1-klicks bokföringsexport & PDF-ZIP",
    avgScoreLabel: "Snittbetyg",
    colDate: "Datum",
    colInvNo: "Fakturanr",
    colVendor: "Leverantör",
    colAction: "Åtgärd",
    btnInspectRow: "Visa",
    ctaGetPack: "Köp engångskrediter ($19)",
  },
  nb: {
    privacyBadge: "100 % lokalt i nettleseren · GDPR-trygt · 0 byte lastet opp",
    noLoginHint: "Ingen innlogging nødvendig",
    tabSingle: "Enkelt EHF-visning & kontroll",
    tabBatch: "Masseeksport (10–100 EHF XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Slipp dine EHF 3.0 eller Peppol .xml-fakturaer her",
    dropSubtitle: "Støtter norsk EHF 3.0, Peppol BIS 3.0 (UBL 2.1), OIOUBL, Finvoice 3.0, ZUGFeRD (FlateDecode) og XRechnung.",
    btnSelectFiles: "Velg EHF XML-filer",
    btnLoadSample: "Last inn EHF 3.0-eksempel",
    btnLoadBatchSample: "Prøv 10 fakturaer i batch",
    btnDraftPdf: "Gratis utkast-PDF",
    btnCleanPdf: "Ren A4-PDF (1 kreditt)",
    btnDownloadXml: "Last ned .XML",
    btnInspectXml: "Vis rå XML",
    btnHideXml: "Skjul XML",
    btnClear: "Tøm",
    btnBatchExcel: "Eksporter Excel (.xls)",
    btnBatchCsv: "Eksporter CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Fransk FEC (.txt)",
    btnBatchZip: "Alle rene PDF-er (.zip)",
    emptyHint: "Slipp 1 EHF-fil for umiddelbar A4-visning, eller 10–100 leverandørfakturaer for å lage ferdig regnskaps-Excel og PDF-ZIP.",
    invoiceWord: "Faktura",
    issueLabel: "Fakturadato",
    dueLabel: "Forfallsdato",
    sellerLabel: "Selger / Leverandør",
    buyerLabel: "Kjøper / Mottaker",
    vatLabel: "Org.nr / MVA",
    colDesc: "Beskrivelse",
    colQty: "Antall",
    colUnit: "Enhetspris",
    colVat: "MVA %",
    colNet: "Netto",
    netSubtotal: "Sum eks. MVA",
    vatTotal: "MVA totalt",
    totalPayable: "Å betale",
    giroTitle: "SEPA / Betalings-QR",
    giroSub: "Skann med nettbanken for å fylle ut IBAN, beløp og KID-referanse.",
    copiedLabel: "Kopiert",
    copyIban: "Kopier IBAN",
    copyInvNo: "Kopier nr.",
    copyAmount: "Kopier beløp",
    kpiCount: "Leste fakturaer",
    kpiNet: "Total netto",
    kpiVat: "Total MVA",
    kpiGross: "Total brutto",
    batchBarTitle: "1-klikks regnskapseksport & PDF-ZIP",
    avgScoreLabel: "Snitt samsvar",
    colDate: "Dato",
    colInvNo: "Fakturanr.",
    colVendor: "Leverandør",
    colAction: "Handling",
    btnInspectRow: "Vis",
    ctaGetPack: "Kjøp engangskreditter ($19)",
  },
  da: {
    privacyBadge: "100 % lokalt i browseren · GDPR-sikker · 0 bytes uploadet",
    noLoginHint: "Intet login påkrævet",
    tabSingle: "Enkelt OIOUBL-visning & tjek",
    tabBatch: "Batch-opgørelse (10–100 XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Træk dine OIOUBL / NemHandel eller Peppol .xml-filer hertil",
    dropSubtitle: "Understøtter dansk OIOUBL 2.1, Peppol BIS 3.0, EHF 3.0, Finvoice 3.0, ZUGFeRD (FlateDecode) og XRechnung.",
    btnSelectFiles: "Vælg OIOUBL-filer",
    btnLoadSample: "Indlæs dansk eksempel",
    btnLoadBatchSample: "Test batch (10 fakturaer)",
    btnDraftPdf: "Gratis kladde-PDF",
    btnCleanPdf: "Ren A4-PDF (1 kredit)",
    btnDownloadXml: "Download .XML",
    btnInspectXml: "Se rå XML",
    btnHideXml: "Skjul XML",
    btnClear: "Ryd",
    btnBatchExcel: "Eksportér Excel (.xls)",
    btnBatchCsv: "Eksportér CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Fransk FEC (.txt)",
    btnBatchZip: "Alle rene PDF'er (.zip)",
    emptyHint: "Træk 1 OIOUBL-faktura ind for øjeblikkelig A4-visning, eller 10–100 bilag for samlet bogførings-Excel og PDF-ZIP.",
    invoiceWord: "Faktura",
    issueLabel: "Fakturadato",
    dueLabel: "Forfaldsdato",
    sellerLabel: "Leverandør",
    buyerLabel: "Kunde / Modtager",
    vatLabel: "CVR-nr.",
    colDesc: "Beskrivelse",
    colQty: "Antal",
    colUnit: "Enhedspris",
    colVat: "Moms %",
    colNet: "Netto",
    netSubtotal: "Subtotal ekskl. moms",
    vatTotal: "Moms i alt",
    totalPayable: "At betale",
    giroTitle: "SEPA / Betalings-QR",
    giroSub: "Scan med netbanken for at udfylde IBAN, beløb og FIK-reference uden fejl.",
    copiedLabel: "Kopieret",
    copyIban: "Kopiér IBAN",
    copyInvNo: "Kopiér nr.",
    copyAmount: "Kopiér beløb",
    kpiCount: "Indlæste fakturaer",
    kpiNet: "Netto i alt",
    kpiVat: "Moms i alt",
    kpiGross: "Brutto i alt",
    batchBarTitle: "1-kliks bogføringseksport & PDF-ZIP",
    avgScoreLabel: "Gns. overholdelse",
    colDate: "Dato",
    colInvNo: "Fakturanr.",
    colVendor: "Leverandør",
    colAction: "Handling",
    btnInspectRow: "Vis",
    ctaGetPack: "Køb engangskreditter ($19)",
  },
  fi: {
    privacyBadge: "100 % paikallisesti selaimessa · GDPR-turvallinen · 0 tavua palvelimelle",
    noLoginHint: "Ei vaadi kirjautumista",
    tabSingle: "Yksittäisen Finvoice-laskun tarkistus",
    tabBatch: "Eräkooste (10–100 XML → Excel / CSV / PDF ZIP)",
    dropTitle: "Pudota Finvoice 3.0 tai Peppol .xml -verkkolaskut tähän",
    dropSubtitle: "Tukee suomalaista Finvoice 3.0 -standardia, Peppol BIS 3.0, EHF 3.0, OIOUBL, ZUGFeRD (FlateDecode) ja XRechnung -laskuja.",
    btnSelectFiles: "Valitse XML-tiedostot",
    btnLoadSample: "Lataa Finvoice-esimerkki",
    btnLoadBatchSample: "Kokeile 10 laskun erää",
    btnDraftPdf: "Ilmainen luonnos-PDF",
    btnCleanPdf: "Puhdas A4-PDF (1 krediitti)",
    btnDownloadXml: "Lataa .XML-tiedosto",
    btnInspectXml: "Näytä raaka XML",
    btnHideXml: "Piilota XML",
    btnClear: "Tyhjennä",
    btnBatchExcel: "Vie Excel-kooste (.xls)",
    btnBatchCsv: "Vie CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Ranskalainen FEC (.txt)",
    btnBatchZip: "Kaikki puhtaat PDF:t (.zip)",
    emptyHint: "Pudota 1 Finvoice-lasku välittömään A4-esikatseluun tai 10–100 ostolaskua kirjanpidon Excel-koostetta ja PDF-ZIP-pakettia varten.",
    invoiceWord: "Lasku",
    issueLabel: "Laskun päiväys",
    dueLabel: "Eräpäivä",
    sellerLabel: "Laskuttaja / Myyjä",
    buyerLabel: "Vastaanottaja / Ostaja",
    vatLabel: "Y-tunnus / ALV",
    colDesc: "Tuote / Palvelu",
    colQty: "Määrä",
    colUnit: "À-hinta",
    colVat: "ALV %",
    colNet: "Veroton",
    netSubtotal: "Veroton yhteensä",
    vatTotal: "ALV yhteensä",
    totalPayable: "Maksettava yhteensä",
    giroTitle: "SEPA / EPC QR-koodi",
    giroSub: "Skannaa pankkisovelluksella — IBAN, summa ja viitenumero täyttyvät automaattisesti.",
    copiedLabel: "Kopioitu",
    copyIban: "Kopioi IBAN",
    copyInvNo: "Kopioi nro",
    copyAmount: "Kopioi summa",
    kpiCount: "Luetut laskut",
    kpiNet: "Veroton yht.",
    kpiVat: "ALV yht.",
    kpiGross: "Brutto yht.",
    batchBarTitle: "1 klikkauksen kirjanpitovienti & PDF-ZIP",
    avgScoreLabel: "Vaatimustenmukaisuus",
    colDate: "Päiväys",
    colInvNo: "Laskunro",
    colVendor: "Toimittaja",
    colAction: "Toiminto",
    btnInspectRow: "Näytä",
    ctaGetPack: "Osta kertamaksupaketti ($19)",
  },
  ro: {
    privacyBadge: "100 % local în browser · Conform GDPR · 0 octeți încărcați",
    noLoginHint: "Fără cont pentru previzualizare",
    tabSingle: "Vizualizează și verifică o factură",
    tabBatch: "Export lot (10–100 XML → Excel / DATEV / FEC / ZIP)",
    dropTitle: "Trage aici fișierul XML RO e-Factura sau Peppol",
    dropSubtitle: "Suportă RO e-Factura CIUS-RO (UBL 2.1), Peppol BIS 3.0, XRechnung, ZUGFeRD, Factur-X, FatturaPA (.p7m) și KSeF.",
    btnSelectFiles: "Selectează fișiere XML",
    btnLoadSample: "Încarcă exemplu",
    btnLoadBatchSample: "Testează lot de 10 facturi",
    btnDraftPdf: "PDF ciornă gratuit",
    btnCleanPdf: "PDF A4 curat (1 credit)",
    btnDownloadXml: "Descarcă .XML extras",
    btnInspectXml: "Vezi XML brut",
    btnHideXml: "Ascunde XML",
    btnClear: "Golește",
    btnBatchExcel: "Exportă Excel (.xls)",
    btnBatchCsv: "Exportă CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "FEC Francez (.txt)",
    btnBatchZip: "Toate PDF-urile curate (.zip)",
    emptyHint: "Trage 1 fișier XML RO e-Factura pentru previzualizare A4 sau 10–100 facturi pentru centralizator Excel și arhivă PDF ZIP.",
    invoiceWord: "Factură",
    issueLabel: "Data emiterii",
    dueLabel: "Data scadenței",
    sellerLabel: "Furnizor / Emitent",
    buyerLabel: "Client / Cumpărător",
    vatLabel: "CUI / CIF / TVA",
    colDesc: "Descriere produs / serviciu",
    colQty: "Cant.",
    colUnit: "Preț unitar",
    colVat: "TVA %",
    colNet: "Valoare netă",
    netSubtotal: "Subtotal fără TVA",
    vatTotal: "Total TVA",
    totalPayable: "Total de plată",
    giroTitle: "Cod QR SEPA / EPC",
    giroSub: "Scanează cu aplicația bancară — IBAN-ul, suma și referința se completează automat.",
    copiedLabel: "Copiat",
    copyIban: "Copiază IBAN",
    copyInvNo: "Copiază nr.",
    copyAmount: "Copiază suma",
    kpiCount: "Facturi citite",
    kpiNet: "Total net",
    kpiVat: "Total TVA",
    kpiGross: "Total brut",
    batchBarTitle: "Export contabil 1-click & arhivă PDF ZIP",
    avgScoreLabel: "Scor conformitate",
    colDate: "Data",
    colInvNo: "Nr. factură",
    colVendor: "Furnizor",
    colAction: "Acțiune",
    btnInspectRow: "Deschide",
    ctaGetPack: "Cumpără pachet credite ($19)",
  },
  hr: {
    privacyBadge: "100 % lokalno u pregledniku · GDPR usklađeno · 0 bajtova prijenosa",
    noLoginHint: "Bez prijave za pregled",
    tabSingle: "Pregled i provjera jednog računa",
    tabBatch: "Skupni izvoz (10–100 XML → Excel / DATEV / FEC / ZIP)",
    dropTitle: "Povucite hrvatski e-Račun XML ili Peppol ovdje",
    dropSubtitle: "Podržava Fiskalizaciju 2.0 (UBL 2.1 / EN 16931), Peppol BIS 3.0, XRechnung, ZUGFeRD, Factur-X i FatturaPA (.p7m).",
    btnSelectFiles: "Odaberi XML datoteke",
    btnLoadSample: "Učitaj primjer",
    btnLoadBatchSample: "Testiraj paket od 10 računa",
    btnDraftPdf: "Besplatni probni PDF",
    btnCleanPdf: "Čisti A4 PDF (1 kredit)",
    btnDownloadXml: "Preuzmi .XML",
    btnInspectXml: "Prikaži izvorni XML",
    btnHideXml: "Sakrij XML",
    btnClear: "Očisti",
    btnBatchExcel: "Izvezi Excel (.xls)",
    btnBatchCsv: "Izvezi CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Francuski FEC (.txt)",
    btnBatchZip: "Svi čisti PDF-ovi (.zip)",
    emptyHint: "Povucite 1 e-Račun XML za trenutni A4 prikaz ili 10–100 ulaznih računa za Excel knjigu i PDF ZIP arhivu.",
    invoiceWord: "Račun",
    issueLabel: "Datum izdavanja",
    dueLabel: "Datum dospijeća",
    sellerLabel: "Izdavatelj / Prodavatelj",
    buyerLabel: "Primatelj / Kupac",
    vatLabel: "OIB / PDV ID",
    colDesc: "Opis stavke",
    colQty: "Kol.",
    colUnit: "Jed. cijena",
    colVat: "PDV %",
    colNet: "Osnovica",
    netSubtotal: "Ukupno osnovica",
    vatTotal: "Ukupno PDV",
    totalPayable: "Ukupno za plaćanje",
    giroTitle: "SEPA / EPC QR kod",
    giroSub: "Skenirajte mobilnim bankarstvom — IBAN, iznos i poziv na broj automatski se popunjavaju.",
    copiedLabel: "Kopirano",
    copyIban: "Kopiraj IBAN",
    copyInvNo: "Kopiraj br.",
    copyAmount: "Kopiraj iznos",
    kpiCount: "Učitani računi",
    kpiNet: "Neto ukupno",
    kpiVat: "PDV ukupno",
    kpiGross: "Bruto ukupno",
    batchBarTitle: "Knjigovodstveni izvoz 1 klikom & PDF ZIP",
    avgScoreLabel: "Ocjena sukladnosti",
    colDate: "Datum",
    colInvNo: "Br. računa",
    colVendor: "Dobavljač",
    colAction: "Radnja",
    btnInspectRow: "Pregledaj",
    ctaGetPack: "Kupi jednokratni paket ($19)",
  },
  el: {
    privacyBadge: "100% τοπικά στον browser · GDPR · 0 bytes αποστολή σε server",
    noLoginHint: "Χωρίς εγγραφή για προεπισκόπηση",
    tabSingle: "Προβολή & έλεγχος ενός τιμολογίου",
    tabBatch: "Μαζική εξαγωγή (10–100 XML → Excel / CSV / ZIP)",
    dropTitle: "Σύρετε αρχεία AADE myDATA XML ή Peppol εδώ",
    dropSubtitle: "Υποστηρίζει AADE myDATA XML (MARK / UID / ΑΦΜ), Peppol BIS 3.0, EN 16931 CII & UBL 2.1.",
    btnSelectFiles: "Επιλογή αρχείων XML",
    btnLoadSample: "Φόρτωση δείγματος myDATA",
    btnLoadBatchSample: "Δοκιμή πακέτου 10 τιμολογίων",
    btnDraftPdf: "Δωρεάν προσχέδιο PDF",
    btnCleanPdf: "Καθαρό A4 PDF (1 credit)",
    btnDownloadXml: "Λήψη .XML",
    btnInspectXml: "Προβολή πηγαίου XML",
    btnHideXml: "Απόκρυψη XML",
    btnClear: "Καθαρισμός",
    btnBatchExcel: "Εξαγωγή Excel (.xls)",
    btnBatchCsv: "Εξαγωγή CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Γαλλικό FEC (.txt)",
    btnBatchZip: "Όλα τα καθαρά PDF (.zip)",
    emptyHint: "Σύρετε 1 αρχείο myDATA XML για άμεση προβολή A4 ή 10–100 τιμολόγια για λογιστικό φύλλο Excel και ZIP.",
    invoiceWord: "Τιμολόγιο",
    issueLabel: "Ημ/νία έκδοσης",
    dueLabel: "Λήξη πληρωμής",
    sellerLabel: "Εκδότης / Προμηθευτής",
    buyerLabel: "Λήπτης / Πελάτης",
    vatLabel: "ΑΦΜ / VAT ID",
    colDesc: "Περιγραφή",
    colQty: "Ποσ.",
    colUnit: "Τιμή μον.",
    colVat: "ΦΠΑ %",
    colNet: "Καθαρή αξία",
    netSubtotal: "Σύνολο καθαρής αξίας",
    vatTotal: "Σύνολο ΦΠΑ",
    totalPayable: "Σύνολο πληρωτέο",
    giroTitle: "Κωδικός πληρωμής SEPA / EPC QR",
    giroSub: "Σαρώστε με mobile banking — IBAN, ποσό και αιτιολογία συμπληρώνονται αυτόματα.",
    copiedLabel: "Αντιγράφηκε",
    copyIban: "Αντιγραφή IBAN",
    copyInvNo: "Αντιγραφή αρ.",
    copyAmount: "Αντιγραφή ποσού",
    kpiCount: "Τιμολόγια",
    kpiNet: "Καθαρή αξία",
    kpiVat: "Σύνολο ΦΠΑ",
    kpiGross: "Τελικό σύνολο",
    batchBarTitle: "Λογιστική εξαγωγή με 1 κλικ & PDF ZIP",
    avgScoreLabel: "Βαθμός συμμόρφωσης",
    colDate: "Ημ/νία",
    colInvNo: "Αρ. Τιμ.",
    colVendor: "Εκδότης",
    colAction: "Ενέργεια",
    btnInspectRow: "Προβολή",
    ctaGetPack: "Αγορά πακέτου ($19)",
  },
  sk: {
    privacyBadge: "100 % lokálne v prehliadači · GDPR · 0 bajtov odoslaných na server",
    noLoginHint: "Bez prihlásenia na náhľad",
    tabSingle: "Zobrazenie a kontrola jednej faktúry",
    tabBatch: "Hromadný export (10–100 XML → Excel / CSV / ZIP)",
    dropTitle: "Presuňte slovenské Peppol BIS 3.0 alebo UBL XML sem",
    dropSubtitle: "Podporuje povinnú e-faktúru SK 2027 (Peppol BIS 3.0 / EN 16931), XRechnung, ZUGFeRD, Factur-X a FatturaPA.",
    btnSelectFiles: "Vybrať súbory XML",
    btnLoadSample: "Načítať ukážku SK",
    btnLoadBatchSample: "Otestovať dávku 10 faktúr",
    btnDraftPdf: "Bezplatný návrh PDF",
    btnCleanPdf: "Čisté A4 PDF (1 kredit)",
    btnDownloadXml: "Stiahnuť .XML",
    btnInspectXml: "Zobraziť zdrojové XML",
    btnHideXml: "Skryť XML",
    btnClear: "Vymazať",
    btnBatchExcel: "Export do Excelu (.xls)",
    btnBatchCsv: "Export CSV (.csv)",
    btnBatchDatev: "DATEV EXTF (.csv)",
    btnBatchFec: "Francúzsky FEC (.txt)",
    btnBatchZip: "Všetky čisté PDF (.zip)",
    emptyHint: "Presuňte 1 XML faktúru na okamžitý A4 náhľad alebo 10–100 faktúr na hromadný export do Excelu a PDF ZIP.",
    invoiceWord: "Faktúra",
    issueLabel: "Dátum vystavenia",
    dueLabel: "Dátum splatnosti",
    sellerLabel: "Dodávateľ",
    buyerLabel: "Odberateľ",
    vatLabel: "IČ DPH / DIČ",
    colDesc: "Popis položky",
    colQty: "Mn.",
    colUnit: "Jedn. cena",
    colVat: "DPH %",
    colNet: "Základ DPH",
    netSubtotal: "Základ dane celkom",
    vatTotal: "DPH celkom",
    totalPayable: "Celkom k úhrade",
    giroTitle: "SEPA / EPC QR platba",
    giroSub: "Naskenujte v mobilnej banke — IBAN, suma a variabilný symbol sa vyplnia automaticky.",
    copiedLabel: "Skopírované",
    copyIban: "Kopírovať IBAN",
    copyInvNo: "Kopírovať č.",
    copyAmount: "Kopírovať sumu",
    kpiCount: "Načítané faktúry",
    kpiNet: "Základ celkom",
    kpiVat: "DPH celkom",
    kpiGross: "Spolu s DPH",
    batchBarTitle: "Účtovný export 1 kliknutím & PDF ZIP",
    avgScoreLabel: "Skóre zhody",
    colDate: "Dátum",
    colInvNo: "Č. faktúry",
    colVendor: "Dodávateľ",
    colAction: "Akcia",
    btnInspectRow: "Zobraziť",
    ctaGetPack: "Jednorazový balík ($19)",
  },
};

interface Props {
  locale?: ViewerLocaleCode;
  defaultFormat: EuInvoiceFormat;
  defaultTab?: "single" | "batch";
  pageSlug: string;
  labels?: Partial<ViewerUiLabels>;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeFileSegment(s: string): string {
  return (s || "invoice")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

interface ViewerRuntimeMsgs {
  parsingFiles: (n: number) => string;
  parsedOk: (n: number) => string;
  parsedPartial: (ok: number, err: number, firstErr: string) => string;
  sampleLoaded: (fmt: string, num: string) => string;
  batchSampleLoaded: string;
  verifyingCredit: string;
  checkingBatchCredits: (n: number) => string;
  generatingPdf: string;
  pdfFailed: string;
  xmlSaved: (fname: string) => string;
  buildingZip: (n: number) => string;
  batchExported: (n: number, kind: string) => string;
  batchFailed: string;
  creditVerifyFailed: string;
  needsCredits: (n: number) => string;
  defaultPaywall: string;
}

const VIEWER_RUNTIME_MSGS: Record<ViewerLocaleCode, ViewerRuntimeMsgs> = {
  en: {
    parsingFiles: (n) => `Parsing ${n} file(s) locally...`,
    parsedOk: (n) => `✓ ${n} file(s) parsed 100% locally (0 bytes uploaded).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} skipped: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bytes uploaded.`,
    batchSampleLoaded: "✓ 10 sample invoices parsed locally — ready for Excel / DATEV / FEC / ZIP.",
    verifyingCredit: "Verifying 1 export credit...",
    checkingBatchCredits: (n) => `Checking ${n} batch credits...`,
    generatingPdf: "Generating A4 PDF locally...",
    pdfFailed: "Local PDF generation failed.",
    xmlSaved: (f) => `✓ Extracted XML saved locally: ${f}`,
    buildingZip: (n) => `Building ${n} clean renamed A4 PDFs locally...`,
    batchExported: (n, k) => `✓ Exported ${n} invoice(s) locally (${k}).`,
    batchFailed: "Batch export encountered an error in the browser.",
    creditVerifyFailed: "Unable to verify credits right now. Please try again.",
    needsCredits: (n) => `Needs ${n} credit(s). Unlock a permanent one-time pack starting at $19 to continue.`,
    defaultPaywall: "Clean Unwatermarked PDF / Batch Export",
  },
  de: {
    parsingFiles: (n) => `Lese ${n} Datei(en) lokal im Browser ein...`,
    parsedOk: (n) => `✓ ${n} Datei(en) 100 % lokal geprüft (0 Bytes hochgeladen).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} übersprungen: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 Bytes hochgeladen.`,
    batchSampleLoaded: "✓ 10 Beispielrechnungen lokal eingelesen — bereit für Excel / DATEV / ZIP.",
    verifyingCredit: "Prüfe 1 Export-Credit...",
    checkingBatchCredits: (n) => `Prüfe ${n} Stapel-Credits...`,
    generatingPdf: "Erzeuge A4-PDF lokal...",
    pdfFailed: "Lokale PDF-Erstellung fehlgeschlagen.",
    xmlSaved: (f) => `✓ Extrahiertes XML lokal gespeichert: ${f}`,
    buildingZip: (n) => `Erstelle ${n} sauber benannte A4-PDFs lokal...`,
    batchExported: (n, k) => `✓ ${n} Rechnung(en) lokal exportiert (${k}).`,
    batchFailed: "Fehler beim lokalen Stapel-Export im Browser.",
    creditVerifyFailed: "Credits konnten gerade nicht geprüft werden. Bitte erneut versuchen.",
    needsCredits: (n) => `${n} Credit(s) erforderlich. Dauerhaftes Einmal-Paket ab $19 freischalten.`,
    defaultPaywall: "Sauberes A4-PDF / Stapel-Export ohne Wasserzeichen",
  },
  fr: {
    parsingFiles: (n) => `Analyse locale de ${n} fichier(s)...`,
    parsedOk: (n) => `✓ ${n} fichier(s) analysé(s) 100 % localement (0 octet envoyé).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} ignoré(s) : ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 octet envoyé.`,
    batchSampleLoaded: "✓ 10 factures d'exemple analysées localement — prêtes pour Excel / FEC / ZIP.",
    verifyingCredit: "Vérification de 1 crédit d'export...",
    checkingBatchCredits: (n) => `Vérification de ${n} crédits de lot...`,
    generatingPdf: "Génération du PDF A4 en local...",
    pdfFailed: "Échec de la génération locale du PDF.",
    xmlSaved: (f) => `✓ XML extrait enregistré localement : ${f}`,
    buildingZip: (n) => `Création locale de ${n} PDF A4 renommés...`,
    batchExported: (n, k) => `✓ ${n} facture(s) exportée(s) localement (${k}).`,
    batchFailed: "Erreur lors de l'export groupé dans le navigateur.",
    creditVerifyFailed: "Impossible de vérifier vos crédits pour le moment. Veuillez réessayer.",
    needsCredits: (n) => `${n} crédit(s) requis. Débloquez un pack unique permanent dès 19 $.`,
    defaultPaywall: "PDF A4 propre / Export groupé sans filigrane",
  },
  it: {
    parsingFiles: (n) => `Analisi locale di ${n} file in corso...`,
    parsedOk: (n) => `✓ ${n} file analizzato/i al 100 % in locale (0 byte caricati).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} saltato/i: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 byte caricati.`,
    batchSampleLoaded: "✓ 10 fatture di esempio analizzate in locale — pronte per Excel / ZIP.",
    verifyingCredit: "Verifica di 1 credito di export...",
    checkingBatchCredits: (n) => `Verifica di ${n} crediti per il lotto...`,
    generatingPdf: "Generazione PDF A4 in locale...",
    pdfFailed: "Generazione locale del PDF non riuscita.",
    xmlSaved: (f) => `✓ XML estratto salvato in locale: ${f}`,
    buildingZip: (n) => `Creazione locale di ${n} PDF A4 rinominati...`,
    batchExported: (n, k) => `✓ Esportate ${n} fattura/e in locale (${k}).`,
    batchFailed: "Errore durante l'esportazione batch nel browser.",
    creditVerifyFailed: "Impossibile verificare i crediti ora. Riprova tra poco.",
    needsCredits: (n) => `Servono ${n} credito/i. Sblocca un pacchetto una tantum da $19 per continuare.`,
    defaultPaywall: "PDF A4 pulito / Export batch senza filigrana",
  },
  pl: {
    parsingFiles: (n) => `Lokalne przetwarzanie ${n} pliku/ów...`,
    parsedOk: (n) => `✓ Przeanalizowano ${n} plik(ów) w 100 % lokalnie (0 bajtów wysłano).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} pominięto: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bajtów wysłano.`,
    batchSampleLoaded: "✓ 10 przykładowych faktur wczytano lokalnie — gotowe do Excel / ZIP.",
    verifyingCredit: "Sprawdzanie 1 kredytu eksportu...",
    checkingBatchCredits: (n) => `Sprawdzanie ${n} kredytów pakietowych...`,
    generatingPdf: "Lokalne generowanie PDF A4...",
    pdfFailed: "Lokalne generowanie PDF nie powiodło się.",
    xmlSaved: (f) => `✓ Wyodrębniony plik XML zapisany lokalnie: ${f}`,
    buildingZip: (n) => `Tworzenie ${n} czystych plików PDF A4 lokalnie...`,
    batchExported: (n, k) => `✓ Wyeksportowano lokalnie ${n} faktur(y) (${k}).`,
    batchFailed: "Wystąpił błąd podczas eksportu zbiorczego w przeglądarce.",
    creditVerifyFailed: "Nie można teraz zweryfikować kredytów. Spróbuj ponownie.",
    needsCredits: (n) => `Wymagane kredyty: ${n}. Odblokuj jednorazowy pakiet od $19.`,
    defaultPaywall: "Czysty PDF A4 / Eksport zbiorczy bez znaku wodnego",
  },
  nl: {
    parsingFiles: (n) => `${n} bestand(en) lokaal verwerken...`,
    parsedOk: (n) => `✓ ${n} bestand(en) 100 % lokaal uitgelezen (0 bytes geüpload).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} overgeslagen: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bytes geüpload.`,
    batchSampleLoaded: "✓ 10 voorbeeldfacturen lokaal ingelezen — klaar voor Excel / ZIP.",
    verifyingCredit: "1 export-credit controleren...",
    checkingBatchCredits: (n) => `${n} batch-credits controleren...`,
    generatingPdf: "A4-PDF lokaal genereren...",
    pdfFailed: "Lokale PDF-generatie mislukt.",
    xmlSaved: (f) => `✓ Geëxtraheerde XML lokaal opgeslagen: ${f}`,
    buildingZip: (n) => `${n} schone hernoemde A4-PDF's lokaal aanmaken...`,
    batchExported: (n, k) => `✓ ${n} factuur/facturen lokaal geëxporteerd (${k}).`,
    batchFailed: "Fout bij batch-export in de browser.",
    creditVerifyFailed: "Kan credits momenteel niet verifiëren. Probeer het opnieuw.",
    needsCredits: (n) => `${n} credit(s) vereist. Kies een eenmalig pakket vanaf $19.`,
    defaultPaywall: "Schone A4-PDF / Batch-export zonder watermerk",
  },
  es: {
    parsingFiles: (n) => `Analizando ${n} archivo(s) localmente...`,
    parsedOk: (n) => `✓ ${n} archivo(s) procesado(s) 100 % en local (0 bytes subidos).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} omitido(s): ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bytes subidos.`,
    batchSampleLoaded: "✓ 10 facturas de ejemplo analizadas localmente — listas para Excel / ZIP.",
    verifyingCredit: "Verificando 1 crédito de exportación...",
    checkingBatchCredits: (n) => `Verificando ${n} créditos de lote...`,
    generatingPdf: "Generando PDF A4 localmente...",
    pdfFailed: "Error al generar el PDF localmente.",
    xmlSaved: (f) => `✓ XML extraído guardado localmente: ${f}`,
    buildingZip: (n) => `Generando ${n} PDF A4 limpios y renombrados...`,
    batchExported: (n, k) => `✓ Exportadas ${n} factura(s) localmente (${k}).`,
    batchFailed: "Error durante la exportación por lotes en el navegador.",
    creditVerifyFailed: "No se pudieron verificar los créditos ahora. Inténtalo de nuevo.",
    needsCredits: (n) => `Necesitas ${n} crédito(s). Desbloquea un paquete único desde $19.`,
    defaultPaywall: "PDF A4 limpio / Exportación por lotes sin marca de agua",
  },
  sv: {
    parsingFiles: (n) => `Tolkar ${n} fil(er) lokalt...`,
    parsedOk: (n) => `✓ ${n} fil(er) tolkade 100 % lokalt (0 byte uppladdade).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} hoppades över: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 byte uppladdade.`,
    batchSampleLoaded: "✓ 10 exempelfakturor tolkade lokalt — redo för Excel / ZIP.",
    verifyingCredit: "Kontrollerar 1 exportkredit...",
    checkingBatchCredits: (n) => `Kontrollerar ${n} batchkrediter...`,
    generatingPdf: "Skapar A4-PDF lokalt...",
    pdfFailed: "Lokal PDF-generering misslyckades.",
    xmlSaved: (f) => `✓ Extraherad XML sparad lokalt: ${f}`,
    buildingZip: (n) => `Skapar ${n} rena omdöpta A4-PDF-filer lokalt...`,
    batchExported: (n, k) => `✓ Exporterade ${n} faktura/fakturor lokalt (${k}).`,
    batchFailed: "Ett fel uppstod vid batchexport i webbläsaren.",
    creditVerifyFailed: "Kunde inte verifiera krediter just nu. Försök igen.",
    needsCredits: (n) => `Kräver ${n} kredit(er). Lås upp ett engångspaket från $19 för att fortsätta.`,
    defaultPaywall: "Ren A4-PDF / Batchexport utan vattenstämpel",
  },
  nb: {
    parsingFiles: (n) => `Leser ${n} fil(er) lokalt...`,
    parsedOk: (n) => `✓ ${n} fil(er) lest 100 % lokalt (0 byte lastet opp).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} hoppet over: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 byte lastet opp.`,
    batchSampleLoaded: "✓ 10 eksempelfakturaer lest lokalt — klare for Excel / ZIP.",
    verifyingCredit: "Kontrollerer 1 eksportkreditt...",
    checkingBatchCredits: (n) => `Kontrollerer ${n} bunke-kreditter...`,
    generatingPdf: "Genererer A4-PDF lokalt...",
    pdfFailed: "Lokal PDF-generering mislyktes.",
    xmlSaved: (f) => `✓ Ekstrahert XML lagret lokalt: ${f}`,
    buildingZip: (n) => `Bygger ${n} rene A4-PDF-er lokalt...`,
    batchExported: (n, k) => `✓ Eksporterte ${n} faktura(er) lokalt (${k}).`,
    batchFailed: "Feil under bunkeeksport i nettleseren.",
    creditVerifyFailed: "Kunne ikke verifisere kreditter nå. Prøv igjen.",
    needsCredits: (n) => `Krever ${n} kreditt(er). Lås opp en engangspakke fra $19.`,
    defaultPaywall: "Ren A4-PDF / Bunkeeksport uten vannmerke",
  },
  da: {
    parsingFiles: (n) => `Behandler ${n} fil(er) lokalt...`,
    parsedOk: (n) => `✓ ${n} fil(er) behandlet 100 % lokalt (0 bytes uploadet).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} sprunget over: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bytes uploadet.`,
    batchSampleLoaded: "✓ 10 eksempelfakturaer indlæst lokalt — klar til Excel / ZIP.",
    verifyingCredit: "Kontrollerer 1 eksportkredit...",
    checkingBatchCredits: (n) => `Kontrollerer ${n} batchkreditter...`,
    generatingPdf: "Genererer A4-PDF lokalt...",
    pdfFailed: "Lokal PDF-generering mislykkedes.",
    xmlSaved: (f) => `✓ Udtrukket XML gemt lokalt: ${f}`,
    buildingZip: (n) => `Opretter ${n} rene omdøbte A4-PDF'er lokalt...`,
    batchExported: (n, k) => `✓ Eksporterede ${n} faktura(er) lokalt (${k}).`,
    batchFailed: "Fejl under batcheksport i browseren.",
    creditVerifyFailed: "Kunne ikke bekræfte kreditter lige nu. Prøv igen.",
    needsCredits: (n) => `Kræver ${n} kredit(ter). Lås en engangspakke op fra $19.`,
    defaultPaywall: "Ren A4-PDF / Batcheksport uden vandmærke",
  },
  fi: {
    parsingFiles: (n) => `Käsitellään ${n} tiedostoa paikallisesti...`,
    parsedOk: (n) => `✓ ${n} tiedosto(a) jäsennetty 100 % paikallisesti (0 tavua ladattu).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} ohitettu: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 tavua ladattu.`,
    batchSampleLoaded: "✓ 10 esimerkkilaskua jäsennetty paikallisesti — valmiina Excel / ZIP -vientiin.",
    verifyingCredit: "Tarkistetaan 1 vientikrediitti...",
    checkingBatchCredits: (n) => `Tarkistetaan ${n} eräkrediittiä...`,
    generatingPdf: "Luodaan A4-PDF paikallisesti...",
    pdfFailed: "Paikallinen PDF-luonti epäonnistui.",
    xmlSaved: (f) => `✓ Purettu XML tallennettu paikallisesti: ${f}`,
    buildingZip: (n) => `Luodaan ${n} puhdasta nimettyä A4-PDF:ää paikallisesti...`,
    batchExported: (n, k) => `✓ Viety ${n} lasku(a) paikallisesti (${k}).`,
    batchFailed: "Eräviennissä tapahtui virhe selaimessa.",
    creditVerifyFailed: "Krediittien tarkistus epäonnistui juuri nyt. Yritä uudelleen.",
    needsCredits: (n) => `Tarvitaan ${n} krediitti(ä). Avaa kertamaksupaketti alk. $19.`,
    defaultPaywall: "Puhdas A4-PDF / Erävienti ilman vesileimaa",
  },
  ro: {
    parsingFiles: (n) => `Se analizează local ${n} fișier(e)...`,
    parsedOk: (n) => `✓ ${n} fișier(e) procesat(e) 100 % local (0 octeți încărcați).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} omis(e): ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 octeți încărcați.`,
    batchSampleLoaded: "✓ 10 facturi exemplu analizate local — gata pentru Excel / ZIP.",
    verifyingCredit: "Se verifică 1 credit de export...",
    checkingBatchCredits: (n) => `Se verifică ${n} credite pentru lot...`,
    generatingPdf: "Se generează PDF A4 local...",
    pdfFailed: "Generarea locală a PDF-ului a eșuat.",
    xmlSaved: (f) => `✓ XML extras salvat local: ${f}`,
    buildingZip: (n) => `Se generează local ${n} fișiere PDF A4 curate...`,
    batchExported: (n, k) => `✓ S-au exportat local ${n} facturi (${k}).`,
    batchFailed: "Eroare la exportul în lot în browser.",
    creditVerifyFailed: "Nu s-au putut verifica creditele acum. Încercați din nou.",
    needsCredits: (n) => `Necesită ${n} credit(e). Deblocați un pachet unic de la $19.`,
    defaultPaywall: "PDF A4 curat / Export în lot fără filigran",
  },
  hr: {
    parsingFiles: (n) => `Lokalna obrada ${n} datoteke/a...`,
    parsedOk: (n) => `✓ Obrađeno ${n} datoteka 100 % lokalno (0 bajtova poslano).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} preskočeno: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bajtova poslano.`,
    batchSampleLoaded: "✓ 10 oglednih računa obrađeno lokalno — spremno za Excel / ZIP.",
    verifyingCredit: "Provjera 1 kredita za izvoz...",
    checkingBatchCredits: (n) => `Provjera ${n} kredita za skupni izvoz...`,
    generatingPdf: "Lokalno generiranje A4 PDF-a...",
    pdfFailed: "Lokalno generiranje PDF-a nije uspjelo.",
    xmlSaved: (f) => `✓ Izdvojeni XML spremljen lokalno: ${f}`,
    buildingZip: (n) => `Lokalna izrada ${n} čistih preimenovanih A4 PDF-ova...`,
    batchExported: (n, k) => `✓ Lokalno izvezeno ${n} račun(a) (${k}).`,
    batchFailed: "Došlo je do pogreške pri skupnom izvozu u pregledniku.",
    creditVerifyFailed: "Trenutno nije moguće provjeriti kredite. Pokušajte ponovno.",
    needsCredits: (n) => `Potrebno ${n} kredit(a). Otključajte jednokratni paket od $19.`,
    defaultPaywall: "Čisti A4 PDF / Skupni izvoz bez vodenog žiga",
  },
  el: {
    parsingFiles: (n) => `Τοπική ανάλυση ${n} αρχείου/ων...`,
    parsedOk: (n) => `✓ Αναλύθηκαν ${n} αρχεία 100 % τοπικά (0 bytes απεστάλησαν).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} παραλείφθηκαν: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bytes απεστάλησαν.`,
    batchSampleLoaded: "✓ 10 δείγματα τιμολογίων αναλύθηκαν τοπικά — έτοιμα για Excel / ZIP.",
    verifyingCredit: "Έλεγχος 1 μονάδας εξαγωγής...",
    checkingBatchCredits: (n) => `Έλεγχος ${n} μονάδων μαζικής εξαγωγής...`,
    generatingPdf: "Τοπική δημιουργία PDF A4...",
    pdfFailed: "Αποτυχία τοπικής δημιουργίας PDF.",
    xmlSaved: (f) => `✓ Το XML αποθηκεύτηκε τοπικά: ${f}`,
    buildingZip: (n) => `Τοπική δημιουργία ${n} καθαρών αρχείων PDF A4...`,
    batchExported: (n, k) => `✓ Εξήχθησαν τοπικά ${n} τιμολόγια (${k}).`,
    batchFailed: "Σφάλμα κατά τη μαζική εξαγωγή στον browser.",
    creditVerifyFailed: "Αδυναμία επαλήθευσης μονάδων αυτή τη στιγμή. Δοκιμάστε ξανά.",
    needsCredits: (n) => `Απαιτούνται ${n} μονάδες. Ξεκλειδώστε εφάπαξ πακέτο από $19.`,
    defaultPaywall: "Καθαρό A4 PDF / Μαζική εξαγωγή χωρίς υδατογράφημα",
  },
  sk: {
    parsingFiles: (n) => `Lokálne spracovanie ${n} súboru/ov...`,
    parsedOk: (n) => `✓ Spracovaných ${n} súbor(ov) 100 % lokálne (0 bajtov odoslaných).`,
    parsedPartial: (ok, err, e) => `${ok} OK · ${err} preskočených: ${e}`,
    sampleLoaded: (fmt, num) => `✓ ${fmt} (#${num}) — 0 bajtov odoslaných.`,
    batchSampleLoaded: "✓ 10 vzorových faktúr spracovaných lokálne — pripravené pre Excel / ZIP.",
    verifyingCredit: "Overujem 1 exportný kredit...",
    checkingBatchCredits: (n) => `Overujem ${n} dávkových kreditov...`,
    generatingPdf: "Lokálne generovanie A4 PDF...",
    pdfFailed: "Lokálne generovanie PDF zlyhalo.",
    xmlSaved: (f) => `✓ Extrahované XML uložené lokálne: ${f}`,
    buildingZip: (n) => `Lokálne vytváranie ${n} čistých premenovaných A4 PDF...`,
    batchExported: (n, k) => `✓ Lokálne exportovaných ${n} faktúr (${k}).`,
    batchFailed: "Chyba počas hromadného exportu v prehliadači.",
    creditVerifyFailed: "Kredity sa teraz nepodarilo overiť. Skúste to znova.",
    needsCredits: (n) => `Vyžaduje ${n} kredit(ov). Odomknite jednorazový balík od $19.`,
    defaultPaywall: "Čisté A4 PDF / Hromadný export bez vodoznaku",
  },
};

export function EuInvoiceViewerWorkbench({
  locale = "en",
  defaultFormat,
  defaultTab = "single",
  pageSlug,
  labels,
}: Props) {
  const ui = { ...LOCALE_UI[locale], ...(labels || {}) };
  const rt = VIEWER_RUNTIME_MSGS[locale] || VIEWER_RUNTIME_MSGS.en;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<"single" | "batch">(defaultTab);
  const [invoices, setInvoices] = useState<ParsedEuInvoice[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showRawXml, setShowRawXml] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: "ok" | "err" | "paywall"; text: string } | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallLabel, setPaywallLabel] = useState(rt.defaultPaywall);
  const [aiAuditBusy, setAiAuditBusy] = useState(false);
  const [aiAuditResult, setAiAuditResult] = useState<{
    score: number;
    status: string;
    checks: Array<{ severity: string; title: string; detail: string }>;
  } | null>(null);
  const draftKey = `dc_viewer_draft_${pageSlug}`;
  const draftHydrated = useRef(false);

  useEffect(() => {
    const saved = loadDraftState<{ items?: Array<{ fileName: string; rawXml: string; p7m?: boolean }> }>(draftKey);
    if (saved && Array.isArray(saved.items) && saved.items.length > 0) {
      const restored: ParsedEuInvoice[] = [];
      for (const item of saved.items.slice(0, 15)) {
        try {
          if (item.rawXml) {
            restored.push(
              parseEuInvoiceXml(item.rawXml, item.fileName || "restored.xml", {
                p7mUnwrapped: Boolean(item.p7m),
                hintFormat: defaultFormat,
              })
            );
          }
        } catch {
          // ignore malformed saved item
        }
      }
      if (restored.length > 0) {
        setInvoices(restored);
        setSelectedId(restored[0].id);
        draftHydrated.current = true;
        return;
      }
    }
    // Auto-preload 1 regional specimen so visitors see a real rendered A4 invoice + QR immediately above the fold
    try {
      const sample = getSampleXmlByFormat(defaultFormat, "09");
      const parsed = parseEuInvoiceXml(sample.xml, sample.fileName, {
        p7mUnwrapped: defaultFormat === "fatturapa-p7m",
        hintFormat: defaultFormat,
      });
      setInvoices([parsed]);
      setSelectedId(parsed.id);
    } catch {
      // keep empty on unexpected parse issue
    }
    draftHydrated.current = true;
  }, [draftKey, defaultFormat]);

  useEffect(() => {
    if (!draftHydrated.current) return;
    if (invoices.length === 0) return;
    saveDraftState(draftKey, {
      items: invoices.slice(0, 10).map((inv) => ({
        fileName: inv.fileName,
        rawXml: inv.rawXml,
        p7m: inv.p7mUnwrapped,
      })),
    });
  }, [draftKey, invoices]);

  const selectedInvoice = useMemo(
    () => invoices.find((x) => x.id === selectedId) || invoices[0] || null,
    [invoices, selectedId]
  );

  const giroSvg = useMemo(() => {
    if (!selectedInvoice) return null;
    if (selectedInvoice.currency !== "EUR" || selectedInvoice.grossTotal <= 0) return null;
    if (!selectedInvoice.iban || !verifyIbanMod97(selectedInvoice.iban)) return null;
    try {
      return renderGiroCodeSvg(
        {
          beneficiaryName: selectedInvoice.sellerName,
          iban: selectedInvoice.iban,
          bic: selectedInvoice.bic,
          amountEur: selectedInvoice.grossTotal,
          remittanceText: selectedInvoice.paymentReference || selectedInvoice.invoiceNumber,
        },
        124
      ).svg;
    } catch {
      return null;
    }
  }, [selectedInvoice]);

  const batchSummary = useMemo(() => {
    const net = invoices.reduce((s, i) => s + i.netTotal, 0);
    const tax = invoices.reduce((s, i) => s + i.taxTotal, 0);
    const gross = invoices.reduce((s, i) => s + i.grossTotal, 0);
    const currencies = Array.from(new Set(invoices.map((i) => i.currency)));
    const avgScore = invoices.length
      ? Math.round(invoices.reduce((s, i) => s + i.complianceScore, 0) / invoices.length)
      : 0;
    return { net, tax, gross, currency: currencies.length === 1 ? currencies[0] : "MIXED", avgScore };
  }, [invoices]);

  const copyText = useCallback(async (key: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
    } catch {
      // ignore clipboard denial
    }
  }, []);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList);
    if (arr.length === 0) return;
    setStatusMsg(null);
    setBusyMsg(rt.parsingFiles(arr.length));
    const parsed: ParsedEuInvoice[] = [];
    const errors: string[] = [];

    for (const file of arr.slice(0, 120)) {
      try {
        const inv = await parseDroppedInvoiceFile(file);
        parsed.push(inv);
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : "Parse error"}`);
      }
    }

    setBusyMsg(null);
    if (parsed.length > 0) {
      setInvoices((prev) => [...parsed, ...prev]);
      setSelectedId(parsed[0].id);
      if (parsed.length > 1) setActiveTab("batch");
      setStatusMsg({
        kind: errors.length ? "err" : "ok",
        text:
          errors.length > 0
            ? rt.parsedPartial(parsed.length, errors.length, errors[0])
            : rt.parsedOk(parsed.length),
      });
    } else if (errors.length > 0) {
      setStatusMsg({ kind: "err", text: errors[0] });
    }
  }, [rt]);

  const loadSingleSample = useCallback(() => {
    const sample = getSampleXmlByFormat(defaultFormat, "09");
    const parsed = parseEuInvoiceXml(sample.xml, sample.fileName, {
      p7mUnwrapped: defaultFormat === "fatturapa-p7m",
      hintFormat: defaultFormat,
    });
    setInvoices([parsed]);
    setSelectedId(parsed.id);
    setActiveTab("single");
    setStatusMsg({ kind: "ok", text: rt.sampleLoaded(parsed.formatLabel, parsed.invoiceNumber) });
  }, [defaultFormat, rt]);

  const loadBatchSample = useCallback(() => {
    const formats: EuInvoiceFormat[] = [
      defaultFormat,
      defaultFormat,
      "xrechnung-cii",
      "factur-x",
      "fatturapa-p7m",
      "ksef-fa3",
      "peppol-ubl",
      defaultFormat,
      "xrechnung-ubl",
      defaultFormat,
    ];
    const batch = formats.map((fmt, idx) => {
      const s = getSampleXmlByFormat(fmt, String(idx + 1).padStart(2, "0"));
      return parseEuInvoiceXml(s.xml, s.fileName, {
        p7mUnwrapped: fmt === "fatturapa-p7m",
        hintFormat: fmt,
      });
    });
    setInvoices(batch);
    setSelectedId(batch[0].id);
    setActiveTab("batch");
    setStatusMsg({ kind: "ok", text: rt.batchSampleLoaded });
  }, [defaultFormat, rt]);

  const consumeCredits = async (amount: number, reason: string, label?: string): Promise<boolean> => {
    try {
      const doDeduct = () =>
        fetch("/api/credits/deduct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ amount, reason, refId: pageSlug }),
        });
      let res = await doDeduct();
      if (res.status === 401) {
        const guestRes = await fetch("/api/auth/guest", { method: "POST", credentials: "same-origin" });
        if (guestRes.ok) {
          const gData = (await guestRes.json().catch(() => ({}))) as { user?: unknown };
          if (gData.user) window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: gData.user } }));
          res = await doDeduct();
        }
      }
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        balance?: number;
        user?: { id: string; email: string; displayName: string; credits: number; isGuest: boolean };
        error?: string;
      };
      if (res.status === 402 || !res.ok || !data.ok) {
        setPaywallLabel(label || rt.defaultPaywall);
        setPaywallOpen(true);
        setStatusMsg({
          kind: "paywall",
          text: data.error || rt.needsCredits(amount),
        });
        return false;
      }
      window.dispatchEvent(
        new CustomEvent("dc-auth-updated", {
          detail: { credits: data.balance, user: data.user },
        })
      );
      return true;
    } catch {
      setStatusMsg({ kind: "err", text: rt.creditVerifyFailed });
      return false;
    }
  };

  const handleSinglePdf = async (clean: boolean) => {
    if (!selectedInvoice) return;
    setStatusMsg(null);
    if (clean) {
      setBusyMsg(rt.verifyingCredit);
      const ok = await consumeCredits(
        1,
        `viewer_clean_pdf_${pageSlug}`,
        `${ui.btnCleanPdf} (${selectedInvoice.invoiceNumber})`
      );
      if (!ok) {
        setBusyMsg(null);
        return;
      }
    }
    setBusyMsg(rt.generatingPdf);
    try {
      const payload = parsedInvoiceToDocumentPayload(selectedInvoice);
      const { pdfBytes } = await buildCompliancePdf(payload, { watermarked: !clean });
      const blob = new Blob([pdfBytes.slice().buffer], { type: "application/pdf" });
      const fname = `${selectedInvoice.issueDate}_${safeFileSegment(selectedInvoice.sellerName)}_${safeFileSegment(selectedInvoice.invoiceNumber)}${clean ? "" : "_draft"}.pdf`;
      triggerDownload(blob, fname);
      if (!clean) trackFunnelEvent("preview_generated", { mode: "eu-viewer-draft", page: pageSlug });
      setStatusMsg({ kind: "ok", text: `✓ ${fname}` });
    } catch {
      setStatusMsg({ kind: "err", text: rt.pdfFailed });
    } finally {
      setBusyMsg(null);
    }
  };

  const handleDownloadExtractedXml = async () => {
    if (!selectedInvoice) return;
    setStatusMsg(null);
    setBusyMsg(rt.verifyingCredit);
    const ok = await consumeCredits(
      1,
      `viewer_extract_xml_${pageSlug}`,
      `${ui.btnDownloadXml} (${selectedInvoice.invoiceNumber}.xml)`
    );
    setBusyMsg(null);
    if (!ok) return;
    const fname = `${selectedInvoice.issueDate}_${safeFileSegment(selectedInvoice.invoiceNumber)}.xml`;
    triggerDownload(new Blob([selectedInvoice.rawXml], { type: "application/xml;charset=utf-8" }), fname);
    setStatusMsg({ kind: "ok", text: rt.xmlSaved(fname) });
  };

  const batchCreditCost = invoices.length > 25 ? 4 : 2;

  const handleBatchExport = async (kind: "excel" | "csv" | "datev" | "fec" | "zip") => {
    if (invoices.length === 0) return;
    setStatusMsg(null);
    setBusyMsg(rt.checkingBatchCredits(batchCreditCost));
    const ok = await consumeCredits(
      batchCreditCost,
      `viewer_batch_${kind}_${pageSlug}`,
      `${ui.batchBarTitle} · ${kind.toUpperCase()} (${invoices.length})`
    );
    if (!ok) {
      setBusyMsg(null);
      return;
    }

    try {
      const stamp = new Date().toISOString().slice(0, 10);
      if (kind === "excel") {
        triggerDownload(new Blob([buildBatchExcelXml(invoices)], { type: "application/vnd.ms-excel;charset=utf-8" }), `doccraftly-ledger-${stamp}.xls`);
      } else if (kind === "csv") {
        triggerDownload(new Blob([buildBatchCsv(invoices)], { type: "text/csv;charset=utf-8" }), `doccraftly-ledger-${stamp}.csv`);
      } else if (kind === "datev") {
        triggerDownload(new Blob([buildDatevExtfCsv(invoices)], { type: "text/csv;charset=utf-8" }), `EXTF_Buchungsstapel_${stamp}.csv`);
      } else if (kind === "fec") {
        triggerDownload(new Blob([buildFrenchFecTxt(invoices)], { type: "text/plain;charset=utf-8" }), `FEC_DocCraftly_${stamp}.txt`);
      } else if (kind === "zip") {
        setBusyMsg(rt.buildingZip(invoices.length));
        const files: Array<{ name: string; bytes: Uint8Array }> = [];
        for (let i = 0; i < invoices.length; i++) {
          const inv = invoices[i];
          const { pdfBytes } = await buildCompliancePdf(parsedInvoiceToDocumentPayload(inv), { watermarked: false });
          const name = `${String(i + 1).padStart(2, "0")}_${inv.issueDate}_${safeFileSegment(inv.sellerName)}_${safeFileSegment(inv.invoiceNumber)}.pdf`;
          files.push({ name, bytes: pdfBytes });
        }
        const zipBytes = buildZipArchive(files);
        triggerDownload(new Blob([zipBytes.slice().buffer], { type: "application/zip" }), `doccraftly-invoices-${stamp}.zip`);
      }
      setStatusMsg({ kind: "ok", text: rt.batchExported(invoices.length, kind.toUpperCase()) });
    } catch {
      setStatusMsg({ kind: "err", text: rt.batchFailed });
    } finally {
      setBusyMsg(null);
    }
  };

  return (
    <div className="dc-card" style={{ padding: "20px", borderRadius: 18, border: "1px solid #cbd5e1", background: "#ffffff" }}>
      {/* Top Privacy Assurance Strip */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "10px 14px",
          borderRadius: 12,
          background: "#ecfdf5",
          border: "1px solid #a7f3d0",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#065f46", fontSize: 13.5, fontWeight: 700 }}>
          <Lock size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{ui.privacyBadge}</span>
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#047857" }}>
          <span>{ui.noLoginHint}</span>
        </span>
      </div>

      {/* Mode Switch Tabs */}
      <div
        role="tablist"
        aria-label="Viewer mode"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 8,
          padding: 4,
          background: "#f1f5f9",
          borderRadius: 12,
          marginBottom: 16,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "single"}
          onClick={() => setActiveTab("single")}
          style={{
            minHeight: 44,
            borderRadius: 9,
            border: "none",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13.5,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "8px 12px",
            background: activeTab === "single" ? "#ffffff" : "transparent",
            color: activeTab === "single" ? "#0f172a" : "#475569",
            boxShadow: activeTab === "single" ? "0 1px 4px rgba(15,23,42,0.08)" : "none",
          }}
        >
          <FileText size={16} aria-hidden="true" />
          <span>{ui.tabSingle}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "batch"}
          onClick={() => setActiveTab("batch")}
          style={{
            minHeight: 44,
            borderRadius: 9,
            border: "none",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13.5,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "8px 12px",
            background: activeTab === "batch" ? "#1d4ed8" : "transparent",
            color: activeTab === "batch" ? "#ffffff" : "#475569",
            boxShadow: activeTab === "batch" ? "0 2px 8px rgba(29,78,216,0.22)" : "none",
          }}
        >
          <Layers size={16} aria-hidden="true" />
          <span>{ui.tabBatch}</span>
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        style={{
          border: `2px dashed ${dragActive ? "#1d4ed8" : "#94a3b8"}`,
          background: dragActive ? "#eff6ff" : "#f8fafc",
          borderRadius: 14,
          padding: "24px 18px",
          textAlign: "center",
          transition: "all 0.15s ease",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xml,.p7m,.pdf,application/xml,text/xml,application/pdf"
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "#dbeafe",
            color: "#1d4ed8",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 10,
          }}
        >
          <FolderUp size={24} aria-hidden="true" />
        </div>
        <div style={{ fontSize: 16.5, fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>
          <span>{ui.dropTitle}</span>
        </div>
        <p style={{ margin: "0 auto 16px", maxWidth: 660, fontSize: 13.5, color: "#475569", lineHeight: 1.5 }}>
          {ui.dropSubtitle}
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              minHeight: 44,
              padding: "0 18px",
              borderRadius: 10,
              border: "none",
              background: "#1d4ed8",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <FolderUp size={16} aria-hidden="true" />
            <span>{ui.btnSelectFiles}</span>
          </button>
          <button
            type="button"
            onClick={loadSingleSample}
            style={{
              minHeight: 44,
              padding: "0 16px",
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{ui.btnLoadSample}</span>
          </button>
          <button
            type="button"
            onClick={loadBatchSample}
            style={{
              minHeight: 44,
              padding: "0 16px",
              borderRadius: 10,
              border: "1px solid #93c5fd",
              background: "#eff6ff",
              color: "#1e40af",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Layers size={15} aria-hidden="true" />
            <span>{ui.btnLoadBatchSample}</span>
          </button>
        </div>
      </div>

      {/* Busy / Status Feedback */}
      {busyMsg && (
        <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", color: "#1e40af", fontSize: 13.5, fontWeight: 600 }}>
          <span>{busyMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div
          style={{
            marginTop: 12,
            padding: "12px 14px",
            borderRadius: 10,
            background: statusMsg.kind === "ok" ? "#ecfdf5" : statusMsg.kind === "paywall" ? "#fffbeb" : "#fef2f2",
            border: `1px solid ${statusMsg.kind === "ok" ? "#a7f3d0" : statusMsg.kind === "paywall" ? "#fde68a" : "#fecaca"}`,
            color: statusMsg.kind === "ok" ? "#065f46" : statusMsg.kind === "paywall" ? "#92400e" : "#991b1b",
            fontSize: 13.5,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <span>{statusMsg.text}</span>
          {statusMsg.kind === "paywall" && (
            <button
              type="button"
              onClick={() => setPaywallOpen(true)}
              style={{
                minHeight: 38,
                padding: "0 14px",
                borderRadius: 8,
                border: "none",
                background: "#1d4ed8",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              <span>{ui.ctaGetPack}</span>
            </button>
          )}
        </div>
      )}

      {invoices.length === 0 && (
        <p style={{ margin: "14px 0 0", textAlign: "center", fontSize: 13, color: "#64748b" }}>
          {ui.emptyHint}
        </p>
      )}

      {/* SINGLE INVOICE VIEWER PANEL */}
      {invoices.length > 0 && activeTab === "single" && selectedInvoice && (
        <div style={{ marginTop: 20, display: "grid", gap: 18 }}>
          {invoices.length > 1 && (
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {invoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => setSelectedId(inv.id)}
                  style={{
                    minHeight: 38,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: inv.id === selectedInvoice.id ? "2px solid #1d4ed8" : "1px solid #cbd5e1",
                    background: inv.id === selectedInvoice.id ? "#eff6ff" : "#fff",
                    color: "#0f172a",
                    fontSize: 12.5,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  <span>{inv.invoiceNumber} · {inv.sellerName.slice(0, 18)}</span>
                </button>
              ))}
            </div>
          )}

          {/* Action Bar */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button
                type="button"
                onClick={() => void handleSinglePdf(true)}
                style={{ minHeight: 44, padding: "0 16px", borderRadius: 10, border: "none", background: "#0f766e", color: "#ffffff", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{ui.btnCleanPdf}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSinglePdf(false)}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#ffffff", color: "#0f172a", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <FileText size={15} aria-hidden="true" />
                <span>{ui.btnDraftPdf}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadExtractedXml}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #93c5fd", background: "#eff6ff", color: "#1e40af", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <FileCode2 size={15} aria-hidden="true" />
                <span>{ui.btnDownloadXml}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRawXml((v) => !v)}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#f8fafc", color: "#334155", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Code2 size={15} aria-hidden="true" />
                <span>{showRawXml ? ui.btnHideXml : ui.btnInspectXml}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setInvoices([]);
                setSelectedId(null);
                setStatusMsg(null);
              }}
              style={{ minHeight: 40, padding: "0 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", fontWeight: 600, fontSize: 12.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>{ui.btnClear}</span>
            </button>
          </div>

          {/* Human-Readable A4 Invoice Card */}
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden", background: "#ffffff" }}>
            <div style={{ background: "#0f172a", color: "#f8fafc", padding: "14px 18px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.06em", color: "#38bdf8", fontWeight: 700 }}>
                  {selectedInvoice.formatLabel} · {selectedInvoice.complianceScore}%
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, marginTop: 2 }}>
                  {ui.invoiceWord} #{selectedInvoice.invoiceNumber}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12, color: "#cbd5e1" }}>
                  {ui.issueLabel}: <strong>{selectedInvoice.issueDate}</strong> · {ui.dueLabel}: <strong>{selectedInvoice.dueDate}</strong>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#34d399", marginTop: 2 }} translate="no" className="notranslate">
                  {selectedInvoice.grossTotal.toFixed(2)} {selectedInvoice.currency}
                </div>
              </div>
            </div>

            {/* 1-Click Quick Copy Strip */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "10px 18px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
              <button
                type="button"
                onClick={() => void copyText("inv", selectedInvoice.invoiceNumber)}
                style={{ minHeight: 34, padding: "0 10px", borderRadius: 7, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}
              >
                {copiedKey === "inv" ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                <span>{copiedKey === "inv" ? ui.copiedLabel : `${ui.copyInvNo}: ${selectedInvoice.invoiceNumber}`}</span>
              </button>
              {selectedInvoice.iban && (
                <button
                  type="button"
                  onClick={() => void copyText("iban", selectedInvoice.iban)}
                  style={{ minHeight: 34, padding: "0 10px", borderRadius: 7, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}
                >
                  {copiedKey === "iban" ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                  <span>{copiedKey === "iban" ? ui.copiedLabel : `${ui.copyIban}: ${selectedInvoice.iban}`}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void copyText("amt", selectedInvoice.grossTotal.toFixed(2))}
                style={{ minHeight: 34, padding: "0 10px", borderRadius: 7, border: "1px solid #cbd5e1", background: "#fff", color: "#0f172a", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}
              >
                {copiedKey === "amt" ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                <span>{copiedKey === "amt" ? ui.copiedLabel : `${ui.copyAmount}: ${selectedInvoice.grossTotal.toFixed(2)} ${selectedInvoice.currency}`}</span>
              </button>
              <button
                type="button"
                disabled={aiAuditBusy}
                onClick={async () => {
                  setAiAuditBusy(true);
                  setAiAuditResult(null);
                  try {
                    const payload = parsedInvoiceToDocumentPayload(selectedInvoice);
                    const res = await fetch("/api/ai/audit-invoice", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ ...payload, locale }),
                    });
                    const data = (await res.json().catch(() => null)) as {
                      score?: number;
                      status?: string;
                      checks?: Array<{ severity: string; title: string; detail: string }>;
                    } | null;
                    if (res.ok && data && Array.isArray(data.checks)) {
                      setAiAuditResult({
                        score: Number(data.score ?? selectedInvoice.complianceScore),
                        status: data.status || "pass",
                        checks: data.checks,
                      });
                    }
                  } finally {
                    setAiAuditBusy(false);
                  }
                }}
                style={{ minHeight: 34, padding: "0 12px", borderRadius: 7, border: "1px solid #93c5fd", background: "#eff6ff", color: "#1d4ed8", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5, marginLeft: "auto" }}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>{aiAuditBusy ? "AI..." : "AI Audit & Tax Tip"}</span>
              </button>
            </div>

            {aiAuditResult && (
              <div style={{ padding: "12px 18px", background: "#f0f9ff", borderBottom: "1px solid #bae6fd", display: "grid", gap: 6 }}>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: "#0369a1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>✦ AI EN 16931 Compliance Score: {aiAuditResult.score} / 100</span>
                  <button
                    type="button"
                    onClick={() => setAiAuditResult(null)}
                    style={{ border: "none", background: "transparent", color: "#0369a1", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                  >
                    ✕
                  </button>
                </div>
                {aiAuditResult.checks.slice(-3).map((chk, idx) => (
                  <div key={idx} style={{ fontSize: 12, color: "#0f172a", background: "#fff", border: "1px solid #e0f2fe", borderRadius: 7, padding: "7px 10px" }}>
                    <strong>{chk.title}:</strong> {chk.detail}
                  </div>
                ))}
              </div>
            )}

            <div style={{ padding: 18, display: "grid", gap: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                <div style={{ padding: 14, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#64748b" }}>{ui.sellerLabel}</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{selectedInvoice.sellerName}</div>
                  {selectedInvoice.sellerAddress && <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>{selectedInvoice.sellerAddress}</div>}
                  {selectedInvoice.sellerVatId && (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#1d4ed8", marginTop: 6 }} translate="no" className="notranslate">
                      {ui.vatLabel}: {selectedInvoice.sellerVatId}
                    </div>
                  )}
                </div>
                <div style={{ padding: 14, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "#64748b" }}>{ui.buyerLabel}</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>{selectedInvoice.buyerName}</div>
                  {selectedInvoice.buyerAddress && <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>{selectedInvoice.buyerAddress}</div>}
                  {selectedInvoice.buyerVatId && (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f766e", marginTop: 6 }} translate="no" className="notranslate">
                      {ui.vatLabel}: {selectedInvoice.buyerVatId}
                    </div>
                  )}
                  {selectedInvoice.buyerReference && (
                    <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }} translate="no" className="notranslate">
                      BT-10 / Ref: {selectedInvoice.buyerReference}
                    </div>
                  )}
                  {selectedInvoice.codiceDestinatario && (
                    <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }} translate="no" className="notranslate">
                      SDI Codice Destinatario: {selectedInvoice.codiceDestinatario}
                    </div>
                  )}
                </div>
              </div>

              {/* Line Items Table */}
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", color: "#334155", textAlign: "left" }}>
                      <th style={{ padding: "10px 12px" }}>{ui.colDesc}</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.colQty}</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.colUnit}</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.colVat}</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.colNet}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items.map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "10px 12px", color: "#0f172a", fontWeight: 600 }}>{it.description}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }} translate="no" className="notranslate">{it.quantity}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }} translate="no" className="notranslate">{it.unitPrice.toFixed(2)}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }} translate="no" className="notranslate">{it.taxRate}%</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700 }} translate="no" className="notranslate">
                          {it.lineTotal.toFixed(2)} {selectedInvoice.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals + Payment IBAN + Live Scannable SEPA GiroCode QR */}
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 16, paddingTop: 6 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center" }}>
                  {giroSvg && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 10,
                        borderRadius: 12,
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                      }}
                    >
                      <div
                        style={{ width: 96, height: 96, flexShrink: 0, borderRadius: 6, overflow: "hidden", border: "1px solid #e2e8f0", background: "#fff" }}
                        dangerouslySetInnerHTML={{ __html: giroSvg.replace(/width="124" height="124"/, 'width="96" height="96"') }}
                      />
                      <div style={{ maxWidth: 210 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 800, color: "#0f172a", display: "flex", alignItems: "center", gap: 5 }}>
                          <QrCode size={14} color="#1d4ed8" aria-hidden="true" />
                          <span>{ui.giroTitle}</span>
                        </div>
                        <p style={{ margin: "4px 0 0", fontSize: 11.5, color: "#475569", lineHeight: 1.45 }}>{ui.giroSub}</p>
                      </div>
                    </div>
                  )}
                  <div style={{ fontSize: 13, color: "#334155", display: "grid", gap: 4 }}>
                    <div><strong>IBAN:</strong> <span translate="no" className="notranslate">{selectedInvoice.iban || "—"}</span></div>
                    {selectedInvoice.bic && <div><strong>BIC:</strong> <span translate="no" className="notranslate">{selectedInvoice.bic}</span></div>}
                    {selectedInvoice.paymentReference && <div><strong>Ref:</strong> {selectedInvoice.paymentReference}</div>}
                  </div>
                </div>

                <div style={{ minWidth: 230, display: "grid", gap: 6, fontSize: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 14, color: "#475569" }}>
                    <span>{ui.netSubtotal}</span>
                    <strong translate="no" className="notranslate">{selectedInvoice.netTotal.toFixed(2)} {selectedInvoice.currency}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 14, color: "#475569" }}>
                    <span>{ui.vatTotal}</span>
                    <strong translate="no" className="notranslate">{selectedInvoice.taxTotal.toFixed(2)} {selectedInvoice.currency}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 14, paddingTop: 8, borderTop: "2px solid #0f172a", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    <span>{ui.totalPayable}</span>
                    <span translate="no" className="notranslate">{selectedInvoice.grossTotal.toFixed(2)} {selectedInvoice.currency}</span>
                  </div>
                </div>
              </div>

              {/* Statutory Compliance Audit Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                {selectedInvoice.checks.map((chk) => (
                  <div
                    key={`${chk.code}-${chk.label}`}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: `1px solid ${chk.severity === "pass" ? "#bbf7d0" : chk.severity === "warn" ? "#fde68a" : "#fecaca"}`,
                      background: chk.severity === "pass" ? "#f0fdf4" : chk.severity === "warn" ? "#fffbeb" : "#fef2f2",
                      display: "flex",
                      gap: 8,
                      alignItems: "flex-start",
                    }}
                  >
                    {chk.severity === "pass" ? (
                      <CheckCircle2 size={16} color="#15803d" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={16} color={chk.severity === "warn" ? "#b45309" : "#b91c1c"} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    )}
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f172a" }}>{chk.label}</div>
                      <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

              {showRawXml && (
                <pre style={{ margin: 0, padding: 14, borderRadius: 10, background: "#0f172a", color: "#e2e8f0", fontSize: 12, overflowX: "auto", maxHeight: 320 }}>
                  {selectedInvoice.rawXml}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BATCH ACCOUNTING AGGREGATOR PANEL */}
      {invoices.length > 0 && activeTab === "batch" && (
        <div style={{ marginTop: 20, display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
            <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>{ui.kpiCount}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }} translate="no" className="notranslate">{invoices.length}</div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>{ui.kpiNet}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }} translate="no" className="notranslate">
                {batchSummary.net.toFixed(2)} {batchSummary.currency}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>{ui.kpiVat}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#0f766e", marginTop: 4 }} translate="no" className="notranslate">
                {batchSummary.tax.toFixed(2)} {batchSummary.currency}
              </div>
            </div>
            <div style={{ padding: 14, borderRadius: 12, background: "#eff6ff", border: "1px solid #bfdbfe" }}>
              <div style={{ fontSize: 11.5, color: "#1e40af", fontWeight: 700, textTransform: "uppercase" }}>{ui.kpiGross}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }} translate="no" className="notranslate">
                {batchSummary.gross.toFixed(2)} {batchSummary.currency}
              </div>
            </div>
          </div>

          <div style={{ padding: 16, borderRadius: 14, background: "#0f172a", color: "#f8fafc", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <strong style={{ fontSize: 14.5 }}>
                {ui.batchBarTitle} ({batchCreditCost} Credits)
              </strong>
              <span style={{ fontSize: 12.5, color: "#94a3b8" }}>{ui.avgScoreLabel}: {batchSummary.avgScore}%</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                onClick={() => void handleBatchExport("excel")}
                style={{ minHeight: 44, padding: "0 16px", borderRadius: 10, border: "none", background: "#10b981", color: "#022c22", fontWeight: 800, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <FileSpreadsheet size={16} aria-hidden="true" />
                <span>{ui.btnBatchExcel}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("datev")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #475569", background: "#1e293b", color: "#f8fafc", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{ui.btnBatchDatev}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("fec")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #475569", background: "#1e293b", color: "#f8fafc", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <Download size={16} aria-hidden="true" />
                <span>{ui.btnBatchFec}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("csv")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #475569", background: "#1e293b", color: "#f8fafc", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <FileSpreadsheet size={16} aria-hidden="true" />
                <span>{ui.btnBatchCsv}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleBatchExport("zip")}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid #64748b", background: "rgba(255,255,255,0.1)", color: "#f8fafc", fontWeight: 700, fontSize: 13.5, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}
              >
                <FileArchive size={16} aria-hidden="true" />
                <span>{ui.btnBatchZip}</span>
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 12 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "#334155", textAlign: "left" }}>
                  <th style={{ padding: "10px 12px" }}>{ui.colDate}</th>
                  <th style={{ padding: "10px 12px" }}>{ui.colInvNo}</th>
                  <th style={{ padding: "10px 12px" }}>{ui.colVendor}</th>
                  <th style={{ padding: "10px 12px" }}>{ui.vatLabel}</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.colNet}</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.colVat}</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>{ui.totalPayable}</th>
                  <th style={{ padding: "10px 12px" }}>{ui.colAction}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "9px 12px", whiteSpace: "nowrap" }}>{inv.issueDate}</td>
                    <td style={{ padding: "9px 12px", fontWeight: 700, color: "#0f172a" }}>{inv.invoiceNumber}</td>
                    <td style={{ padding: "9px 12px" }}>{inv.sellerName}</td>
                    <td style={{ padding: "9px 12px", fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{inv.sellerVatId || "—"}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right" }} translate="no" className="notranslate">{inv.netTotal.toFixed(2)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right" }} translate="no" className="notranslate">{inv.taxTotal.toFixed(2)}</td>
                    <td style={{ padding: "9px 12px", textAlign: "right", fontWeight: 700 }} translate="no" className="notranslate">
                      {inv.grossTotal.toFixed(2)} {inv.currency}
                    </td>
                    <td style={{ padding: "9px 12px" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(inv.id);
                          setActiveTab("single");
                        }}
                        style={{ minHeight: 34, padding: "0 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#1d4ed8", fontWeight: 700, fontSize: 12, cursor: "pointer" }}
                      >
                        <span>{ui.btnInspectRow}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        deliverableLabel={paywallLabel}
        previewSummary={
          selectedInvoice
            ? {
                badge: `${selectedInvoice.formatLabel} · ${selectedInvoice.currency} · PARSED LOCALLY`,
                headline: `${selectedInvoice.invoiceNumber} — ${selectedInvoice.sellerName || "Parsed E-Invoice"}`,
                lines: [
                  `Buyer: ${selectedInvoice.buyerName || "Verified"} · Date: ${selectedInvoice.issueDate || "Parsed"}`,
                  `Gross Total: ${selectedInvoice.currency} ${selectedInvoice.grossTotal.toFixed(2)}`,
                  "✓ Clean A4 PDF + DATEV / FEC / Excel + Batch ZIP ready",
                ],
                watermarkText: "WATERMARK REMOVED ON UNLOCK",
              }
            : undefined
        }
        onFallbackDraft={selectedInvoice ? () => void handleSinglePdf(false) : undefined}
        fallbackDraftLabel={ui.btnDraftPdf}
      />
    </div>
  );
}
