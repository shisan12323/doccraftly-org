import { NextResponse } from "next/server";
import { getCurrentUser, syncFallbackSessionCredits } from "@/lib/auth";
import { deductUserCredits } from "@/lib/credits";
import { getD1, getFallbackStore } from "@/lib/d1";
import { putArchiveObject } from "@/lib/r2";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const db = await getD1();
    if (db) {
      const { results } = await db
        .prepare(
          "SELECT id, doc_mode, template_slug, title, doc_number, currency, total_amount, pdf_r2_key, xml_r2_key, created_at FROM saved_documents WHERE user_id = ? ORDER BY created_at DESC LIMIT 100"
        )
        .bind(user.id)
        .all();
      return NextResponse.json({ documents: results || [] });
    }

    const store = getFallbackStore();
    const documents = Array.from(store.documents.values())
      .filter((d) => d.user_id === user.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((d) => ({
        id: d.id,
        doc_mode: d.doc_mode,
        template_slug: d.template_slug,
        title: d.title,
        doc_number: d.doc_number,
        currency: d.currency,
        total_amount: d.total_amount,
        pdf_r2_key: d.pdf_r2_key,
        xml_r2_key: d.xml_r2_key,
        created_at: d.created_at,
      }));
    return NextResponse.json({ documents });
  } catch {
    return NextResponse.json({ error: "Failed to list documents." }, { status: 500 });
  }
}

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in or start a guest session to save documents." }, { status: 401 });
    }

    const body = (await request.json()) as {
      docMode?: string;
      templateSlug?: string;
      title?: string;
      docNumber?: string;
      currency?: string;
      totalAmount?: number;
      payload?: unknown;
      pdfBase64?: string;
      xmlContent?: string;
    };

    const docId = `doc_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const docMode = (body.docMode || "eu-einvoice").slice(0, 32);
    const templateSlug = body.templateSlug ? body.templateSlug.slice(0, 80) : null;
    const title = (body.title || "Compliance Document").slice(0, 120);
    const docNumber = (body.docNumber || docId).slice(0, 64);
    const currency = (body.currency || "EUR").toUpperCase().slice(0, 3);
    const totalAmount = Number(body.totalAmount) || 0;
    const payloadJson = JSON.stringify(body.payload ?? {});
    const now = new Date().toISOString();

    const requiresCleanArchiveCredit = Boolean(body.pdfBase64 || body.xmlContent);
    let updatedBalance: number | undefined;
    if (requiresCleanArchiveCredit) {
      const deduct = await deductUserCredits({
        userId: user.id,
        amount: 1,
        reason: "archive_clean_doc",
        refId: docNumber,
      });
      if (!deduct.ok) {
        return NextResponse.json(
          {
            error: "Insufficient credits. Purchase a one-time credit pack (from $19) to archive clean PDF/A-3 + XML to your Cloud Library.",
            balance: deduct.balance,
          },
          { status: 402 }
        );
      }
      updatedBalance = deduct.balance;
      await syncFallbackSessionCredits(user, deduct.balance);
    }

    let pdfR2Key: string | null = null;
    let xmlR2Key: string | null = null;

    if (body.pdfBase64) {
      const pdfBytes = decodeBase64(body.pdfBase64);
      const key = `${user.id}/${docId}/${docNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
      const saved = await putArchiveObject(key, pdfBytes, "application/pdf", `${docNumber}.pdf`);
      pdfR2Key = saved.key;
    }

    if (body.xmlContent) {
      const xmlBytes = new TextEncoder().encode(body.xmlContent);
      const key = `${user.id}/${docId}/${docNumber.replace(/[^a-zA-Z0-9_-]/g, "_")}.xml`;
      const saved = await putArchiveObject(key, xmlBytes, "application/xml", `${docNumber}.xml`);
      xmlR2Key = saved.key;
    }

    const db = await getD1();
    if (db) {
      await db
        .prepare(
          "INSERT INTO saved_documents (id, user_id, doc_mode, template_slug, title, doc_number, currency, total_amount, payload_json, pdf_r2_key, xml_r2_key, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(
          docId,
          user.id,
          docMode,
          templateSlug,
          title,
          docNumber,
          currency,
          totalAmount,
          payloadJson,
          pdfR2Key,
          xmlR2Key,
          now,
          now
        )
        .run();
    } else {
      const store = getFallbackStore();
      store.documents.set(docId, {
        id: docId,
        user_id: user.id,
        doc_mode: docMode,
        template_slug: templateSlug,
        title,
        doc_number: docNumber,
        currency,
        total_amount: totalAmount,
        payload_json: payloadJson,
        pdf_r2_key: pdfR2Key,
        xml_r2_key: xmlR2Key,
        created_at: now,
        updated_at: now,
      });
    }

    return NextResponse.json(
      {
        id: docId,
        pdfR2Key,
        xmlR2Key,
        createdAt: now,
        ...(typeof updatedBalance === "number"
          ? { balance: updatedBalance, user: { ...user, credits: updatedBalance } }
          : {}),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to archive document." }, { status: 500 });
  }
}
