import { NextResponse } from "next/server";
import {
  createSessionToken,
  createUserAccount,
  getCurrentUser,
  setSessionCookie,
  syncFallbackSessionCredits,
} from "@/lib/auth";
import { deductUserCredits } from "@/lib/credits";

export async function POST(request: Request) {
  try {
    let user = await getCurrentUser();
    if (!user) {
      const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
      user = await createUserAccount({
        email: `guest-${slug}@guest.doccraftly.org`,
        password: crypto.randomUUID() + crypto.randomUUID(),
        displayName: `Guest ${slug.slice(0, 5).toUpperCase()}`,
        isGuest: true,
        request,
      });
      const token = await createSessionToken(user.id, user.email, {
        displayName: user.displayName,
        isGuest: true,
        credits: user.credits,
      });
      await setSessionCookie(token);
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
    return NextResponse.json({
      ok: true,
      balance: res.balance,
      user: { ...user, credits: res.balance },
    });
  } catch {
    return NextResponse.json({ error: "Credit deduction failed." }, { status: 500 });
  }
}
