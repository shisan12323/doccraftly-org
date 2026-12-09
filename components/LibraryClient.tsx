"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, FileCode2, LogOut, Coins, FileText } from "lucide-react";

interface SavedDoc {
  id: string;
  doc_mode: string;
  template_slug: string | null;
  title: string;
  doc_number: string;
  currency: string;
  total_amount: number;
  pdf_r2_key: string | null;
  xml_r2_key: string | null;
  created_at: string;
}

interface UserInfo {
  id: string;
  email: string;
  displayName: string;
  credits: number;
  isGuest: boolean;
}

export function LibraryClient() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [docs, setDocs] = useState<SavedDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const meRes = await fetch("/api/auth/me", { credentials: "same-origin" });
        const meJson = (await meRes.json()) as { user: UserInfo | null };
        if (!active) return;
        setUser(meJson.user);
        if (meJson.user) {
          const docRes = await fetch("/api/documents", { credentials: "same-origin" });
          const docJson = (await docRes.json()) as { documents?: SavedDoc[] };
          if (active) setDocs(docJson.documents || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    window.dispatchEvent(new CustomEvent("dc-auth-updated", { detail: { user: null } }));
    setUser(null);
    setDocs([]);
    router.refresh();
  };

  if (loading) {
    return <p style={{ color: "var(--dc-ink-muted)" }}>Loading your compliance library...</p>;
  }

  if (!user) {
    return (
      <div className="dc-card" style={{ maxWidth: 560, padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Sign In to Access Your Cloud Archive</h2>
        <p style={{ color: "var(--dc-ink-muted)" }}>
          Archive PDF/A-3 invoices, embedded EN 16931 XML files, and export documents in private Cloudflare R2 storage.
          New accounts and instant guest sessions include 10 free welcome credits.
        </p>
        <div className="dc-action-bar">
          <Link href="/auth" className="dc-btn dc-btn-primary">Sign In / Instant Guest</Link>
          <Link href="/" className="dc-btn dc-btn-outline">Open Workbench</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="dc-card" style={{ marginBottom: 20, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <strong style={{ fontSize: "1.05rem" }}>{user.displayName}</strong>
          <div style={{ fontSize: "0.86rem", color: "var(--dc-ink-muted)" }}>
            {user.email} {user.isGuest ? "· Guest Account" : ""}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className="dc-badge dc-badge-cobalt" style={{ padding: "7px 12px", fontSize: "0.88rem" }}>
            <Coins size={15} style={{ marginRight: 6 }} />
            {user.credits} Credits Available
          </span>
          <Link href="/pricing" className="dc-btn dc-btn-primary dc-btn-sm">Add Credits</Link>
          <button type="button" className="dc-btn dc-btn-outline dc-btn-sm" onClick={handleLogout}>
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {docs.length === 0 ? (
        <div className="dc-card" style={{ padding: 24 }}>
          <h3 style={{ marginTop: 0 }}>No Archived Documents Yet</h3>
          <p style={{ color: "var(--dc-ink-muted)" }}>
            Create an invoice, packing list, or payslip in the workbench and click <strong>Save to R2 Library</strong>{" "}
            to store PDF and XML copies here.
          </p>
          <div>
            <Link href="/" className="dc-btn dc-btn-primary">Open Compliance Workbench</Link>
          </div>
        </div>
      ) : (
        <div className="dc-card-grid dc-card-grid-2">
          {docs.map((d) => (
            <article key={d.id} className="dc-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="dc-badge dc-badge-cobalt">{d.doc_mode}</span>
                <span style={{ fontSize: "0.8rem", color: "var(--dc-ink-subtle)" }}>
                  {d.created_at.slice(0, 10)}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileText size={18} color="#1d4ed8" />
                <strong>{d.title} · {d.doc_number}</strong>
              </div>
              <div style={{ fontSize: "0.92rem", color: "var(--dc-ink-muted)" }}>
                Total: <strong>{d.currency} {Number(d.total_amount).toFixed(2)}</strong>
              </div>
              <div className="dc-action-bar" style={{ marginTop: 6 }}>
                {d.pdf_r2_key && (
                  <a href={`/api/storage/${d.pdf_r2_key}`} className="dc-btn dc-btn-outline dc-btn-sm">
                    <Download size={15} />
                    <span>PDF</span>
                  </a>
                )}
                {d.xml_r2_key && (
                  <a href={`/api/storage/${d.xml_r2_key}`} className="dc-btn dc-btn-outline dc-btn-sm">
                    <FileCode2 size={15} />
                    <span>XML</span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
