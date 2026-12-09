import { NextResponse } from "next/server";
import { getCfEnv } from "@/lib/d1";
import { grantOrderCredits } from "@/lib/credits";

async function verifySignature(rawBody: string, signatureHeader: string, secret: string): Promise<boolean> {
  if (!signatureHeader || !secret) return false;
  const cleanSig = signatureHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const computed = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (cleanSig.length !== computed.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= cleanSig.charCodeAt(i) ^ computed.charCodeAt(i);
  }
  return diff === 0;
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const env = await getCfEnv();
    const expectedSiteKey = env.ANYWAY_SITE_KEY || "doccraftly-org";

    if (env.ANYWAY_WEBHOOK_SECRET) {
      const sigHeader =
        request.headers.get("x-anyway-signature") ||
        request.headers.get("x-webhook-signature") ||
        "";
      const valid = await verifySignature(rawBody, sigHeader, env.ANYWAY_WEBHOOK_SECRET);
      if (!valid) {
        return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody) as {
      type?: string;
      event?: string;
      data?: {
        id?: string;
        orderId?: string;
        status?: string;
        metadata?: Record<string, string>;
      };
      metadata?: Record<string, string>;
    };

    const meta = payload.data?.metadata || payload.metadata || {};
    const incomingSiteKey = meta.siteKey || meta.site_key || "";

    // Cross-site webhook guard: return 200 ignored when event belongs to a sibling site
    if (incomingSiteKey && incomingSiteKey !== expectedSiteKey) {
      return NextResponse.json({ status: "ignored", reason: "cross_site_event" }, { status: 200 });
    }

    const eventType = (payload.type || payload.event || "").toLowerCase();
    const isPaidEvent =
      eventType.includes("paid") ||
      eventType.includes("succeeded") ||
      eventType.includes("completed") ||
      (payload.data?.status || "").toLowerCase() === "paid";

    if (!isPaidEvent) {
      return NextResponse.json({ status: "ignored", reason: "non_payment_event" }, { status: 200 });
    }

    const orderId = meta.orderId || payload.data?.orderId || "";
    const providerOrderId = payload.data?.id || orderId;
    if (!orderId) {
      return NextResponse.json({ status: "ignored", reason: "missing_order_id" }, { status: 200 });
    }

    const result = await grantOrderCredits({ orderId, providerOrderId });
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 400 });
  }
}
