import type { Metadata } from "next";
import { AuthClient } from "@/components/AuthClient";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Sign In or Claim 10 Free Credits | ${SITE_NAME}`,
  description: "Sign in, create a DocCraftly account, or start an instant guest session with 10 free welcome credits.",
  robots: { index: false, follow: false },
};

export default function AuthPage() {
  return (
    <div className="dc-container">
      <section className="dc-hero" style={{ textAlign: "center" }}>
        <div className="dc-hero-badge">10 Free Welcome Credits Included</div>
        <h1 className="dc-hero-title">Access Your DocCraftly Account</h1>
        <p className="dc-hero-lead" style={{ margin: "0 auto" }}>
          Sign in with email and password or start an instant guest account to export clean PDF/A-3 + XML documents and
          archive files in Cloudflare R2.
        </p>
      </section>

      <AuthClient />
    </div>
  );
}
