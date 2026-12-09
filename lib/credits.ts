import { getCfEnv, getD1, getFallbackStore } from "@/lib/d1";
import { getUserCredits } from "@/lib/auth";

export interface CreditPack {
  id: "starter" | "business" | "accounting";
  name: string;
  priceUsd: number;
  amountCents: number;
  credits: number;
  badge: string;
  description: string;
  features: string[];
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter Pack",
    priceUsd: 9,
    amountCents: 900,
    credits: 30,
    badge: "Freelancers & Solo",
    description: "One-time purchase, never expires. Ideal for monthly client invoicing.",
    features: [
      "30 clean unwatermarked PDF/A-3 + XML exports",
      "ZUGFeRD 2.3, XRechnung 3.0 & Factur-X CII XML",
      "Scannable EPC GiroCode SEPA QR embedded",
      "R2 cloud archive for 30 saved compliance documents",
    ],
  },
  {
    id: "business",
    name: "Business Pack",
    priceUsd: 24,
    amountCents: 2400,
    credits: 100,
    badge: "Most Popular",
    description: "Built for growing agencies, exporters, and cross-border B2B teams.",
    features: [
      "100 clean unwatermarked PDF/A-3 + XML exports",
      "Batch ZIP archive export (PDF + EN 16931 XML)",
      "Japan Qualified Invoice & Export Packing Lists",
      "Priority R2 cloud archive & document re-downloads",
    ],
  },
  {
    id: "accounting",
    name: "Accounting Pack",
    priceUsd: 59,
    amountCents: 5900,
    credits: 300,
    badge: "Best Value",
    description: "High-volume pack for bookkeepers, tax desks, and multi-entity ops.",
    features: [
      "300 clean unwatermarked PDF/A-3 + XML exports",
      "Lowest per-document cost ($0.19 / clean export)",
      "Full 28-template suite across EU, Japan & Global",
      "Permanent credit balance with zero recurring fees",
    ],
  },
];

export function getCreditPack(packId: string): CreditPack | null {
  return CREDIT_PACKS.find((p) => p.id === packId) || null;
}

