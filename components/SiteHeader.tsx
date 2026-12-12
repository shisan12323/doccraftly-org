"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Coins, Menu, User, X } from "lucide-react";
import { LOCALE_MAP, SUPPORTED_LOCALES, type LocaleCode } from "@/lib/i18n";

interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  credits: number;
  isGuest: boolean;
}

const DOC_NAV_LINKS: [string, string][] = [
  ["/templates/zugferd-invoice-generator", "ZUGFeRD 2.3 PDF/A-3 Generator"],
  ["/templates/xrechnung-xml-generator", "XRechnung 3.0 XML Generator"],
  ["/templates/factur-x-invoice-maker", "Factur-X EN 16931 Maker"],
  ["/templates/en-16931-einvoice-validator", "Free E-Invoice XML / PDF Validator"],
  ["/templates/girocode-sepa-qr-invoice", "GiroCode SEPA QR Invoice"],
  ["/templates/swiss-qr-bill-rechnung-iso-20022", "Swiss QR-Bill (ISO 20022 CHF)"],
  ["/templates/saudi-zatca-fatoora-einvoice-template", "Saudi ZATCA TLV QR Invoice"],
  ["/templates/uae-pint-ae-peppol-einvoice-template", "UAE PINT AE Peppol E-Invoice"],
  ["/templates/singapore-invoicenow-iras-gst-template", "Singapore InvoiceNow 9% GST"],
  ["/templates/us-contractor-1099-nec-invoice-w9", "US IRS 1099-NEC & W-9 Statement"],
  ["/templates/australia-gst-tax-invoice-abn", "Australia ATO 10% GST Invoice"],
  ["/templates/canada-gst-hst-invoice-template", "Canada CRA GST/HST Invoice"],
  ["/templates/malaysia-lhdn-myinvois-einvoice-template", "Malaysia LHDN MyInvois SST"],
  ["/templates/japan-qualified-invoice-maker", "Japan Qualified Invoice (適格請求書)"],
  ["/templates/commercial-invoice-export-pdf", "Export Commercial Invoice PDF"],
];

const EU_VIEWER_NAV_LINKS: [string, string][] = [
  ["/xml-invoice-viewer", "EN · EU XML Invoice Viewer & Batch"],
  ["/peppol-invoice-viewer", "EN · Peppol BIS 3.0 Viewer"],
  ["/ubl-to-pdf", "EN · UBL 2.1 XML to PDF & ZIP"],
  ["/de/xrechnung-viewer", "DE · XRechnung 3.0 Viewer"],
  ["/de/xrechnung-in-pdf-umwandeln", "DE · XRechnung in PDF umwandeln"],
  ["/de/zugferd-viewer", "DE · ZUGFeRD 2.3 Viewer"],
  ["/de/schweizer-qr-rechnung-erstellen", "CH · Schweizer QR-Rechnung & XML"],
  ["/fr/lecteur-factur-x", "FR · Lecteur Factur-X (FEC)"],
  ["/fr/chorus-pro-facture-secteur-public", "FR · Chorus Pro Secteur Public"],
  ["/fr/facture-peppol-belgique-2026", "BE (FR) · Facture Peppol 2026"],
  ["/nl/peppol-factuur-belgie-2026", "BE (NL) · Peppol Factuur 2026"],
  ["/es/visor-facturae-xml", "ES · Visor Facturae XML (VeriFactu)"],
  ["/es/factura-sii-aeat-visor-xml", "ES · Visor SII AEAT & Modelo 303"],
  ["/it/aprire-file-p7m", "IT · Aprire File .P7M (FatturaPA)"],
  ["/pl/czytnik-ksef-xml", "PL · Czytnik KSeF XML FA(3)"],
  ["/pl/walidator-ksef-fa3", "PL · Walidator KSeF FA(3) 2026"],
  ["/ro/vizualizare-factura-xml-efactura", "RO · ANAF RO e-Factura XML"],
  ["/hr/e-racun-xml-preglednik", "HR · e-Račun Fiskalizacija 2.0"],
  ["/el/mydata-timologio-xml-provoli", "EL · myDATA ΑΑΔΕ XML Viewer"],
  ["/sk/peppol-elektronicka-faktura-xml-prehliadac", "SK · Peppol e-Faktúra 2027"],
  ["/nl/peppol-xml-viewer", "NL · Peppol BIS 3.0 XML Viewer"],
  ["/sv/peppol-faktura-visare", "SV · Peppol & Svefaktura Visare"],
  ["/nb/ehf-faktura-visning", "NB · EHF 3.0 Faktura Visning"],
  ["/da/oioubl-faktura-viewer", "DA · OIOUBL / NemHandel Viewer"],
  ["/fi/finvoice-xml-lukija", "FI · Finvoice 3.0 XML-lukija"],
];

