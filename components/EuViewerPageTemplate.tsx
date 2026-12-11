import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, ShieldCheck } from "lucide-react";
import { EuInvoiceViewerWorkbench } from "@/components/EuInvoiceViewerWorkbench";
import { GovMandateSpotlight } from "@/components/GovMandateSpotlight";
import { SaasConversionShowcase } from "@/components/SaasConversionShowcase";
import { CREDIT_PACKS } from "@/lib/credits";
import { getDocTemplateBySlug, getMergedPayloadForTemplate } from "@/lib/doc-templates";
import { EU_VIEWER_PAGES, type EuViewerPageSpec, type ViewerLocale } from "@/lib/eu-viewer-pages";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

const TEMPLATE_CHROME: Record<
  ViewerLocale,
  {
    crumbHub: string;
    colCapability: string;
    colFree: string;
    colPro: string;
    oneTimeLabel: string;
    choosePackPrefix: string;
    openTool: string;
  }
> = {
  en: {
    crumbHub: "EU & Nordic E-Invoice Viewers",
    colCapability: "Capability",
    colFree: "Free Browser Mode",
    colPro: "One-Time Credit Pack",
    oneTimeLabel: "one-time · permanent credits",
    choosePackPrefix: "Choose",
    openTool: "Open Tool",
  },
  de: {
    crumbHub: "E-Rechnung Viewer",
    colCapability: "Funktion",
    colFree: "Kostenlos im Browser",
    colPro: "Einmaliges Credit-Paket",
    oneTimeLabel: "einmalig · unbegrenzt gültig",
    choosePackPrefix: "Auswählen:",
    openTool: "Tool öffnen",
  },
  fr: {
    crumbHub: "Lecteurs Facture XML",
    colCapability: "Fonctionnalité",
    colFree: "Mode Gratuit Local",
    colPro: "Pack Crédits Unique",
    oneTimeLabel: "paiement unique · crédits permanents",
    choosePackPrefix: "Choisir",
    openTool: "Ouvrir l'outil",
  },
  it: {
    crumbHub: "Lettori Fattura XML & P7M",
    colCapability: "Funzionalità",
    colFree: "Modalità Gratuita Locale",
    colPro: "Pacchetto Crediti Una Tantum",
    oneTimeLabel: "una tantum · senza scadenza",
    choosePackPrefix: "Scegli",
    openTool: "Apri strumento",
  },
  pl: {
    crumbHub: "Czytniki e-Faktur KSeF & UE",
    colCapability: "Funkcja",
    colFree: "Darmowy tryb lokalny",
    colPro: "Jednorazowy pakiet kredytów",
    oneTimeLabel: "jednorazowo · bez wygasania",
    choosePackPrefix: "Wybierz",
    openTool: "Otwórz narzędzie",
  },
  nl: {
    crumbHub: "Peppol & XML Viewers",
    colCapability: "Functie",
    colFree: "Gratis Browser-modus",
    colPro: "Eenmalig Creditpakket",
    oneTimeLabel: "eenmalig · blijvend geldig",
    choosePackPrefix: "Kies",
    openTool: "Tool openen",
  },
  es: {
    crumbHub: "Visores Facturae & XML UE",
    colCapability: "Capacidad",
    colFree: "Modo Local Gratis",
    colPro: "Pack Créditos Único",
    oneTimeLabel: "pago único · sin caducidad",
    choosePackPrefix: "Elegir",
    openTool: "Abrir herramienta",
  },
  sv: {
    crumbHub: "Peppol & XML-fakturavisare",
    colCapability: "Funktion",
    colFree: "Gratis i webbläsaren",
    colPro: "Engångskrediter",
    oneTimeLabel: "engångsbelopp · löper aldrig ut",
    choosePackPrefix: "Välj",
    openTool: "Öppna verktyg",
  },
  nb: {
    crumbHub: "EHF & XML Fakturavisere",
    colCapability: "Funksjon",
    colFree: "Gratis i nettleseren",
    colPro: "Engangspakke",
    oneTimeLabel: "engangskjøp · utløper aldri",
    choosePackPrefix: "Velg",
    openTool: "Åpne verktøy",
  },
  da: {
    crumbHub: "OIOUBL & XML Fakturaviewere",
    colCapability: "Funktion",
    colFree: "Gratis i browseren",
    colPro: "Engangskreditter",
    oneTimeLabel: "engangsbetaling · udløber aldrig",
    choosePackPrefix: "Vælg",
    openTool: "Åbn værktøj",
  },
  fi: {
    crumbHub: "Finvoice & XML-laskulukijat",
    colCapability: "Ominaisuus",
    colFree: "Ilmainen selaimessa",
    colPro: "Kertamaksupaketti",
    oneTimeLabel: "kertamaksu · ei vanhene",
    choosePackPrefix: "Valitse",
    openTool: "Avaa työkalu",
  },
  ro: {
    crumbHub: "Vizualizatoare RO e-Factura & XML",
    colCapability: "Funcționalitate",
    colFree: "Mod Gratuit Local",
    colPro: "Pachet Credite Unic",
    oneTimeLabel: "plată unică · fără expirare",
    choosePackPrefix: "Alege",
    openTool: "Deschide instrumentul",
  },
  hr: {
    crumbHub: "e-Račun & EU XML Preglednici",
    colCapability: "Značajka",
    colFree: "Besplatno u pregledniku",
    colPro: "Jednokratni paket kredita",
    oneTimeLabel: "jednokratno · bez isteka",
    choosePackPrefix: "Odaberi",
    openTool: "Otvori alat",
  },
  el: {
    crumbHub: "Εργαλεία myDATA & Ευρωπαϊκά XML",
    colCapability: "Δυνατότητα",
    colFree: "Δωρεάν στον Browser",
    colPro: "Εφάπαξ Πακέτο Credits",
    oneTimeLabel: "εφάπαξ · δεν λήγουν",
    choosePackPrefix: "Επιλογή",
    openTool: "Άνοιγμα εργαλείου",
  },
  sk: {
    crumbHub: "SK & EÚ XML Prehliadače e-Faktúr",
    colCapability: "Funkcia",
    colFree: "Zadarmo lokálne",
    colPro: "Jednorazový balík kreditov",
    oneTimeLabel: "jednorazovo · bez expirácie",
    choosePackPrefix: "Vybrať",
    openTool: "Otvoriť nástroj",
  },
};