export async function deductUserCredits(params: {
  userId: string;
  amount: number;
  reason: string;
  refId?: string;
}): Promise<{ ok: boolean; balance: number; error?: string }> {
  const amount = Math.max(1, Math.floor(params.amount));
  const current = await getUserCredits(params.userId);
  if (current < amount) {
    return { ok: false, balance: current, error: "INSUFFICIENT_CREDITS" };
  }

  const ledgerId = `crd_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const now = new Date().toISOString();
  const db = await getD1();

  if (db) {
    await db
      .prepare("INSERT INTO credit_ledger (id, user_id, delta, reason, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(ledgerId, params.userId, -amount, params.reason, params.refId || null, now)
      .run();
  } else {
    const store = getFallbackStore();
    store.ledger.push({
      id: ledgerId,
      user_id: params.userId,
      delta: -amount,
      reason: params.reason,
      ref_id: params.refId || null,
      created_at: now,
    });
  }

  return { ok: true, balance: current - amount };
}

export async function grantOrderCredits(params: {
  orderId: string;
  providerOrderId: string;
}): Promise<{ granted: boolean; alreadyPaid: boolean }> {
  const db = await getD1();
  const now = new Date().toISOString();

  if (db) {
    const order = await db
      .prepare("SELECT id, user_id, credits, status FROM orders WHERE id = ? OR provider_order_id = ?")
      .bind(params.orderId, params.providerOrderId)
      .first<{ id: string; user_id: string; credits: number; status: string }>();

    if (!order) {
      return { granted: false, alreadyPaid: false };
    }
    if (order.status === "paid") {
      return { granted: false, alreadyPaid: true };
    }

    const ledgerId = `crd_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    await db.batch([
      db
        .prepare("UPDATE orders SET status = 'paid', provider_order_id = ?, paid_at = ? WHERE id = ?")
        .bind(params.providerOrderId, now, order.id),
      db
        .prepare("INSERT INTO credit_ledger (id, user_id, delta, reason, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(ledgerId, order.user_id, order.credits, "credit_pack_purchase", order.id, now),
    ]);
    return { granted: true, alreadyPaid: false };
  }

  const store = getFallbackStore();
  const order = store.orders.get(params.orderId);
  if (!order) return { granted: false, alreadyPaid: false };
  if (order.status === "paid") return { granted: false, alreadyPaid: true };
  order.status = "paid";
  order.provider_order_id = params.providerOrderId;
  order.paid_at = now;
  store.ledger.push({
    id: `crd_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
    user_id: order.user_id,
    delta: order.credits,
    reason: "credit_pack_purchase",
    ref_id: order.id,
    created_at: now,
  });
  return { granted: true, alreadyPaid: false };
}

export async function createAnywayCheckout(params: {
  userId: string;
  userEmail: string;
  pack: CreditPack;
  origin: string;
}): Promise<{ orderId: string; checkoutUrl: string | null; configured: boolean; message?: string }> {
  const env = await getCfEnv();
  const orderId = `ord_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const siteKey = env.ANYWAY_SITE_KEY || "doccraftly-org";
  const now = new Date().toISOString();

  const db = await getD1();
  if (db) {
    await db
      .prepare(
        "INSERT INTO orders (id, user_id, pack_id, credits, amount_cents, currency, status, provider, site_key, created_at) VALUES (?, ?, ?, ?, ?, 'USD', 'pending', 'anyway', ?, ?)"
      )
      .bind(orderId, params.userId, params.pack.id, params.pack.credits, params.pack.amountCents, siteKey, now)
      .run();
  } else {
    const store = getFallbackStore();
    store.orders.set(orderId, {
      id: orderId,
      user_id: params.userId,
      pack_id: params.pack.id,
      credits: params.pack.credits,
      amount_cents: params.pack.amountCents,
      currency: "USD",
      status: "pending",
      provider: "anyway",
      provider_checkout_id: null,
      provider_order_id: null,
      site_key: siteKey,
      created_at: now,
      paid_at: null,
    });
  }

  const apiKey = env.ANYWAY_API_KEY;
  const productMapRaw = env.ANYWAY_PRODUCT_MAP;
  const baseUrl = (env.ANYWAY_MERCHANT_API_BASE_URL || "https://merchant-api-prod.anyway.sh").replace(/\/+$/, "");

  if (!apiKey || !productMapRaw) {
    return {
      orderId,
      checkoutUrl: null,
      configured: false,
      message: "Checkout merchant credentials are not configured yet on this deployment. Contact support@doccraftly.org.",
    };
  }

  let productMap: Record<string, { productId?: string; pricingId?: string }> = {};
  try {
    productMap = JSON.parse(productMapRaw);
  } catch {
    return {
      orderId,
      checkoutUrl: null,
      configured: false,
      message: "Invalid ANYWAY_PRODUCT_MAP configuration.",
    };
  }

  const entry = productMap[params.pack.id];
  if (!entry?.productId || !entry?.pricingId) {
    return {
      orderId,
      checkoutUrl: null,
      configured: false,
      message: `Pack '${params.pack.id}' is not mapped in ANYWAY_PRODUCT_MAP.`,
    };
  }

  const resp = await fetch(`${baseUrl}/v1/checkout/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      productId: entry.productId,
      pricingId: entry.pricingId,
      customerEmail: params.userEmail,
      successUrl: `${params.origin}/pricing?status=success&order=${orderId}`,
      cancelUrl: `${params.origin}/pricing?status=cancelled`,
      metadata: {
        siteKey,
        orderId,
        userId: params.userId,
        packId: params.pack.id,
        credits: String(params.pack.credits),
      },
    }),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    return {
      orderId,
      checkoutUrl: null,
      configured: true,
      message: `Checkout provider returned ${resp.status}: ${text.slice(0, 160)}`,
    };
  }

  const json = (await resp.json()) as {
    id?: string;
    url?: string;
    checkoutUrl?: string;
    data?: { id?: string; url?: string; checkoutUrl?: string };
  };
  const checkoutUrl = json.url || json.checkoutUrl || json.data?.url || json.data?.checkoutUrl || null;
  const checkoutId = json.id || json.data?.id || null;

  if (db && checkoutId) {
    await db
      .prepare("UPDATE orders SET provider_checkout_id = ? WHERE id = ?")
      .bind(checkoutId, orderId)
      .run();
  }

  return { orderId, checkoutUrl, configured: true };
}