const VIEWER_NAV_LINKS: [string, string][] = [
  ["/xml-invoice-viewer", "EU XML & .P7M Invoice Viewer (EN)"],
  ["/peppol-invoice-viewer", "Peppol BIS 3.0 UBL Viewer (EN)"],
  ["/ubl-to-pdf", "UBL 2.1 XML to PDF Converter (EN)"],
  ["/de/xrechnung-viewer", "DE · XRechnung 3.0 Viewer & DATEV"],
  ["/de/zugferd-viewer", "DE · ZUGFeRD 2.3 PDF/A-3 Viewer"],
  ["/fr/lecteur-factur-x", "FR · Lecteur Factur-X & Export FEC"],
  ["/it/aprire-file-p7m", "IT · Aprire File .P7M (FatturaPA)"],
  ["/pl/czytnik-ksef-xml", "PL · Czytnik KSeF XML FA(2)/FA(3)"],
  ["/nl/peppol-xml-viewer", "NL/BE · Peppol XML Viewer"],
];

const VIEWER_ONLY_LOCALES: Record<
  string,
  {
    code: string;
    label: string;
    nativeName: string;
    href: string;
    navWorkbench: string;
    navPricing: string;
    navLibrary: string;
    navSignIn: string;
  }
> = {
  el: {
    code: "el",
    label: "EL",
    nativeName: "Ελληνικά",
    href: "/el/mydata-timologio-xml-provoli",
    navWorkbench: "Προβολή XML",
    navPricing: "Τιμές",
    navLibrary: "Βιβλιοθήκη",
    navSignIn: "Σύνδεση",
  },
  sk: {
    code: "sk",
    label: "SK",
    nativeName: "Slovenčina",
    href: "/sk/peppol-elektronicka-faktura-xml-prehliadac",
    navWorkbench: "Prehliadač XML",
    navPricing: "Cenník",
    navLibrary: "Knižnica",
    navSignIn: "Prihlásiť sa",
  },
  ro: {
    code: "ro",
    label: "RO",
    nativeName: "Română",
    href: "/ro/vizualizare-factura-xml-efactura",
    navWorkbench: "Vizualizare XML",
    navPricing: "Prețuri",
    navLibrary: "Bibliotecă",
    navSignIn: "Autentificare",
  },
  hr: {
    code: "hr",
    label: "HR",
    nativeName: "Hrvatski",
    href: "/hr/e-racun-xml-preglednik",
    navWorkbench: "e-Račun Preglednik",
    navPricing: "Cijene",
    navLibrary: "Knjižnica",
    navSignIn: "Prijava",
  },
};

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const extraLocaleKey = Object.keys(VIEWER_ONLY_LOCALES).find(
    (loc) => pathname === `/${loc}` || pathname.startsWith(`/${loc}/`)
  );
  const currentLocale: string =
    extraLocaleKey ||
    SUPPORTED_LOCALES.find((loc) => loc !== "en" && (pathname === `/${loc}` || pathname.startsWith(`/${loc}/`))) ||
    "en";
  const t = extraLocaleKey
    ? VIEWER_ONLY_LOCALES[extraLocaleKey]
    : LOCALE_MAP[currentLocale as LocaleCode];

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { user?: UserSummary | null } | null) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => {});

    const onBalanceUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent<{ credits?: number; user?: UserSummary | null }>).detail;
      if (detail?.user !== undefined) {
        setUser(detail.user);
      } else if (typeof detail?.credits === "number") {
        setUser((prev) => (prev ? { ...prev, credits: detail.credits as number } : prev));
      }
    };
    window.addEventListener("dc-auth-updated", onBalanceUpdate);
    return () => {
      active = false;
      window.removeEventListener("dc-auth-updated", onBalanceUpdate);
    };
  }, []);

  return (
    <header className="dc-header">
      <div className="dc-container dc-header-inner">
        <Link href={t.href} className="dc-brand">
          <img src="/icon.svg" alt="DocCraftly" width={28} height={28} className="dc-brand-mark" />
          <span>DocCraftly</span>
        </Link>

        <nav className="dc-nav" aria-label="Main Navigation">
          <Link href="/" className="dc-nav-link">
            <span>{t.navWorkbench}</span>
          </Link>
          <details style={{ position: "relative" }}>
            <summary className="dc-nav-link" style={{ listStyle: "none" }}>
              <span>EU XML Viewers</span>
              <ChevronDown size={14} aria-hidden="true" />
            </summary>
            <div className="dc-dropdown-panel">
              {EU_VIEWER_NAV_LINKS.map(([href, label]) => (
                <Link key={href} href={href} className="dc-dropdown-item">
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </details>
          <details style={{ position: "relative" }}>
            <summary className="dc-nav-link" style={{ listStyle: "none" }}>
              <span>E-Invoice &amp; Docs</span>
              <ChevronDown size={14} aria-hidden="true" />
            </summary>
            <div className="dc-dropdown-panel">
              {DOC_NAV_LINKS.map(([href, label]) => (
                <Link key={href} href={href} className="dc-dropdown-item">
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </details>
          <Link href="/pricing" className="dc-nav-link">
            <span>{t.navPricing}</span>
          </Link>
          <Link href="/library" className="dc-nav-link">
            <span>{t.navLibrary}</span>
          </Link>
        </nav>

        <div className="dc-header-actions">
          <label className="sr-only" htmlFor="dc-lang-switcher" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
            Language
          </label>
          <select
            id="dc-lang-switcher"
            className="dc-lang-select dc-desktop-only"
            value={currentLocale}
            onChange={(e) => {
              const val = e.target.value;
              const extra = VIEWER_ONLY_LOCALES[val];
              if (extra) {
                router.push(extra.href);
                return;
              }
              const target = LOCALE_MAP[val as LocaleCode];
              if (target) router.push(target.href);
            }}
          >
            {SUPPORTED_LOCALES.map((loc) => (
              <option key={loc} value={loc}>
                {LOCALE_MAP[loc].label} · {LOCALE_MAP[loc].nativeName}
              </option>
            ))}
            {Object.values(VIEWER_ONLY_LOCALES).map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.label} · {loc.nativeName}
              </option>
            ))}
          </select>

          {user ? (
            <Link href="/library" className="dc-btn dc-btn-outline dc-btn-sm dc-header-cta">
              <Coins size={14} />
              <span>{user.credits}</span>
            </Link>
          ) : (
            <Link href="/auth" className="dc-btn dc-btn-primary dc-btn-sm dc-header-cta">
              <User size={14} />
              <span>{t.navSignIn}</span>
            </Link>
          )}

          <button
            type="button"
            className="dc-mobile-menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="dc-mobile-drawer">
          <div className="dc-container dc-mobile-drawer-inner">
            <div className="dc-mobile-links">
              <Link href="/" className="dc-mobile-link" onClick={() => setMenuOpen(false)}>
                {t.navWorkbench}
              </Link>
              <Link href="/pricing" className="dc-mobile-link" onClick={() => setMenuOpen(false)}>
                {t.navPricing}
              </Link>
              <Link href="/library" className="dc-mobile-link" onClick={() => setMenuOpen(false)}>
                {t.navLibrary}
              </Link>
            </div>
            <div className="dc-mobile-subhead">EU Zero-Upload XML &amp; .P7M Viewers</div>
            <div className="dc-mobile-sublinks">
              {EU_VIEWER_NAV_LINKS.slice(0, 8).map(([href, label]) => (
                <Link key={href} href={href} className="dc-mobile-sublink" onClick={() => setMenuOpen(false)}>
                  <span>{label}</span>
                </Link>
              ))}
            </div>
            <div className="dc-mobile-subhead">Popular E-Invoice &amp; Compliance Tools</div>
            <div className="dc-mobile-sublinks">
              {DOC_NAV_LINKS.slice(0, 6).map(([href, label]) => (
                <Link key={href} href={href} className="dc-mobile-sublink" onClick={() => setMenuOpen(false)}>
                  {label}
                </Link>
              ))}
            </div>
            <div className="dc-mobile-lang-row">
              <span>Language</span>
              <select
                aria-label="Mobile Language"
                className="dc-lang-select"
                value={currentLocale}
                onChange={(e) => {
                  const val = e.target.value;
                  setMenuOpen(false);
                  const extra = VIEWER_ONLY_LOCALES[val];
                  if (extra) {
                    router.push(extra.href);
                    return;
                  }
                  const target = LOCALE_MAP[val as LocaleCode];
                  if (target) router.push(target.href);
                }}
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc} value={loc}>
                    {LOCALE_MAP[loc].label} · {LOCALE_MAP[loc].nativeName}
                  </option>
                ))}
                {Object.values(VIEWER_ONLY_LOCALES).map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.label} · {loc.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