export function buildEuViewerMetadata(page: EuViewerPageSpec): Metadata {
  const url = absoluteUrl(page.path);
  const ogImg = absoluteUrl(page.ogImage);

  // Strictly reciprocal 17-URL hreflang cluster: ONLY emit hreflangMap on pages that ARE members of the cluster!
  const hreflangMap: Record<string, string> = {
    "x-default": absoluteUrl("/xml-invoice-viewer"),
    en: absoluteUrl("/xml-invoice-viewer"),
    de: absoluteUrl("/de/xrechnung-viewer"),
    fr: absoluteUrl("/fr/lecteur-factur-x"),
    "fr-BE": absoluteUrl("/fr/facture-peppol-belgique-2026"),
    es: absoluteUrl("/es/visor-facturae-xml"),
    it: absoluteUrl("/it/aprire-file-p7m"),
    pl: absoluteUrl("/pl/czytnik-ksef-xml"),
    nl: absoluteUrl("/nl/peppol-xml-viewer"),
    "nl-BE": absoluteUrl("/nl/peppol-factuur-belgie-2026"),
    sv: absoluteUrl("/sv/peppol-faktura-visare"),
    nb: absoluteUrl("/nb/ehf-faktura-visning"),
    da: absoluteUrl("/da/oioubl-faktura-viewer"),
    fi: absoluteUrl("/fi/finvoice-xml-lukija"),
    ro: absoluteUrl("/ro/vizualizare-factura-xml-efactura"),
    hr: absoluteUrl("/hr/e-racun-xml-preglednik"),
    el: absoluteUrl("/el/mydata-timologio-xml-provoli"),
    sk: absoluteUrl("/sk/peppol-elektronicka-faktura-xml-prehliadac"),
  };
  const isClusterMember = Object.values(hreflangMap).includes(url);

  return {
    title: `${page.title} | ${SITE_NAME}`,
    description: page.metaDescription,
    keywords: [
      ...page.keywords.core,
      ...page.keywords.secondary,
      ...page.keywords.scene,
      ...page.keywords.longtail,
    ],
    alternates: isClusterMember
      ? { canonical: url, languages: hreflangMap }
      : { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url,
      title: page.title,
      description: page.metaDescription,
      images: [{ url: ogImg, width: 1200, height: 630, alt: page.ogAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.metaDescription,
      images: [ogImg],
    },
  };
}

export function EuViewerPageTemplate({ page }: { page: EuViewerPageSpec }) {
  const chrome = TEMPLATE_CHROME[page.locale];
  const v = page.layoutVariant;
  const pageUrl = absoluteUrl(page.path);
  const sameLocale = EU_VIEWER_PAGES.filter((p) => p.id !== page.id && p.locale === page.locale);
  const otherLocales = EU_VIEWER_PAGES.filter((p) => p.id !== page.id && p.locale !== page.locale);
  const related = [...sameLocale, ...otherLocales].slice(0, 6);

  const walkthroughImgs = [
    `/img-eu/${page.id}/specimen.webp`,
    `/img-eu/${page.id}/compliance.webp`,
    `/img-eu/${page.id}/batch.webp`,
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `${page.h1} — ${SITE_NAME}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: page.locale,
        url: pageUrl,
        image: absoluteUrl(page.ogImage),
        description: page.metaDescription,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "HowTo",
        name: page.h2Steps,
        step: page.steps.map((s, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: s.title,
          text: s.detail,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: chrome.crumbHub, item: absoluteUrl("/xml-invoice-viewer") },
          { "@type": "ListItem", position: 3, name: page.h1, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  // H2 #1: Why Zero-Upload + Spec Card + Unique Page OG Image (varies layout on v=3)
  const whySection =
    v === 3 ? (
      <section key="why" className="dc-section">
        <h2 className="dc-section-heading">{page.h2Why}</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 12,
            marginBottom: 20,
            background: "#0f172a",
            color: "#f8fafc",
            borderRadius: 16,
            padding: 18,
          }}
        >
          {page.specMetrics.map((m) => (
            <div key={m.label} style={{ background: "rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>{m.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4, color: "#38bdf8" }}>{m.value}</div>
            </div>
          ))}
        </div>
        <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "start", gap: 24 }}>
          <div>
            <p style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--dc-ink)", lineHeight: 1.55, margin: "0 0 12px" }}>
              {page.whyLead}
            </p>
            {page.whyParagraphs.map((para, idx) => (
              <p key={idx} style={{ fontSize: "0.95rem", color: "var(--dc-ink-muted)", lineHeight: 1.7, margin: "0 0 12px" }}>
                {para}
              </p>
            ))}
            <ul className="dc-checklist" style={{ marginTop: 14 }}>
              {page.checklist.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={18} color="#0d9488" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <figure className="dc-og-figure" style={{ margin: 0 }}>
            <img src={page.ogImage} alt={page.ogAlt} width={1200} height={630} loading="eager" />
            <figcaption className="dc-og-caption">{page.ogAlt}</figcaption>
          </figure>
        </div>
      </section>
    ) : (
      <section key="why" className="dc-section">
        <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "start", gap: 28 }}>
          <div style={{ order: v === 4 ? 2 : 1 }}>
            <h2 className="dc-section-heading" style={{ marginTop: 0 }}>{page.h2Why}</h2>
            <p style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--dc-ink)", lineHeight: 1.55, margin: "0 0 12px" }}>
              {page.whyLead}
            </p>
            {page.whyParagraphs.map((para, idx) => (
              <p key={idx} style={{ fontSize: "0.95rem", color: "var(--dc-ink-muted)", lineHeight: 1.7, margin: "0 0 12px" }}>
                {para}
              </p>
            ))}
            <ul className="dc-checklist" style={{ marginTop: 14 }}>
              {page.checklist.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={18} color="#0d9488" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: "grid", gap: 18, order: v === 4 ? 1 : 2 }}>
            <div style={{ background: v === 2 ? "#0b2533" : "#0f172a", color: "#f8fafc", borderRadius: 16, padding: 22 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: "#38bdf8", textTransform: "uppercase", marginBottom: 12 }}>
                {page.specTitle}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {page.specMetrics.map((m) => (
                  <div key={m.label} style={{ background: "rgba(255,255,255,0.07)", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>{m.label}</div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4 }}>{m.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <figure className="dc-og-figure" style={{ margin: 0 }}>
              <img src={page.ogImage} alt={page.ogAlt} width={1200} height={630} loading="eager" />
              <figcaption className="dc-og-caption">{page.ogAlt}</figcaption>
            </figure>
          </div>
        </div>
      </section>
    );

  // H2 #2: Visual Workflow Showcase with 3 Unique Walkthrough Images (3 distinct gallery architectures!)
  const visualSection = (
    <section key="visual" className="dc-section">
      <h2 className="dc-section-heading">{page.h2Visual}</h2>
      <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.96rem", maxWidth: 800, margin: "0 0 18px" }}>
        {page.visualIntro}
      </p>

      {v === 2 ? (
        /* Alternating Horizontal Media Rows */
        <div style={{ display: "grid", gap: 20 }}>
          {page.visualCards.map((c, idx) => (
            <article key={c.title} className="dc-card" style={{ padding: 18 }}>
              <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "center", gap: 20 }}>
                <figure style={{ margin: 0, order: idx % 2 === 1 ? 2 : 1, borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0" }}>
                  <img src={walkthroughImgs[idx] || walkthroughImgs[0]} alt={`${c.title} — ${page.countryLabel}`} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="eager" />
                </figure>
                <div style={{ order: idx % 2 === 1 ? 1 : 2, display: "grid", gap: 10 }}>
                  <span className="dc-badge dc-badge-cobalt" style={{ justifySelf: "start" }}>{c.tag}</span>
                  <h3 style={{ margin: 0, fontSize: "1.12rem", color: "var(--dc-ink)" }}>{c.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--dc-ink-muted)", lineHeight: 1.65 }}>{c.detail}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : v === 1 || v === 4 ? (
        /* Bento Grid: 1 Featured Wide Visual + 2 Side-by-Side */
        <div style={{ display: "grid", gap: 18 }}>
          {page.visualCards[0] && (
            <figure className="dc-card" style={{ margin: 0, padding: 0, overflow: "hidden" }}>
              <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "center", gap: 0 }}>
                <img src={walkthroughImgs[0]} alt={`${page.visualCards[0].title} — ${page.countryLabel}`} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="eager" />
                <figcaption style={{ padding: 22, display: "grid", gap: 10 }}>
                  <span className="dc-badge dc-badge-cobalt" style={{ justifySelf: "start" }}>{page.visualCards[0].tag}</span>
                  <h3 style={{ margin: 0, fontSize: "1.14rem", color: "var(--dc-ink)" }}>{page.visualCards[0].title}</h3>
                  <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--dc-ink-muted)", lineHeight: 1.65 }}>{page.visualCards[0].detail}</p>
                </figcaption>
              </div>
            </figure>
          )}
          <div className="dc-card-grid dc-card-grid-2" style={{ gap: 18 }}>
            {page.visualCards.slice(1).map((c, idx) => (
              <figure key={c.title} className="dc-card" style={{ margin: 0, padding: 0, overflow: "hidden" }}>
                <img src={walkthroughImgs[idx + 1] || walkthroughImgs[0]} alt={`${c.title} — ${page.countryLabel}`} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="eager" />
                <figcaption style={{ padding: 16, display: "grid", gap: 8 }}>
                  <span className="dc-badge dc-badge-cobalt" style={{ justifySelf: "start" }}>{c.tag}</span>
                  <h3 style={{ margin: 0, fontSize: "1.04rem", color: "var(--dc-ink)" }}>{c.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{c.detail}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : (
        /* Classic 3-Column Visual Walkthrough Cards */
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {page.visualCards.map((c, idx) => (
            <figure key={c.title} className="dc-card" style={{ margin: 0, padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <img src={walkthroughImgs[idx] || walkthroughImgs[0]} alt={`${c.title} — ${page.countryLabel}`} width={1200} height={750} style={{ width: "100%", height: "auto", display: "block" }} loading="eager" />
              <figcaption style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{c.tag}</span>
                <h3 style={{ margin: 0, fontSize: "1.04rem", color: "var(--dc-ink)" }}>{c.title}</h3>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{c.detail}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );

  // H2 #3: 3-Step HowTo (Horizontal Cards vs Vertical Timeline Rail vs Compact Strip!)
  const stepsSection = (
    <section key="steps" className="dc-section">
      <h2 className="dc-section-heading">{page.h2Steps}</h2>
      {v === 1 ? (
        /* Vertical Left-Rail Timeline */
        <div style={{ display: "grid", gap: 14, borderLeft: "3px solid #1d4ed8", paddingLeft: 20, marginLeft: 8 }}>
          {page.steps.map((s) => (
            <article key={s.num} className="dc-card" style={{ display: "grid", gap: 6, padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 800, padding: "3px 9px", borderRadius: 999, background: "#1d4ed8", color: "#fff", fontFamily: "monospace" }}>
                  STEP {s.num}
                </span>
                <h3 style={{ margin: 0, fontSize: "1.04rem", color: "var(--dc-ink)" }}>{s.title}</h3>
              </div>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{s.detail}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {page.steps.map((s) => (
            <article
              key={s.num}
              className="dc-card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                borderTop: v === 4 ? "4px solid #0d9488" : undefined,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 40,
                  height: 40,
                  borderRadius: v === 3 ? 999 : 10,
                  background: v === 4 ? "#0f766e" : "#1d4ed8",
                  color: "#fff",
                  fontWeight: 800,
                  fontFamily: "ui-monospace, SFMono-Regular, monospace",
                }}
              >
                {s.num}
              </span>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{s.title}</h3>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{s.detail}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  // H2 #4: Single Free vs Batch Pro Comparison (Data Table vs Dual Executive Cards!)
  const compareSection = (
    <section key="compare" className="dc-section">
      <h2 className="dc-section-heading">{page.h2BatchCompare}</h2>
      <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.95rem", maxWidth: 800, margin: "0 0 18px" }}>
        {page.batchCompareIntro}
      </p>
      {v === 2 || v === 4 ? (
        <div className="dc-card-grid dc-card-grid-2" style={{ gap: 18 }}>
          <article className="dc-card" style={{ borderTop: "4px solid #64748b", padding: 20 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "1.08rem", color: "#334155" }}>{chrome.colFree}</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
              {page.compareRows.map((row) => (
                <li key={row.feature} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderBottom: "1px solid #e2e8f0", paddingBottom: 8, fontSize: "0.9rem" }}>
                  <span style={{ color: "var(--dc-ink)", fontWeight: 600 }}>{row.feature}</span>
                  <span style={{ color: "var(--dc-ink-muted)", textAlign: "right" }}>{row.singleFree}</span>
                </li>
              ))}
            </ul>
          </article>
          <article className="dc-card" style={{ borderTop: "4px solid #1d4ed8", background: "#f8fbff", padding: 20 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: "1.08rem", color: "#1d4ed8" }}>{chrome.colPro}</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
              {page.compareRows.map((row) => (
                <li key={row.feature} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderBottom: "1px solid #dbeafe", paddingBottom: 8, fontSize: "0.9rem" }}>
                  <span style={{ color: "var(--dc-ink)", fontWeight: 600 }}>{row.feature}</span>
                  <span style={{ color: "#0f766e", fontWeight: 700, textAlign: "right" }}>{row.batchPro}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      ) : (
        <div className="dc-card" style={{ padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.92rem" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", color: "#0f172a", textAlign: "left" }}>
                <th style={{ padding: "12px 16px" }}>{chrome.colCapability}</th>
                <th style={{ padding: "12px 16px" }}>{chrome.colFree}</th>
                <th style={{ padding: "12px 16px", color: "#1d4ed8" }}>{chrome.colPro}</th>
              </tr>
            </thead>
            <tbody>
              {page.compareRows.map((row) => (
                <tr key={row.feature} style={{ borderTop: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "12px 16px", fontWeight: 700, color: "var(--dc-ink)" }}>{row.feature}</td>
                  <td style={{ padding: "12px 16px", color: "var(--dc-ink-muted)" }}>{row.singleFree}</td>
                  <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f766e" }}>{row.batchPro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  // H2 #5: Compliance Scope & Honest Boundaries
  const scopeSection = (
    <section key="scope" className="dc-section">
      <h2 className="dc-section-heading">{page.h2Scope}</h2>
      <div className="dc-card-grid dc-card-grid-2" style={{ gap: 20 }}>
        <article className="dc-card" style={{ borderTop: "4px solid #0d9488" }}>
          <h3 style={{ margin: "0 0 10px", fontSize: "1.06rem", color: "#0f766e" }}>{page.inScopeTitle}</h3>
          <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: "0.93rem", color: "var(--dc-ink)" }}>
            {page.inScope.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
        <article className="dc-card" style={{ borderTop: "4px solid #b45309" }}>
          <h3 style={{ margin: "0 0 10px", fontSize: "1.06rem", color: "#9a3412" }}>{page.outScopeTitle}</h3>
          <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: "0.93rem", color: "var(--dc-ink-muted)" }}>
            {page.outScope.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );

  // H2 #6: Who Uses & Real Scenarios
  const personasSection = (
    <section key="personas" className="dc-section">
      <h2 className="dc-section-heading">{page.h2Personas}</h2>
      <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
        {page.personas.map((p) => (
          <article key={p.role} className="dc-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{p.badge}</span>
            <h3 style={{ margin: 0, fontSize: "1.05rem", color: "var(--dc-ink)" }}>{p.role}</h3>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>
              {p.scenario}
            </p>
            <p style={{ margin: "auto 0 0", paddingTop: 10, borderTop: "1px solid #e2e8f0", fontSize: "0.88rem", fontWeight: 700, color: "#0f766e", display: "flex", gap: 6, alignItems: "flex-start" }}>
              <Check size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>{p.outcome}</span>
            </p>
          </article>
        ))}
      </div>
    </section>
  );

  // 5 Genuinely Distinct Archetype Flows
  const orderedBody =
    v === 0
      ? [whySection, visualSection, stepsSection, compareSection, scopeSection, personasSection]
      : v === 1
        ? [visualSection, stepsSection, whySection, compareSection, personasSection, scopeSection]
        : v === 2
          ? [scopeSection, compareSection, visualSection, whySection, stepsSection, personasSection]
          : v === 3
            ? [personasSection, visualSection, whySection, stepsSection, compareSection, scopeSection]
            : [stepsSection, whySection, scopeSection, visualSection, compareSection, personasSection];

  return (
    <div className="dc-container" lang={page.locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Differentiated Hero Archetypes -> Tool Always Directly Above the Fold */}
      <section
        className="dc-hero"
        style={{
          textAlign: v === 1 ? "center" : "left",
          borderTop: v === 3 ? "4px solid #1d4ed8" : undefined,
          paddingTop: v === 3 ? 20 : undefined,
        }}
      >
        <nav
          className="dc-breadcrumb"
          aria-label="Breadcrumb"
          style={{ justifyContent: v === 1 ? "center" : "flex-start" }}
        >
          <Link href="/"><span>DocCraftly</span></Link>
          <span>/</span>
          <Link href="/xml-invoice-viewer"><span>{chrome.crumbHub}</span></Link>
          <span>/</span>
          <span>{page.countryLabel}</span>
        </nav>

        {v === 2 ? (
          <div className="dc-card-grid dc-card-grid-2" style={{ alignItems: "center", gap: 20 }}>
            <div>
              <div className="dc-hero-badge" style={{ whiteSpace: "normal", lineHeight: 1.4 }}>{page.badge}</div>
              <h1 className="dc-hero-title">{page.h1}</h1>
              <p className="dc-hero-lead" style={{ textWrap: "balance" }}>{page.lead}</p>
            </div>
            <div style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 14, padding: 16, display: "grid", gap: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#1d4ed8", textTransform: "uppercase" }}>{page.standardLabel}</div>
              {page.trustBadges.map((b) => (
                <div key={b} style={{ fontSize: 13.5, fontWeight: 600, color: "#0f172a", display: "flex", alignItems: "center", gap: 7 }}>
                  <ShieldCheck size={15} color="#0d9488" aria-hidden="true" />
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="dc-hero-badge" style={{ whiteSpace: "normal", lineHeight: 1.4 }}>{page.badge}</div>
            <h1 className="dc-hero-title">{page.h1}</h1>
            <p className="dc-hero-lead" style={{ textWrap: "balance", marginInline: v === 1 ? "auto" : undefined }}>{page.lead}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: v === 1 ? "center" : "flex-start" }}>
              {page.trustBadges.map((b) => (
                <span
                  key={b}
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    padding: "5px 11px",
                    borderRadius: 999,
                    background: "#fff",
                    border: "1px solid #cbd5e1",
                    color: "#0f172a",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <ShieldCheck size={14} color="#0d9488" aria-hidden="true" />
                  <span>{b}</span>
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      {/* First-Fold Real Interactive 100% Browser-Local EU & Nordic Viewer + Batch Aggregator */}
      {/* Live German Swiss QR-Bill Generator when page promises "erstellen" */}
      {page.id === "de-schweizer-qr-rechnung-erstellen" && (
        <GovMandateSpotlight
          slug="swiss-qr-bill-rechnung-iso-20022"
          locale="de"
          payload={getMergedPayloadForTemplate(getDocTemplateBySlug("swiss-qr-bill-rechnung-iso-20022"))}
        />
      )}

      <EuInvoiceViewerWorkbench
        locale={page.locale}
        defaultFormat={page.defaultFormat}
        defaultTab={page.defaultTab}
        pageSlug={page.id}
        labels={page.uiLabels}
      />

      <SaasConversionShowcase />

      {/* 6 Distinctly Ordered & Styled Core H2 Sections */}
      {orderedBody}

      {/* H2 #7: Single-Source One-Time Credit Packs */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Pricing}</h2>
        <p style={{ color: "var(--dc-ink-muted)", fontSize: "0.95rem", maxWidth: 780, margin: "0 0 18px" }}>
          {page.pricingSub}
        </p>
        <div className="dc-card-grid dc-card-grid-3" style={{ gap: 18 }}>
          {CREDIT_PACKS.map((pack) => (
            <article
              key={pack.id}
              className="dc-card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                border: pack.id === "business" ? "2px solid #1d4ed8" : undefined,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>{pack.name}</h3>
                <span className="dc-badge dc-badge-cobalt">{pack.badge}</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "var(--dc-ink)" }} translate="no" className="notranslate">
                ${pack.priceUsd}{" "}
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--dc-ink-muted)" }}>
                  {chrome.oneTimeLabel} ({pack.credits})
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--dc-ink-muted)" }}>{pack.description}</p>
              <ul style={{ margin: "4px 0 12px", paddingLeft: 18, display: "grid", gap: 6, fontSize: "0.88rem", color: "var(--dc-ink)" }}>
                {pack.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <Link
                href="/pricing"
                style={{
                  marginTop: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 44,
                  borderRadius: 10,
                  background: "#1d4ed8",
                  color: "#fff",
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "0.92rem",
                }}
              >
                <span>{chrome.choosePackPrefix} {pack.name}</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* H2 #8: 6 Deep Native FAQs (Accordion vs 2-Column Open Grid depending on archetype) */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Faq}</h2>
        {v === 1 || v === 3 ? (
          <div className="dc-card-grid dc-card-grid-2" style={{ gap: 16 }}>
            {page.faqs.map((faq) => (
              <article key={faq.question} className="dc-card" style={{ padding: 18 }}>
                <h3 style={{ margin: "0 0 8px", fontSize: "1rem", color: "var(--dc-ink)" }}>{faq.question}</h3>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--dc-ink-muted)", lineHeight: 1.6 }}>{faq.answer}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="dc-faq-list">
            {page.faqs.map((faq) => (
              <details key={faq.question} className="dc-faq-item">
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        )}
      </section>

      {/* H2 #9: Related European & Nordic E-Invoice Viewers */}
      <section className="dc-section">
        <h2 className="dc-section-heading">{page.h2Related}</h2>
        <div className="dc-card-grid dc-card-grid-3">
          {related.map((rel) => (
            <Link key={rel.id} href={rel.path} className="dc-card dc-card-link">
              <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>{rel.badge}</span>
              <strong style={{ color: "var(--dc-ink)" }}>{rel.h1}</strong>
              <span style={{ fontSize: "0.84rem", color: "var(--dc-ink-muted)" }}>{rel.standardLabel}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", fontWeight: 700, color: "var(--dc-primary)", marginTop: "auto" }}>
                <span>{chrome.openTool}</span> <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
