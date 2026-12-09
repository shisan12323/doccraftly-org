import { NextResponse } from "next/server";
import { createSessionToken, createUserAccount, setSessionCookie } from "@/lib/auth";
import { checkApiRateLimit, rateLimitErrorResponse } from "@/lib/anti-abuse";

export async function POST(request: Request) {
  try {
    const rl = await checkApiRateLimit(request, { scope: "auth_register", limit: 12, windowSec: 900 });
    if (!rl.allowed) {
      return rateLimitErrorResponse(rl, "Too many registration attempts. Please try again in a few minutes.");
    }
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      displayName?: string;
    };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const displayName = (body.displayName || "").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    const user = await createUserAccount({ email, password, displayName, isGuest: false, request });
    const token = await createSessionToken(user.id, user.email, {
      displayName: user.displayName,
      isGuest: false,
      credits: user.credits,
    });
    await setSessionCookie(token);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNIQUE") || msg.includes("EMAIL_EXISTS")) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to create account." }, { status: 500 });
  }
}
