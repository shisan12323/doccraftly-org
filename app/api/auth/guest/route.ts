import { NextResponse } from "next/server";
import { createSessionToken, createUserAccount, getCurrentUser, setSessionCookie } from "@/lib/auth";
import { checkApiRateLimit, rateLimitErrorResponse } from "@/lib/anti-abuse";

export async function POST(request: Request) {
  try {
    const existing = await getCurrentUser();
    if (existing) {
      return NextResponse.json({ user: existing });
    }
    const rl = await checkApiRateLimit(request, { scope: "auth_guest", limit: 12, windowSec: 900 });
    if (!rl.allowed) {
      return rateLimitErrorResponse(rl, "Too many guest session requests. Please wait a moment and retry.");
    }

    const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const email = `guest-${slug}@guest.doccraftly.org`;
    const randomPassword = crypto.randomUUID() + crypto.randomUUID();
    const user = await createUserAccount({
      email,
      password: randomPassword,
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

    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create guest session." }, { status: 500 });
  }
}
