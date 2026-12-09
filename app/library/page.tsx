import type { Metadata } from "next";
import { LibraryClient } from "@/components/LibraryClient";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Cloud Document Library & Credits | ${SITE_NAME}`,
  description: "Access your archived PDF/A-3 invoices, embedded EN 16931 XML files, and credit balance.",
  robots: { index: false, follow: false },
};

export default function LibraryPage() {
  return (
    <div className="dc-container">
      <section className="dc-hero">
        <div className="dc-hero-badge">Private R2 Cloud Archive</div>
        <h1 className="dc-hero-title">Your Compliance Document Library</h1>
        <p className="dc-hero-lead">
          Re-download archived PDF/A-3 invoices, embedded EN 16931 XML files, and monitor your permanent credit balance.
        </p>
      </section>

      <section className="dc-section" style={{ paddingTop: 10 }}>
        <LibraryClient />
      </section>
    </div>
  );
}
