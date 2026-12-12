"use client";

import { useState } from "react";
import { DocumentWorkbench } from "@/components/DocumentWorkbench";
import { EuInvoiceViewerWorkbench } from "@/components/EuInvoiceViewerWorkbench";
import type { DocumentPayload } from "@/lib/einvoice-xml";
import type { EuViewerPageSpec } from "@/lib/eu-viewer-pages";

interface Props {
  initialPayload: DocumentPayload;
  page: EuViewerPageSpec;
}

export function SwissDeSingleWorkbench({ initialPayload, page }: Props) {
  const [activeTool, setActiveTool] = useState<"create" | "view">("create");

  return (
    <div>
      <div
        role="tablist"
        aria-label="Schweizer QR-Rechnung Modus"
        style={{
          display: "inline-flex",
          gap: 6,
          padding: 5,
          borderRadius: 12,
          background: "#f1f5f9",
          border: "1px solid #e2e8f0",
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTool === "create"}
          onClick={() => setActiveTool("create")}
          style={{
            minHeight: 38,
            padding: "0 16px",
            borderRadius: 9,
            border: "none",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13.5,
            background: activeTool === "create" ? "#0f172a" : "transparent",
            color: activeTool === "create" ? "#ffffff" : "#475569",
          }}
        >
          1. Neue QR-Rechnung erstellen
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTool === "view"}
          onClick={() => setActiveTool("view")}
          style={{
            minHeight: 38,
            padding: "0 16px",
            borderRadius: 9,
            border: "none",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: 13.5,
            background: activeTool === "view" ? "#0f172a" : "transparent",
            color: activeTool === "view" ? "#ffffff" : "#475569",
          }}
        >
          2. Bestehende XML / PDF prüfen
        </button>
      </div>

      {activeTool === "create" ? (
        <DocumentWorkbench initialPayload={initialPayload} templateSlug="swiss-qr-bill-rechnung-iso-20022" locale="de" />
      ) : (
        <EuInvoiceViewerWorkbench
          locale={page.locale}
          defaultFormat={page.defaultFormat}
          defaultTab={page.defaultTab}
          pageSlug={page.id}
          labels={page.uiLabels}
        />
      )}
    </div>
  );
}
