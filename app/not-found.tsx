import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="dc-container" style={{ padding: "56px 16px" }}>
      <div className="dc-card" style={{ maxWidth: 540, margin: "0 auto", padding: 28 }}>
        <span className="dc-badge dc-badge-cobalt" style={{ alignSelf: "flex-start" }}>404</span>
        <h1 style={{ margin: "6px 0" }}>Page Not Found</h1>
        <p style={{ color: "var(--dc-ink-muted)", marginTop: 0 }}>
          The compliance template or page you requested does not exist on DocCraftly.
        </p>
        <div className="dc-action-bar">
          <Link href="/" className="dc-btn dc-btn-primary">Return to Workbench</Link>
          <Link href="/#templates" className="dc-btn dc-btn-outline">Browse 28 Templates</Link>
        </div>
      </div>
    </div>
  );
}
