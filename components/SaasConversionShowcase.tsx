"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Play, ShieldCheck, Star, X } from "lucide-react";

const DC_CRO_LOCALE: Record<
  string,
  {
    zeroUpload: string;
    zeroSub: string;
    guarantee: string;
    guaranteeSub: string;
    oneTime: string;
    oneTimeSub: string;
    demoPill: string;
    draftUnlock: string;
    tryAbove: string;
    seePacks: string;
    whySwitch: string;
    compareTitle: string;
    feedbackLead: string;
    feedbackSub: string;
  }
> = {
  de: {
    zeroUpload: "0 Bytes hochgeladen",
    zeroSub: "100 % lokale Browser-Verarbeitung",
    guarantee: "7-Tage-Garantie",
    guaranteeSub: "100 % Geld-zurück-Schutz",
    oneTime: "Einmalig ab $19",
    oneTimeSub: "Ohne Abo · Dauerhaft gültig",
    demoPill: "Live-Produktdemo (Ohne Anmeldung)",
    draftUnlock: "Gratis Entwurf → $19 Vollversion",
    tryAbove: "Workbench oben gratis testen oder dauerhafte Credits sichern:",
    seePacks: "Einmal-Pakete ab $19 ansehen",
    whySwitch: "Warum Teams auf Einmalzahlung umsteigen",
    compareTitle: "DocCraftly Einmalzahlung vs. Monatliche E-Rechnungs-Abos",
    feedbackLead: "Verifiziertes Nutzer-Feedback",
    feedbackSub: "Bewerten Sie Ihren Export nach dem Test (keine erfundenen Bewertungen).",
  },
  fr: {
    zeroUpload: "0 octet envoyé",
    zeroSub: "Traitement 100 % local navigateur",
    guarantee: "Garantie 7 jours",
    guaranteeSub: "Satisfait ou remboursé à 100 %",
    oneTime: "Achat unique dès 19 $",
    oneTimeSub: "Sans abonnement · Crédits à vie",
    demoPill: "Démo produit en direct (Sans compte)",
    draftUnlock: "Brouillon gratuit → 19 $ sans filigrane",
    tryAbove: "Testez l'outil ci-dessus gratuitement ou prenez des crédits permanents :",
    seePacks: "Voir les packs dès 19 $",
    whySwitch: "Pourquoi les équipes choisissent l'achat unique",
    compareTitle: "DocCraftly Achat Unique vs Suites Mensuelles",
    feedbackLead: "Avis vérifiés transparents",
    feedbackSub: "Évaluez votre export après essai (zéro avis fabriqué).",
  },
  es: {
    zeroUpload: "0 bytes subidos",
    zeroSub: "Motor 100 % local en navegador",
    guarantee: "Garantía 7 días",
    guaranteeSub: "Devolución 100 % garantizada",
    oneTime: "Pago único desde $19",
    oneTimeSub: "Sin suscripciones",
    demoPill: "Demo en vivo (Sin registro)",
    draftUnlock: "Borrador gratis → $19 limpio",
    tryAbove: "Prueba la herramienta gratis arriba o compra créditos permanentes:",
    seePacks: "Ver paquetes desde $19",
    whySwitch: "Por qué los equipos eligen pago único",
    compareTitle: "DocCraftly Pago Único vs Software Mensual",
    feedbackLead: "Opiniones verificadas transparentes",
    feedbackSub: "Valora tu exportación tras probar la herramienta (cero reseñas falsas).",
  },
  it: {
    zeroUpload: "0 byte caricati",
    zeroSub: "Elaborazione 100 % locale nel browser",
    guarantee: "Garanzia 7 giorni",
    guaranteeSub: "Rimborso 100 % garantito",
    oneTime: "Una tantum da $19",
    oneTimeSub: "Zero abbonamenti per sempre",
    demoPill: "Demo dal vivo (Senza registrazione)",
    draftUnlock: "Bozza gratis → $19 pulito",
    tryAbove: "Prova lo strumento qui sopra gratis oppure acquista crediti permanenti:",
    seePacks: "Vedi pacchetti da $19",
    whySwitch: "Perché i team scelgono l'acquisto una tantum",
    compareTitle: "DocCraftly Una Tantum vs Suite Mensili",
    feedbackLead: "Feedback verificato trasparente",
    feedbackSub: "Valuta il tuo export dopo la prova (zero recensioni finte).",
  },
  pl: {
    zeroUpload: "0 bajtów wysyłki",
    zeroSub: "100 % lokalnie w przeglądarce",
    guarantee: "Gwarancja 7 dni",
    guaranteeSub: "100 % zwrotu środków",
    oneTime: "Jednorazowo od $19",
    oneTimeSub: "Bez abonamentu na zawsze",
    demoPill: "Demo na żywo (Bez rejestracji)",
    draftUnlock: "Darmowy szkic → $19 bez znaku wodnego",
    tryAbove: "Przetestuj narzędzie powyżej za darmo lub kup stałe kredyty:",
    seePacks: "Zobacz pakiety od $19",
    whySwitch: "Dlaczego zespoły wybierają płatność jednorazową",
    compareTitle: "DocCraftly Płatność Jednorazowa vs Abonament",
    feedbackLead: "Zweryfikowane opinie użytkowników",
    feedbackSub: "Oceń dokładność eksportu po teście (zero fałszywych opinii).",
  },
  el: {
    zeroUpload: "0 bytes αποστολή",
    zeroSub: "100 % τοπική επεξεργασία στον browser",
    guarantee: "Εγγύηση 7 ημερών",
    guaranteeSub: "100 % επιστροφή χρημάτων",
    oneTime: "Εφάπαξ από $19",
    oneTimeSub: "Χωρίς συνδρομή · Μόνιμες μονάδες",
    demoPill: "Ζωντανή επίδειξη (Χωρίς εγγραφή)",
    draftUnlock: "Δωρεάν προσχέδιο → $19 καθαρό PDF",
    tryAbove: "Δοκιμάστε το εργαλείο παραπάνω δωρεάν ή αποκτήστε εφάπαξ πακέτο:",
    seePacks: "Δείτε πακέτα από $19",
    whySwitch: "Γιατί οι ομάδες επιλέγουν εφάπαξ αγορά",
    compareTitle: "DocCraftly Εφάπαξ vs Μηνιαίες Συνδρομές",
    feedbackLead: "Διαφανείς επαληθευμένες αξιολογήσεις",
    feedbackSub: "Αξιολογήστε την εξαγωγή σας μετά τη δοκιμή (μηδέν ψεύτικες κριτικές).",
  },
  sk: {
    zeroUpload: "0 bajtov odoslaných",
    zeroSub: "100 % lokálne v prehliadači",
    guarantee: "Záruka 7 dní",
    guaranteeSub: "100 % vrátenie peňazí",
    oneTime: "Jednorazovo od $19",
    oneTimeSub: "Bez predplatného · Trvalé kredity",
    demoPill: "Živá ukážka (Bez registrácie)",
    draftUnlock: "Náhľad zadarmo → $19 čisté PDF",
    tryAbove: "Vyskúšajte nástroj vyššie zadarmo alebo si kúpte trvalé kredity:",
    seePacks: "Zobraziť balíky od $19",
    whySwitch: "Prečo tímy prechádzajú na jednorazovú platbu",
    compareTitle: "DocCraftly Jednorazovo vs Mesačné predplatné",
    feedbackLead: "Transparentné overené hodnotenia",
    feedbackSub: "Ohodnoťte presnosť exportu po vyskúšaní (nula falošných recenzií).",
  },
  nl: {
    zeroUpload: "0 bytes geüpload",
    zeroSub: "100 % lokale browser-engine",
    guarantee: "7 dagen garantie",
    guaranteeSub: "100 % geld-terug-bescherming",
    oneTime: "Eenmalig vanaf $19",
    oneTimeSub: "Geen abonnement · Blijvende credits",
    demoPill: "Live productdemo (Geen account)",
    draftUnlock: "Gratis proef → $19 zonder watermerk",
    tryAbove: "Test de tool hierboven gratis of koop eenmalige credits:",
    seePacks: "Bekijk pakketten vanaf $19",
    whySwitch: "Waarom teams kiezen voor eenmalig",
    compareTitle: "DocCraftly Eenmalig vs. Maandelijkse E-Facturatie SaaS",
    feedbackLead: "Eerlijke geverifieerde feedback",
    feedbackSub: "Beoordeel uw export na het testen (geen verzonnen reviews).",
  },
  sv: {
    zeroUpload: "0 byte uppladdade",
    zeroSub: "100 % lokal webbläsarmotor",
    guarantee: "7 dagars garanti",
    guaranteeSub: "100 % pengarna-tillbaka-skydd",
    oneTime: "Engångsköp från $19",
    oneTimeSub: "Inget abonnemang · Permanenta krediter",
    demoPill: "Live-demo (Ingen registrering)",
    draftUnlock: "Gratis utkast → $19 ren PDF/XML",
    tryAbove: "Testa verktyget gratis ovan eller köp permanenta engångskrediter:",
    seePacks: "Se engångspaket från $19",
    whySwitch: "Därför väljer team engångsbetalning",
    compareTitle: "DocCraftly Engångsköp vs. Månadsprenumeration",
    feedbackLead: "Verifierad användarfeedback",
    feedbackSub: "Betygsätt din export efter test (inga påhittade omdömen).",
  },
  nb: {
    zeroUpload: "0 byte lastet opp",
    zeroSub: "100 % lokal nettlesermotor",
    guarantee: "7 dagers garanti",
    guaranteeSub: "100 % pengene-tilbake-garanti",
    oneTime: "Engangskjøp fra $19",
    oneTimeSub: "Ingen abonnement · Varige kreditter",
    demoPill: "Live produktdemo (Uten innlogging)",
    draftUnlock: "Gratis utkast → $19 ren PDF/XML",
    tryAbove: "Prøv verktøyet gratis over eller kjøp varige engangskreditter:",
    seePacks: "Se engangspakker fra $19",
    whySwitch: "Hvorfor team velger engangskjøp",
    compareTitle: "DocCraftly Engangskjøp vs. Månedlige EHF-abonnement",
    feedbackLead: "Verifisert tilbakemelding",
    feedbackSub: "Vurder eksporten etter testing (ingen oppdiktede anmeldelser).",
  },
  da: {
    zeroUpload: "0 bytes uploadet",
    zeroSub: "100 % lokal browsermotor",
    guarantee: "7 dages garanti",
    guaranteeSub: "100 % tilfredshedsgaranti",
    oneTime: "Engangskøb fra $19",
    oneTimeSub: "Intet abonnement · Varige kreditter",
    demoPill: "Live demo (Ingen oprettelse)",
    draftUnlock: "Gratis udkast → $19 ren PDF/XML",
    tryAbove: "Prøv værktøjet gratis ovenfor eller køb varige engangskreditter:",
    seePacks: "Se pakker fra $19",
    whySwitch: "Derfor vælger teams engangskøb",
    compareTitle: "DocCraftly Engangskøb vs. Månedlige E-Faktura-abonnementer",
    feedbackLead: "Gennemsigtig verificeret feedback",
    feedbackSub: "Bedøm din eksport efter test (nul falske anmeldelser).",
  },
  fi: {
    zeroUpload: "0 tavua ladattu",
    zeroSub: "100 % paikallinen selainmoottori",
    guarantee: "7 päivän takuu",
    guaranteeSub: "100 % rahat takaisin -takuu",
    oneTime: "Kertamaksu alk. $19",
    oneTimeSub: "Ei kuukausitilausta · Pysyvät krediitit",
    demoPill: "Live-demo (Ei rekisteröitymistä)",
    draftUnlock: "Ilmainen vedos → $19 puhdas PDF/XML",
    tryAbove: "Testaa työkalua ilmaiseksi yllä tai hanki pysyvät krediitit:",
    seePacks: "Katso paketit alk. $19",
    whySwitch: "Miksi tiimit valitsevat kertamaksun",
    compareTitle: "DocCraftly Kertamaksu vs. Kuukausimaksulliset Verkkolaskut",
    feedbackLead: "Läpinäkyvä varmennettu palaute",
    feedbackSub: "Arvioi viennin tarkkuus testin jälkeen (ei keksittyjä arvioita).",
  },
  ro: {
    zeroUpload: "0 octeți încărcați",
    zeroSub: "Procesare 100 % locală în browser",
    guarantee: "Garanție 7 zile",
    guaranteeSub: "Rambursare 100 % garantată",
    oneTime: "Plată unică de la $19",
    oneTimeSub: "Fără abonament · Credite permanente",
    demoPill: "Demo live (Fără cont)",
    draftUnlock: "Ciornă gratuită → $19 PDF/Excel curat",
    tryAbove: "Testați instrumentul gratuit mai sus sau alegeți un pachet unic:",
    seePacks: "Vezi pachetele de la $19",
    whySwitch: "De ce echipele aleg plata unică",
    compareTitle: "DocCraftly Plată Unică vs. Abonamente Lunare e-Factura",
    feedbackLead: "Feedback transparent verificat",
    feedbackSub: "Evaluați acuratețea exportului după testare (zero recenzii fabricate).",
  },
  hr: {
    zeroUpload: "0 bajtova poslano",
    zeroSub: "100 % lokalna obrada u pregledniku",
    guarantee: "Jamstvo 7 dana",
    guaranteeSub: "100 % povrat novca",
    oneTime: "Jednokratno od $19",
    oneTimeSub: "Bez pretplate · Trajni krediti",
    demoPill: "Uživo demo (Bez prijave)",
    draftUnlock: "Besplatan nacrt → $19 čisti PDF/Excel",
    tryAbove: "Isprobajte alat besplatno iznad ili kupite trajne kredite:",
    seePacks: "Pogledaj pakete od $19",
    whySwitch: "Zašto timovi biraju jednokratno plaćanje",
    compareTitle: "DocCraftly Jednokratno vs. Mjesečne e-Račun pretplate",
    feedbackLead: "Transparentne provjerene recenzije",
    feedbackSub: "Ocijenite točnost izvoza nakon isprobavanja (nula lažnih recenzija).",
  },
  ja: {
    zeroUpload: "サーバー送信 0 バイト",
    zeroSub: "100% ブラウザ内ローカル処理",
    guarantee: "7日間返金保証",
    guaranteeSub: "100% 返金対応",
    oneTime: "買い切り $19〜",
    oneTimeSub: "月額課金なし・無期限クレジット",
    demoPill: "ライブデモ（登録不要）",
    draftUnlock: "無料下書き → $19 透かしなし出力",
    tryAbove: "上のワークベンチで無料確認、または無期限クレジットパックを購入：",
    seePacks: "$19 買い切りパックを見る",
    whySwitch: "月額SaaSから買い切りへ乗り換える理由",
    compareTitle: "DocCraftly 買い切りパック vs 月額請求書クラウド",
    feedbackLead: "透明な実ユーザー評価",
    feedbackSub: "出力精度を試した後に評価できます（架空の口コミは一切掲載しません）。",
  },
  pt: {
    zeroUpload: "0 bytes enviados",
    zeroSub: "Processamento 100 % local no navegador",
    guarantee: "Garantia de 7 dias",
    guaranteeSub: "Reembolso 100 % garantido",
    oneTime: "Pagamento único desde $19",
    oneTimeSub: "Sem assinatura · Créditos vitalícios",
    demoPill: "Demo ao vivo (Sem cadastro)",
    draftUnlock: "Rascunho grátis → $19 PDF/XML limpo",
    tryAbove: "Teste a ferramenta grátis acima ou adquira créditos permanentes:",
    seePacks: "Ver pacotes desde $19",
    whySwitch: "Por que equipes escolhem pagamento único",
    compareTitle: "DocCraftly Pagamento Único vs. Softwares Mensais",
    feedbackLead: "Avaliações transparentes verificadas",
    feedbackSub: "Avalie a precisão da exportação após o teste (zero avaliações falsas).",
  },
};

