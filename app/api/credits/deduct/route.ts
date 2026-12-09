import { NextResponse } from "next/server";
import { getCurrentUser, syncFallbackSessionCredits } from "@/lib/auth";
import { deductUserCredits } from "@/lib/credits";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sign in or start a free guest account (10 welcome credits) to export unwatermarked files." },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      amount?: number;
      reason?: string;
      refId?: string;
    };
    const amount = Math.max(1, Math.min(10, Number(body.amount) || 1));
    const reason = (body.reason || "clean_export").slice(0, 64);

    const res = await deductUserCredits({
      userId: user.id,
      amount,
      reason,
      refId: body.refId,
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Insufficient credits. Purchase a one-time credit pack to continue.", balance: res.balance },
        { status: 402 }
      );
    }

    await syncFallbackSessionCredits(user, res.balance);
    return NextResponse.json({ ok: true, balance: res.balance });
  } catch {
    return NextResponse.json({ error: "Credit deduction failed." }, { status: 500 });
  }
}
