import type { Metadata } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { GoogleTranslateDomGuard } from "@/components/GoogleTranslateDomGuard";
import { ConversionAttributionClient } from "@/components/ConversionAttributionClient";
import { LiveSupportWidget } from "@/components/LiveSupportWidget";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE_NAME, SITE_TAGLINE, SITE_URL, absoluteUrl } from "@/lib/site";

const dcDisplay = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-dc-display",
  display: "swap",
});

const dcSans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dc-sans",
  display: "swap",
});

const dcMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-dc-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — EU EN 16931 E-Invoice, ZUGFeRD & XRechnung Workbench`,
    template: `%s`,
  },
  description: SITE_TAGLINE,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: `${SITE_NAME} — Compliance Invoice & EU E-Invoice Workbench`,
    description: SITE_TAGLINE,
    images: [{ url: absoluteUrl("/og/home.png"), width: 1200, height: 630, alt: "DocCraftly Compliance Invoice Workbench" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Compliance Invoice & EU E-Invoice Workbench`,
    description: SITE_TAGLINE,
    images: [absoluteUrl("/og/home.png")],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const lang = h.get("x-site-locale") || "en";
  const rawGaId = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim();
  const rawAdsId = (process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "").trim();
  const gaId = /^(G|AW)-[A-Z0-9]+$/i.test(rawGaId) ? rawGaId : "";
  const adsId = /^AW-[0-9]+$/i.test(rawAdsId) ? rawAdsId : "";
  const primaryTagId = gaId || adsId;

  return (
    <html lang={lang} className={`${dcDisplay.variable} ${dcSans.variable} ${dcMono.variable}`}>
      <body>
        {primaryTagId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${primaryTagId}`} strategy="afterInteractive" />
            <Script id="dc-gtag" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gaId ? `gtag('config','${gaId}');` : ""}${adsId ? `gtag('config','${adsId}');` : ""}`}</Script>
          </>
        ) : null}
        <GoogleTranslateDomGuard />
        <SiteHeader />
        <ConversionAttributionClient />
        <main>{children}</main>
        <SiteFooter />
        <LiveSupportWidget />
      </body>
    </html>
  );
}
