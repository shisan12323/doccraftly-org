export const ANYWAY_DEFAULT_MERCHANT_API_BASE = "https://merchant-api-prod.anyway.sh";
export const ANYWAY_DEFAULT_SIGNING_KEY_URL = "https://api.anyway.sh/v1/webhooks/signing-key";
const ANYWAY_ALLOWED_CHECKOUT_HOSTS = new Set([
  "app.anyway.sh",
  "checkout.anyway.sh",
  "pay.anyway.sh",
]);
const WEBHOOK_TOLERANCE_SECONDS = 300;
const SIGNING_KEY_CACHE_TTL_MS = 10 * 60 * 1000;

export interface AnywayProductEntry {
  productId: string;
  pricingId?: string;
}

export interface AnywayOrderRecord {
  id?: string;
  orderId?: string;
  orgId?: string;
  status?: string;
  amount?: number;
  amountCents?: number;
  currency?: string;
  merchantReference?: string;
  checkoutSessionId?: string;
  productId?: string;
  product?: { id?: string; productId?: string; name?: string };
  metadata?: Record<string, string>;
}

interface Ed25519Jwk {
  kty: "OKP";
  crv: "Ed25519";
  x: string;
  kid?: string;
}

let cachedSigningKeys: { fetchedAt: number; keys: Ed25519Jwk[] } | null = null;

export function parseAnywayProductMap(raw?: string | null): Record<string, AnywayProductEntry> {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, AnywayProductEntry> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === "object") {
        const rec = v as Record<string, unknown>;
        const productId = typeof rec.productId === "string" ? rec.productId.trim() : "";
        const pricingId = typeof rec.pricingId === "string" ? rec.pricingId.trim() : undefined;
        if (productId) out[k] = { productId, pricingId };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function normalizeAnywayBaseUrl(raw?: string | null): string {
  const value = (raw || ANYWAY_DEFAULT_MERCHANT_API_BASE).trim().replace(/\/+$/, "");
  const parsed = new URL(value);
  if (parsed.protocol !== "https:") {
    throw new Error("ANYWAY_MERCHANT_API_BASE_URL must use HTTPS");
  }
  return parsed.toString().replace(/\/+$/, "");
}

export function validateAnywayCheckoutUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    throw new Error("Anyway checkout URL is missing");
  }
  const parsed = new URL(rawUrl.trim());
  if (
    parsed.protocol !== "https:" ||
    !ANYWAY_ALLOWED_CHECKOUT_HOSTS.has(parsed.hostname.toLowerCase()) ||
    parsed.username ||
    parsed.password
  ) {
    throw new Error("Anyway checkout URL failed host allowlist verification");
  }
  return parsed.toString();
}

