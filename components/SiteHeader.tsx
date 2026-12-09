"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Coins, User } from "lucide-react";
import { LOCALE_MAP, SUPPORTED_LOCALES, type LocaleCode } from "@/lib/i18n";

interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  credits: number;
  isGuest: boolean;
}

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);

  const currentLocale: LocaleCode =
    SUPPORTED_LOCALES.find((loc) => loc !== "en" && (pathname === `/${loc}` || pathname.startsWith(`/${loc}/`))) ||
    "en";
  const t = LOCALE_MAP[currentLocale];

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
          <img src="/icon.svg" alt="DocCraftly" width={32} height={32} className="dc-brand-mark" />
          <span>DocCraftly</span>
        </Link>

        <nav className="dc-nav" aria-label="Main Navigation">
          <Link href="/" className="dc-nav-link">
            <span>{t.navWorkbench}</span>
          </Link>
          <details style={{ position: "relative" }}>
            <summary
              className="dc-nav-link"
              style={{ listStyle: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
            >
              <span>E-Invoice &amp; Docs ▾</span>
            </summary>
            <div
              style={{
                position: "absolute",
                top: "100%",
                left: 0,
                marginTop: 8,
                minWidth: 280,
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 12,
                padding: 8,
                boxShadow: "0 14px 36px rgba(15,23,42,0.14)",
                zIndex: 60,
                display: "grid",
                gap: 2,
              }}
            >
              {[
                ["/templates/zugferd-invoice-generator", "ZUGFeRD 2.3 PDF/A-3 Generator"],
                ["/templates/xrechnung-xml-generator", "XRechnung 3.0 XML Generator"],
                ["/templates/factur-x-invoice-maker", "Factur-X EN 16931 Maker"],
                ["/templates/en-16931-einvoice-validator", "Free E-Invoice XML / PDF Validator"],
                ["/templates/girocode-sepa-qr-invoice", "GiroCode SEPA QR Invoice"],
                ["/templates/japan-qualified-invoice-maker", "Japan Qualified Invoice (適格請求書)"],
                ["/templates/commercial-invoice-export-pdf", "Export Commercial Invoice PDF"],
                ["/templates/kleinunternehmer-rechnung-19-ustg", "Kleinunternehmer §19 UStG Invoice"],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  style={{
                    display: "block",
                    padding: "9px 10px",
                    borderRadius: 8,
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: "#0f172a",
                    textDecoration: "none",
                  }}
                >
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
            className="dc-lang-select"
            value={currentLocale}
            onChange={(e) => {
              const target = LOCALE_MAP[e.target.value as LocaleCode];
              if (target) router.push(target.href);
            }}
          >
            {SUPPORTED_LOCALES.map((loc) => (
              <option key={loc} value={loc}>
                {LOCALE_MAP[loc].label} · {LOCALE_MAP[loc].nativeName}
              </option>
            ))}
          </select>

          {user ? (
            <Link href="/library" className="dc-btn dc-btn-outline dc-btn-sm">
              <Coins size={16} />
              <span>{user.credits} credits</span>
            </Link>
          ) : (
            <Link href="/auth" className="dc-btn dc-btn-primary dc-btn-sm">
              <User size={16} />
              <span>{t.navSignIn}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
