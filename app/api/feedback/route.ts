import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";

const memRatings: Array<{ id: string; rating: number; comment: string; pagePath: string; createdAt: string }> = [];

export async function GET() {
  try {
    const db = await getD1();
    if (db) {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS user_feedback (id TEXT PRIMARY KEY, rating INTEGER NOT NULL, comment TEXT, page_path TEXT, created_at TEXT NOT NULL)"
        )
        .run();
      const row = await db
        .prepare("SELECT COUNT(*) as cnt, AVG(rating) as avg_rating FROM user_feedback WHERE rating BETWEEN 1 AND 5")
        .first<{ cnt: number; avg_rating: number | null }>();
      const count = Number(row?.cnt || 0);
      const average = row?.avg_rating ? Number(Number(row.avg_rating).toFixed(2)) : 0;
      return NextResponse.json({ ok: true, count, average, showBadge: count >= 5 });
    }
    const count = memRatings.length;
    const average = count ? Number((memRatings.reduce((s, r) => s + r.rating, 0) / count).toFixed(2)) : 0;
    return NextResponse.json({ ok: true, count, average, showBadge: count >= 5 });
  } catch {
    return NextResponse.json({ ok: true, count: 0, average: 0, showBadge: false });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      rating?: number;
      comment?: string;
      pagePath?: string;
    };
    const rating = Math.round(Number(body.rating || 0));
    if (rating < 1 || rating > 5) {
      return NextResponse.json({ ok: false, error: "Rating must be between 1 and 5." }, { status: 400 });
    }
    const id = `fb_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    const comment = (body.comment || "").trim().slice(0, 280);
    const pagePath = (body.pagePath || "/").trim().slice(0, 160);
    const now = new Date().toISOString();

    const db = await getD1();
    if (db) {
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS user_feedback (id TEXT PRIMARY KEY, rating INTEGER NOT NULL, comment TEXT, page_path TEXT, created_at TEXT NOT NULL)"
        )
        .run();
      await db
        .prepare("INSERT INTO user_feedback (id, rating, comment, page_path, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, rating, comment, pagePath, now)
        .run();
    } else {
      memRatings.unshift({ id, rating, comment, pagePath, createdAt: now });
      if (memRatings.length > 200) memRatings.pop();
    }
    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json({ ok: false, error: "Unable to record feedback." }, { status: 500 });
  }
}
