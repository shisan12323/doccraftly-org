import { NextResponse } from "next/server";
import { createSessionToken, createUserAccount, getCurrentUser, setSessionCookie } from "@/lib/auth";
import { createAnywayCheckout, getCreditPack } from "@/lib/credits";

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

    const body = (await request.json()) as {
      packId?: string;
      returnTo?: string;
      customerEmail?: string;
      attribution?: Record<string, string>;
    };
    const pack = getCreditPack(body.packId || "");
    if (!pack) {
      return NextResponse.json({ error: "Unknown credit pack." }, { status: 400 });
    }

    const cleanEmail =
      body.customerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.customerEmail.trim())
        ? body.customerEmail.trim().toLowerCase().slice(0, 160)
        : undefined;

    const url = new URL(request.url);
    const result = await createAnywayCheckout({
      userId: user.id,
      userEmail: cleanEmail || user.email,
      pack,
      origin: url.origin,
      returnTo: body.returnTo,
      attribution: body.attribution,
    });

    if (!result.checkoutUrl) {
      return NextResponse.json(
        {
          orderId: result.orderId,
          configured: result.configured,
          user,
          error: result.message || "Checkout session could not be initialized.",
        },
        { status: result.configured ? 502 : 503 }
      );
    }

    return NextResponse.json({
      orderId: result.orderId,
      checkoutUrl: result.checkoutUrl,
      user,
    });
  } catch {
    return NextResponse.json({ error: "Checkout initialization failed." }, { status: 500 });
  }
}
