import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOrderStatusForUser } from "@/lib/credits";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Not authenticated." }, { status: 401 });
    }
    const url = new URL(request.url);
    const orderId = (url.searchParams.get("order") || "").trim();
    if (!orderId || orderId.length > 64) {
      return NextResponse.json({ ok: false, error: "Invalid order id." }, { status: 400 });
    }
    const order = await getOrderStatusForUser(orderId, user.id);
    return NextResponse.json({
      ok: true,
      orderId,
      found: order.found,
      status: order.status,
      paid: order.paid,
      amountCents: order.amountCents,
      amountUsd: Number((order.amountCents / 100).toFixed(2)),
      packId: order.packId,
      creditsGranted: order.credits,
      userCredits: user.credits,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Failed to check order status." }, { status: 500 });
  }
}
