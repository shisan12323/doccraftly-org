import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createAnywayCheckout, getCreditPack } from "@/lib/credits";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in or start an instant guest session before purchasing credits." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { packId?: string };
    const pack = getCreditPack(body.packId || "");
    if (!pack) {
      return NextResponse.json({ error: "Unknown credit pack." }, { status: 400 });
    }

    const url = new URL(request.url);
    const result = await createAnywayCheckout({
      userId: user.id,
      userEmail: user.email,
      pack,
      origin: url.origin,
    });

    if (!result.checkoutUrl) {
      return NextResponse.json(
        {
          orderId: result.orderId,
          configured: result.configured,
          error: result.message || "Checkout session could not be initialized.",
        },
        { status: result.configured ? 502 : 503 }
      );
    }

    return NextResponse.json({
      orderId: result.orderId,
      checkoutUrl: result.checkoutUrl,
    });
  } catch {
    return NextResponse.json({ error: "Checkout initialization failed." }, { status: 500 });
  }
}
