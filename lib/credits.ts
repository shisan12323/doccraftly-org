import { getCfEnv, getD1, getFallbackStore } from "@/lib/d1";
import { getUserCredits } from "@/lib/auth";
import { CREDIT_PACKS, getCreditPack, type CreditPack } from "@/lib/credit-packs";
import {
  createAnywayCheckoutSessionOfficial,
  parseAnywayProductMap,
} from "@/lib/anyway-protocol";

export { CREDIT_PACKS, getCreditPack, type CreditPack };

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

export function sanitizeReturnPath(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "/pricing";
  const cleaned = raw.split("?")[0].trim();
  if (/^\/[a-zA-Z0-9/_-]{0,160}$/.test(cleaned) && !cleaned.startsWith("//")) {
    return cleaned;
  }
  return "/pricing";
}

export async function getOrderStatusForUser(orderId: string, userId: string): Promise<{
  found: boolean;
  status: string;
  paid: boolean;
  amountCents: number;
  packId: string;
  credits: number;
}> {
  const db = await getD1();
  if (db) {
    const row = await db
      .prepare("SELECT id, user_id, pack_id, credits, amount_cents, status FROM orders WHERE id = ?")
      .bind(orderId)
      .first<{ id: string; user_id: string; pack_id: string; credits: number; amount_cents: number; status: string }>();
    if (!row || row.user_id !== userId) {
      return { found: false, status: "not_found", paid: false, amountCents: 0, packId: "", credits: 0 };
    }
    return {
      found: true,
      status: row.status,
      paid: row.status === "paid",
      amountCents: Number(row.amount_cents || 0),
      packId: row.pack_id,
      credits: Number(row.credits || 0),
    };
  }
  const order = getFallbackStore().orders.get(orderId);
  if (!order || order.user_id !== userId) {
    return { found: false, status: "not_found", paid: false, amountCents: 0, packId: "", credits: 0 };
  }
  return {
    found: true,
    status: order.status,
    paid: order.status === "paid",
    amountCents: order.amount_cents,
    packId: order.pack_id,
    credits: order.credits,
  };
}

export async function createAnywayCheckout(params: {
  userId: string;
  userEmail: string;
  pack: CreditPack;
  origin: string;
  returnTo?: string;
  attribution?: Record<string, string>;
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

  const apiKey = env.ANYWAY_API_KEY || env.ANYWAY_MERCHANT_API_KEY;
  const orgId = env.ANYWAY_ORG_ID;
  const productMapRaw = env.ANYWAY_PRODUCT_MAP;
  const baseUrl = env.ANYWAY_MERCHANT_API_BASE_URL || "https://merchant-api-prod.anyway.sh";

  if (!apiKey || !orgId || !productMapRaw) {
    return {
      orderId,
      checkoutUrl: null,
      configured: false,
      message: "Checkout merchant credentials are not configured yet on this deployment. Contact support@doccraftly.org.",
    };
  }

  const productMap = parseAnywayProductMap(productMapRaw);
  const entry = productMap[params.pack.id];
  if (!entry?.productId) {
    return {
      orderId,
      checkoutUrl: null,
      configured: false,
      message: `Pack '${params.pack.id}' is not mapped in ANYWAY_PRODUCT_MAP.`,
    };
  }

  try {
    const safeReturn = sanitizeReturnPath(params.returnTo);
    const attrMeta: Record<string, string> = {};
    if (params.attribution) {
      for (const k of ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_term"]) {
        if (params.attribution[k]) attrMeta[k] = String(params.attribution[k]).slice(0, 120);
      }
    }
    const session = await createAnywayCheckoutSessionOfficial({
      apiKey,
      merchantApiBaseUrl: baseUrl,
      productId: entry.productId,
      amountCents: params.pack.amountCents,
      currency: "USD",
      merchantReference: orderId,
      customerEmail: params.userEmail,
      successUrl: `${params.origin}${safeReturn}?checkout=success&order=${orderId}`,
      cancelUrl: `${params.origin}${safeReturn}?checkout=cancelled`,
      metadata: {
        siteKey,
        orderId,
        userId: params.userId,
        packId: params.pack.id,
        credits: String(params.pack.credits),
        ...attrMeta,
      },
    });

    if (db && session.sessionId) {
      await db
        .prepare("UPDATE orders SET provider_checkout_id = ? WHERE id = ?")
        .bind(session.sessionId, orderId)
        .run();
    }

    return { orderId, checkoutUrl: session.checkoutUrl, configured: true };
  } catch (err) {
    const text = err instanceof Error ? err.message : "Checkout session creation failed";
    return {
      orderId,
      checkoutUrl: null,
      configured: true,
      message: text.slice(0, 160),
    };
  }
}