export async function createAnywayCheckoutSessionOfficial(params: {
  apiKey: string;
  merchantApiBaseUrl?: string;
  productId: string;
  amountCents: number;
  currency?: string;
  merchantReference: string;
  customerEmail?: string | null;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}): Promise<{ sessionId: string; checkoutUrl: string }> {
  const baseUrl = normalizeAnywayBaseUrl(params.merchantApiBaseUrl);
  const currency = (params.currency || "USD").toUpperCase();
  if (!Number.isSafeInteger(params.amountCents) || params.amountCents <= 0) {
    throw new Error("amountCents must be a positive integer");
  }

  const sanitizedMetadata: Record<string, string> = {};
  if (params.metadata) {
    for (const [key, val] of Object.entries(params.metadata)) {
      const cleanKey = key.replace(/[\[\]]/g, "").slice(0, 40);
      if (cleanKey && val) sanitizedMetadata[cleanKey] = String(val).slice(0, 500);
    }
  }

  const body: Record<string, unknown> = {
    pricingData: {
      productId: params.productId,
      amount: params.amountCents,
      currency,
      pricingType: "ONE_TIME",
    },
    quantity: 1,
    merchantReference: params.merchantReference.slice(0, 255),
    metadata: sanitizedMetadata,
    successUrl: params.successUrl,
    cancelUrl: params.cancelUrl,
    expiresIn: 3600,
  };

  const email = (params.customerEmail || "").trim();
  if (email && email.includes("@") && !email.includes("@guest.") && email.length <= 255) {
    body.customerEmail = email;
  }

  const response = await fetch(`${baseUrl}/v1/checkout-sessions`, {
    method: "POST",
    headers: {
      "X-API-Key": params.apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": params.merchantReference.slice(0, 255),
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = {};
  }

  if (!response.ok) {
    const errObj = parsed.error as { message?: string } | undefined;
    const msg =
      (typeof errObj?.message === "string" && errObj.message) ||
      (typeof parsed.message === "string" && parsed.message) ||
      `Anyway HTTP ${response.status}`;
    throw new Error(msg);
  }

  const data = (parsed.data && typeof parsed.data === "object"
    ? parsed.data
    : parsed) as { id?: string; url?: string };
  const sessionId = typeof data.id === "string" ? data.id.trim() : "";
  if (!sessionId) throw new Error("Anyway checkout session id missing");
  const checkoutUrl = validateAnywayCheckoutUrl(data.url);
  return { sessionId, checkoutUrl };
}

function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function extractEd25519Keys(payload: unknown): Ed25519Jwk[] {
  const obj = payload as { keys?: unknown[]; data?: { keys?: unknown[]; kty?: string }; kty?: string } | null;
  const list: unknown[] = [];
  if (Array.isArray(obj?.keys)) list.push(...obj.keys);
  else if (Array.isArray(obj?.data?.keys)) list.push(...obj.data.keys);
  else if (obj?.kty === "OKP") list.push(obj);
  else if (obj?.data?.kty === "OKP") list.push(obj.data);
  return list.filter(
    (k): k is Ed25519Jwk =>
      Boolean(k) &&
      typeof k === "object" &&
      (k as Ed25519Jwk).kty === "OKP" &&
      (k as Ed25519Jwk).crv === "Ed25519" &&
      typeof (k as Ed25519Jwk).x === "string" &&
      (k as Ed25519Jwk).x.length > 0
  );
}

async function loadSigningKeys(signingKeyUrl: string, forceRefresh: boolean): Promise<Ed25519Jwk[]> {
  const now = Date.now();
  if (!forceRefresh && cachedSigningKeys && now - cachedSigningKeys.fetchedAt < SIGNING_KEY_CACHE_TTL_MS) {
    return cachedSigningKeys.keys;
  }
  const resp = await fetch(signingKeyUrl, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!resp.ok) throw new Error(`signing_key_http_${resp.status}`);
  const keys = extractEd25519Keys(await resp.json());
  if (keys.length === 0) throw new Error("signing_key_empty");
  cachedSigningKeys = { fetchedAt: now, keys };
  return keys;
}

async function verifyAgainstJwks(
  signedBytes: Uint8Array,
  tokens: string[],
  keys: Ed25519Jwk[]
): Promise<boolean> {
  for (const jwk of keys) {
    let cryptoKey: CryptoKey;
    try {
      cryptoKey = await crypto.subtle.importKey(
        "jwk",
        { kty: "OKP", crv: "Ed25519", x: jwk.x },
        { name: "Ed25519" },
        false,
        ["verify"]
      );
    } catch {
      continue;
    }
    for (const token of tokens) {
      const [ver, b64] = token.split(",", 2);
      if (ver !== "v1a" || !b64) continue;
      try {
        const sigBytes = decodeBase64(b64);
        const ok = await crypto.subtle.verify(
          "Ed25519",
          cryptoKey,
          sigBytes as BufferSource,
          signedBytes as BufferSource
        );
        if (ok) return true;
      } catch {
        continue;
      }
    }
  }
  return false;
}

export async function verifyAnywayWebhookEd25519(params: {
  rawBody: Uint8Array;
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
  signingKeyUrl?: string;
}): Promise<{ valid: true } | { valid: false; reason: string; status: 401 | 503 }> {
  const { rawBody, webhookId, webhookTimestamp, webhookSignature } = params;
  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { valid: false, reason: "missing_webhook_headers", status: 401 };
  }
  if (!/^\d+$/.test(webhookTimestamp.trim())) {
    return { valid: false, reason: "invalid_webhook_timestamp", status: 401 };
  }
  const ts = Number(webhookTimestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(ts) || Math.abs(nowSec - ts) > WEBHOOK_TOLERANCE_SECONDS) {
    return { valid: false, reason: "webhook_timestamp_out_of_range", status: 401 };
  }
  const tokens = webhookSignature
    .trim()
    .split(/\s+/)
    .filter((t) => t.startsWith("v1a,"));
  if (tokens.length === 0) {
    return { valid: false, reason: "unsupported_signature_version", status: 401 };
  }

  const prefix = new TextEncoder().encode(`${webhookId}.${webhookTimestamp}.`);
  const signedBytes = new Uint8Array(prefix.length + rawBody.length);
  signedBytes.set(prefix, 0);
  signedBytes.set(rawBody, prefix.length);

  const url = (params.signingKeyUrl || ANYWAY_DEFAULT_SIGNING_KEY_URL).trim();
  let keys: Ed25519Jwk[];
  try {
    keys = await loadSigningKeys(url, false);
  } catch {
    return { valid: false, reason: "signing_key_fetch_failed", status: 503 };
  }

  if (await verifyAgainstJwks(signedBytes, tokens, keys)) {
    return { valid: true };
  }

  try {
    const freshKeys = await loadSigningKeys(url, true);
    if (await verifyAgainstJwks(signedBytes, tokens, freshKeys)) {
      return { valid: true };
    }
  } catch {
    return { valid: false, reason: "signing_key_refresh_failed", status: 503 };
  }

  return { valid: false, reason: "invalid_webhook_signature", status: 401 };
}

export async function fetchAnywayOrderAuthoritative(params: {
  apiKey: string;
  merchantApiBaseUrl?: string;
  orderId: string;
}): Promise<AnywayOrderRecord> {
  const baseUrl = normalizeAnywayBaseUrl(params.merchantApiBaseUrl);
  const resp = await fetch(`${baseUrl}/v1/orders/${encodeURIComponent(params.orderId)}`, {
    method: "GET",
    headers: {
      "X-API-Key": params.apiKey,
      Accept: "application/json",
    },
  });
  if (!resp.ok) {
    throw new Error(`anyway_order_lookup_http_${resp.status}`);
  }
  const payload = (await resp.json()) as { data?: AnywayOrderRecord } & AnywayOrderRecord;
  return (payload.data && typeof payload.data === "object" ? payload.data : payload) as AnywayOrderRecord;
}