export function SaasConversionShowcase({
  locale = "en",
  standardBadge,
}: {
  locale?: string;
  standardBadge?: string;
} = {}) {
  const t = DC_CRO_LOCALE[locale];
  const [ratingStats, setRatingStats] = useState<{ count: number; average: number; showBadge: boolean } | null>(null);
  const [selectedStar, setSelectedStar] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    void fetch("/api/feedback", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count?: number; average?: number; showBadge?: boolean } | null) => {
        if (d && typeof d.count === "number") {
          setRatingStats({ count: d.count, average: Number(d.average || 0), showBadge: Boolean(d.showBadge) });
        }
      })
      .catch(() => undefined);
  }, []);

  const submitRating = async () => {
    if (selectedStar < 1) return;
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: selectedStar, comment, pagePath: window.location.pathname }),
      });
      if (res.ok) {
        setSubmitted(true);
      }
    } catch {
      // Ignore network hiccup
    }
  };

  return (
    <section className="dc-cro-band" aria-label="Live product walkthrough and value comparison">
      <div className="dc-trust-strip">
        <div className="dc-trust-item">
          <ShieldCheck size={15} color="#1d4ed8" aria-hidden="true" />
          <span><strong>{t?.zeroUpload || "0 Bytes Uploaded"}</strong> — {t?.zeroSub || "100% Local Browser Engine"}</span>
        </div>
        <div className="dc-trust-item">
          <ShieldCheck size={15} color="#1d4ed8" aria-hidden="true" />
          <span><strong>{t?.guarantee || "7-Day Guarantee"}</strong> — {t?.guaranteeSub || "100% Money-Back Protection"}</span>
        </div>
        <div className="dc-trust-item">
          <ShieldCheck size={15} color="#1d4ed8" aria-hidden="true" />
          <span><strong>{standardBadge || "EN 16931 · ISO 20022"}</strong> — Spec-Verified PDF &amp; XML</span>
        </div>
        <div className="dc-trust-item">
          <ShieldCheck size={15} color="#1d4ed8" aria-hidden="true" />
          <span><strong>{t?.oneTime || "One-Time From $19"}</strong> — {t?.oneTimeSub || "Zero Subscriptions Forever"}</span>
        </div>
      </div>

      <div className="dc-cro-grid">
        {/* Left: Real Recorded Looping Product Walkthrough */}
        <div className="dc-demo-card">
          <div className="dc-demo-head">
            <span className="beh-live-pill"><Play size={11} aria-hidden="true" /> {t?.demoPill || "Live Product Demo (No Signup Needed)"}</span>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{t?.draftUnlock || "Free Draft → $19 Clean Unlock"}</span>
          </div>
          <figure className="beh-demo-video-frame" style={{ margin: "10px 0 12px" }}>
            <img
              src="/demo/walkthrough.webp"
              alt="Live 3-Step Walkthrough · Fill or Drop XML → Auto-Validate → Clean PDF/A-3"
              width={880}
              height={564}
              loading="lazy"
            />
            <figcaption className="beh-demo-caption">Live 3-Step Walkthrough · Fill or Drop XML → Auto-Validate → Clean PDF/A-3</figcaption>
          </figure>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12.5, color: "#475569", fontWeight: 600 }}>
              {t?.tryAbove || "Try the live workbench above free, or grab permanent one-time credits:"}
            </span>
            <Link href="/pricing" className="beh-inline-cta">
              <span>{t?.seePacks || "See $19 One-Time Packs"}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Right: One-Time Buyout vs. Monthly Competitor Comparison */}
        <div className="dc-compare-card">
          <div className="dc-demo-head">
            <span className="beh-save-pill">{t?.whySwitch || "Why Teams Switch to One-Time"}</span>
            <span style={{ fontSize: 12, color: "#047857", fontWeight: 800 }}>Save $240–$550/year</span>
          </div>
          <h3 style={{ margin: "8px 0 12px", fontSize: "1.12rem", fontWeight: 800 }}>
            {t?.compareTitle || "DocCraftly One-Time Buyout vs. Monthly E-Invoice SaaS"}
          </h3>
          <div className="dc-compare-table">
            <div className="dc-compare-row dc-compare-header">
              <span>Feature</span>
              <span>DocCraftly ($19 Once)</span>
              <span>Monthly Suites (€19–€49/mo)</span>
            </div>
            <div className="dc-compare-row">
              <span>Billing Model</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> One-time from $19, never expires</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Recurring monthly subscription</span>
            </div>
            <div className="dc-compare-row">
              <span>Document Privacy</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> 0 bytes uploaded (browser-local)</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Stored on third-party clouds</span>
            </div>
            <div className="dc-compare-row">
              <span>Time to First Export</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> Under 60s, zero ERP setup</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Multi-day onboarding & KYC</span>
            </div>
            <div className="dc-compare-row">
              <span>Global Mandates</span>
              <span className="dc-ok"><Check size={14} aria-hidden="true" /> EU, CH, US, UAE, SG & Japan</span>
              <span className="dc-no"><X size={14} aria-hidden="true" /> Single-country lock-in</span>
            </div>
          </div>
        </div>
      </div>

      {/* Honest Verified Exporter Feedback Strip (Zero Fake Stars — Only Displays Score After Real Ratings) */}
      <div className="beh-rating-bar">
        <div className="beh-rating-info">
          <ShieldCheck size={16} color="#047857" aria-hidden="true" />
          {ratingStats?.showBadge ? (
            <span>
              <strong>{ratingStats.average} / 5.0</strong> from <strong>{ratingStats.count}</strong> verified user ratings · 7-Day 100% Refund Guarantee
            </span>
          ) : (
            <span>
              <strong>{t?.feedbackLead || "Transparent Verified Feedback"}</strong> — {t?.feedbackSub || "Rate your export accuracy after trying the studio (zero fabricated reviews)."}
            </span>
          )}
        </div>
        {submitted ? (
          <span className="beh-rating-thanks">✓ Thank you! Your verified rating has been recorded.</span>
        ) : (
          <div className="beh-rating-controls">
            <div className="beh-stars" role="radiogroup" aria-label="Rate your experience from 1 to 5 stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} out of 5`}
                  className={`beh-star-btn ${selectedStar >= star ? "beh-star-on" : ""}`}
                  onClick={() => setSelectedStar(star)}
                >
                  <Star size={15} fill={selectedStar >= star ? "#f59e0b" : "none"} color={selectedStar >= star ? "#f59e0b" : "#94a3b8"} />
                </button>
              ))}
            </div>
            {selectedStar > 0 && (
              <>
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional 1-line note..."
                  className="beh-rating-input"
                  maxLength={180}
                />
                <button type="button" className="beh-rating-submit" onClick={() => void submitRating()}>
                  Submit
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
