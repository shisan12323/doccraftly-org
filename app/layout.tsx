import type { Metadata } from "next";
import "./globals.css";
import { GoogleTranslateDomGuard } from "@/components/GoogleTranslateDomGuard";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE_NAME, SITE_TAGLINE, SITE_URL, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — EU EN 16931 E-Invoice, ZUGFeRD, XRechnung & Compliance Workbench`,
    template: `%s`,
  },
  description: SITE_TAGLINE,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <GoogleTranslateDomGuard />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
