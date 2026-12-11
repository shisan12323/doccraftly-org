import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const memLeads: Array<Record<string, string>> = [];

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      packId?: string;
      returnTo?: string;
      deliverable?: string;
      source?: string;
      attribution?: Record<string, string>;
    };

    const email = (body.email || "").trim().toLowerCase().slice(0, 160);
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
    }

    const id = `lead_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const packId = (body.packId || "").slice(0, 48);
    const returnTo = (body.returnTo || "/").slice(0, 180);
    const deliverable = (body.deliverable || "").slice(0, 180);
    const source = (body.source || "paywall_modal").slice(0, 48);
    const attrJson = JSON.stringify(body.attribution || {}).slice(0, 600);
    const now = new Date().toISOString();

    const db = await getD1();
    if (db) {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS checkout_leads (id TEXT PRIMARY KEY, email TEXT NOT NULL, pack_id TEXT, return_to TEXT, deliverable TEXT, source TEXT, attribution_json TEXT, created_at TEXT NOT NULL)"
        )
        .run();
      await db
        .prepare(
          "INSERT INTO checkout_leads (id, email, pack_id, return_to, deliverable, source, attribution_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(id, email, packId, returnTo, deliverable, source, attrJson, now)
        .run();
    } else {
      memLeads.unshift({ id, email, packId, returnTo, deliverable, source, createdAt: now });
      if (memLeads.length > 200) memLeads.pop();
    }

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to save email right now." }, { status: 500 });
  }
}
