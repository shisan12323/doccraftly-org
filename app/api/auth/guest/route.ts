import { NextResponse } from "next/server";
import { createSessionToken, createUserAccount, getCurrentUser, setSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    const existing = await getCurrentUser();
    if (existing) {
      return NextResponse.json({ user: existing });
    }

    const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    const email = `guest-${slug}@guest.doccraftly.org`;
    const randomPassword = crypto.randomUUID() + crypto.randomUUID();
    const user = await createUserAccount({
      email,
      password: randomPassword,
      displayName: `Guest ${slug.slice(0, 5).toUpperCase()}`,
      isGuest: true,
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
