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
            {t.navWorkbench}
          </Link>
          <Link href="/#templates" className="dc-nav-link">
            {t.navTemplates}
          </Link>
          <Link href="/templates/en-16931-einvoice-validator" className="dc-nav-link">
            {t.navValidator}
          </Link>
          <Link href="/pricing" className="dc-nav-link">
            {t.navPricing}
          </Link>
          <Link href="/library" className="dc-nav-link">
            {t.navLibrary}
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
