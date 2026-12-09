import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(columnName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta?: Record<string, unknown> }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch<T = unknown>(statements: D1PreparedStatementLike[]): Promise<T[]>;
}

export interface CloudflareAppEnv {
  DB?: D1DatabaseLike;
  R2_BUCKET?: R2BucketLike;
  AUTH_SECRET?: string;
  ANYWAY_API_KEY?: string;
  ANYWAY_MERCHANT_API_KEY?: string;
  ANYWAY_ORG_ID?: string;
  ANYWAY_WEBHOOK_SECRET?: string;
  ANYWAY_MERCHANT_API_BASE_URL?: string;
  ANYWAY_WEBHOOK_SIGNING_KEY_URL?: string;
  ANYWAY_PRODUCT_MAP?: string;
  ANYWAY_SITE_KEY?: string;
  SITE_URL?: string;
}

export interface R2ObjectBodyLike {
  body: ReadableStream | null;
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: { contentType?: string; contentDisposition?: string };
  size: number;
  etag?: string;
}

export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string | ReadableStream,
    options?: {
      httpMetadata?: { contentType?: string; contentDisposition?: string };
      customMetadata?: Record<string, string>;
    }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(key: string | string[]): Promise<void>;
}

export async function getCfEnv(): Promise<CloudflareAppEnv> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    if (ctx && ctx.env) {
      return ctx.env as unknown as CloudflareAppEnv;
    }
  } catch {
    // Graceful fallback outside Cloudflare Workers runtime
  }
  return {
    AUTH_SECRET: process.env.AUTH_SECRET,
    ANYWAY_API_KEY: process.env.ANYWAY_API_KEY,
    ANYWAY_MERCHANT_API_KEY: process.env.ANYWAY_MERCHANT_API_KEY,
    ANYWAY_ORG_ID: process.env.ANYWAY_ORG_ID,
    ANYWAY_WEBHOOK_SECRET: process.env.ANYWAY_WEBHOOK_SECRET,
    ANYWAY_MERCHANT_API_BASE_URL: process.env.ANYWAY_MERCHANT_API_BASE_URL,
    ANYWAY_WEBHOOK_SIGNING_KEY_URL: process.env.ANYWAY_WEBHOOK_SIGNING_KEY_URL,
    ANYWAY_PRODUCT_MAP: process.env.ANYWAY_PRODUCT_MAP,
    ANYWAY_SITE_KEY: process.env.ANYWAY_SITE_KEY || "doccraftly-org",
    SITE_URL: process.env.SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || "https://doccraftly.org",
  };
}

export async function getD1(): Promise<D1DatabaseLike | null> {
  const env = await getCfEnv();
  return env.DB ?? null;
}

// Graceful in-memory fallback store for local execution when D1 is not bound
export interface MemoryUser {
  id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  display_name: string;
  is_guest: number;
  created_at: string;
}

export interface MemoryLedgerEntry {
  id: string;
  user_id: string;
  delta: number;
  reason: string;
  ref_id: string | null;
  created_at: string;
}

export interface MemoryOrder {
  id: string;
  user_id: string;
  pack_id: string;
  credits: number;
  amount_cents: number;
  currency: string;
  status: string;
  provider: string;
  provider_checkout_id: string | null;
  provider_order_id: string | null;
  site_key: string;
  created_at: string;
  paid_at: string | null;
}

export interface MemorySavedDocument {
  id: string;
  user_id: string;
  doc_mode: string;
  template_slug: string | null;
  title: string;
  doc_number: string;
  currency: string;
  total_amount: number;
  payload_json: string;
  pdf_r2_key: string | null;
  xml_r2_key: string | null;
  created_at: string;
  updated_at: string;
}

interface FallbackStore {
  users: Map<string, MemoryUser>;
  ledger: MemoryLedgerEntry[];
  orders: Map<string, MemoryOrder>;
  documents: Map<string, MemorySavedDocument>;
  r2Objects: Map<string, { bytes: Uint8Array; contentType: string; filename?: string }>;
}

const globalForStore = globalThis as unknown as { __dcFallbackStore?: FallbackStore };

export function getFallbackStore(): FallbackStore {
  if (!globalForStore.__dcFallbackStore) {
    globalForStore.__dcFallbackStore = {
      users: new Map(),
      ledger: [],
      orders: new Map(),
      documents: new Map(),
      r2Objects: new Map(),
    };
  }
  return globalForStore.__dcFallbackStore;
}
