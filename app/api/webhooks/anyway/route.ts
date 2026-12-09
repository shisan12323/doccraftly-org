import { NextResponse } from "next/server";
import { getCfEnv } from "@/lib/d1";
import { grantOrderCredits } from "@/lib/credits";
import {
  fetchAnywayOrderAuthoritative,
  parseAnywayProductMap,
  verifyAnywayWebhookEd25519,
} from "@/lib/anyway-protocol";

export async function POST(request: Request) {
  try {
    const rawBuffer = new Uint8Array(await request.arrayBuffer());
    const env = await getCfEnv();
    const expectedSiteKey = env.ANYWAY_SITE_KEY || "doccraftly-org";

    const sigCheck = await verifyAnywayWebhookEd25519({
      rawBody: rawBuffer,
      webhookId: request.headers.get("webhook-id"),
      webhookTimestamp: request.headers.get("webhook-timestamp"),
      webhookSignature: request.headers.get("webhook-signature"),
      signingKeyUrl: env.ANYWAY_WEBHOOK_SIGNING_KEY_URL,
    });
    if (!sigCheck.valid) {
      return NextResponse.json({ error: sigCheck.reason }, { status: sigCheck.status });
    }

    const payload = JSON.parse(new TextDecoder().decode(rawBuffer)) as {
      type?: string;
      event?: string;
      data?: {
        id?: string;
        orderId?: string;
        orgId?: string;
        merchantReference?: string;
        productId?: string;
        product?: { id?: string; productId?: string };
        metadata?: Record<string, string>;
      };
      metadata?: Record<string, string>;
    };

    const expectedOrgId = (env.ANYWAY_ORG_ID || "").trim();
    if (expectedOrgId && payload.data?.orgId && payload.data.orgId !== expectedOrgId) {
      return NextResponse.json({ error: "org_mismatch" }, { status: 403 });
    }

    const productMap = parseAnywayProductMap(env.ANYWAY_PRODUCT_MAP);
    const ownProductIds = new Set(Object.values(productMap).map((p) => p.productId));
    const eventProductId =
      payload.data?.product?.id || payload.data?.product?.productId || payload.data?.productId || "";
    const meta = payload.data?.metadata || payload.metadata || {};
    const incomingSiteKey = meta.siteKey || meta.site_key || "";

    // Cross-site broadcast guard inside shared org
    if (
      (incomingSiteKey && incomingSiteKey !== expectedSiteKey) ||
      (ownProductIds.size > 0 && eventProductId && !ownProductIds.has(eventProductId))
    ) {
      return NextResponse.json({ received: true, ignored: "other_site_order" }, { status: 200 });
    }

    const eventType = (payload.type || payload.event || "").toLowerCase();
    if (eventType !== "order.paid" && eventType !== "checkout.session.completed" && eventType !== "payment.succeeded") {
      return NextResponse.json({ received: true, ignored: "non_payment_event" }, { status: 200 });
    }

    const apiKey = env.ANYWAY_API_KEY || env.ANYWAY_MERCHANT_API_KEY;
    const remoteOrderId = payload.data?.orderId || payload.data?.id || "";
    if (!apiKey || !remoteOrderId) {
      return NextResponse.json({ error: "missing_order_or_api_key" }, { status: 503 });
    }

    const remoteOrder = await fetchAnywayOrderAuthoritative({
      apiKey,
      merchantApiBaseUrl: env.ANYWAY_MERCHANT_API_BASE_URL,
      orderId: remoteOrderId,
    });
    if ((remoteOrder.status || "").toUpperCase() !== "PAID") {
      return NextResponse.json({ received: true, ignored: "order_not_paid" }, { status: 200 });
    }
    if (expectedOrgId && remoteOrder.orgId && remoteOrder.orgId !== expectedOrgId) {
      return NextResponse.json({ error: "authoritative_org_mismatch" }, { status: 403 });
    }
    const remoteProductId =
      remoteOrder.product?.id || remoteOrder.product?.productId || remoteOrder.productId || "";
    if (ownProductIds.size > 0 && remoteProductId && !ownProductIds.has(remoteProductId)) {
      return NextResponse.json({ received: true, ignored: "other_site_order" }, { status: 200 });
    }

    const localOrderId =
      remoteOrder.merchantReference ||
      remoteOrder.metadata?.orderId ||
      meta.orderId ||
      payload.data?.merchantReference ||
      "";
    if (!localOrderId) {
      return NextResponse.json({ received: true, ignored: "missing_order_id" }, { status: 200 });
    }

    const result = await grantOrderCredits({
      orderId: localOrderId,
      providerOrderId: remoteOrder.orderId || remoteOrder.id || remoteOrderId,
    });
    return NextResponse.json({ ok: true, received: true, ...result }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Webhook handling failed." }, { status: 400 });
  }
}
