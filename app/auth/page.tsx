import type { Metadata } from "next";
import { AuthClient } from "@/components/AuthClient";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Sign In or Save Your Credit Balance | ${SITE_NAME}`,
  description: "Sign in, create a DocCraftly account, or start an instant guest session to save permanent one-time export credits and archived documents.",
  robots: { index: false, follow: false },
};

export default function AuthPage() {
  return (
    <div className="dc-container">
      <section className="dc-hero" style={{ textAlign: "center" }}>
        <div className="dc-hero-badge">Free Watermarked Previews · Permanent Packs From $19</div>
        <h1 className="dc-hero-title">Access Your DocCraftly Account</h1>
        <p className="dc-hero-lead" style={{ margin: "0 auto" }}>
          Sign in with email and password or start an instant guest account to store permanent export credits and
          archive compliance documents in your private vault.
        </p>
      </section>

      <AuthClient />
    </div>
  );
}
