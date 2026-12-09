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
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_SCHEMA?: string;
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
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_SCHEMA: process.env.SUPABASE_SCHEMA,
  };
}

function createSupabaseD1Adapter(url: string, serviceRoleKey: string, schema: string): D1DatabaseLike {
  const endpoint = `${url.replace(/\/+$/, "")}/rest/v1/rpc/d1_exec`;
  const exec = async (sql: string, params: unknown[]) => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        "Content-Profile": schema,
        "Accept-Profile": schema,
      },
      body: JSON.stringify({
        p_sql: sql,
        p_params: params.map((v) => (v === undefined ? null : v)),
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Supabase SQL error (${res.status}): ${txt.slice(0, 220)}`);
    }
    return (await res.json()) as { rows?: Record<string, unknown>[]; changes?: number };
  };

  const makeStmt = (query: string, params: unknown[] = []): D1PreparedStatementLike => ({
    bind(...values: unknown[]) {
      return makeStmt(query, values);
    },
    async first<T = Record<string, unknown>>(columnName?: string): Promise<T | null> {
      const data = await exec(query, params);
      const row = data.rows?.[0];
      if (!row) return null;
      if (columnName) return (row[columnName] as T) ?? null;
      return row as T;
    },
    async all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }> {
      const data = await exec(query, params);
      return { results: (data.rows ?? []) as T[], success: true };
    },
    async run(): Promise<{ success: boolean; meta?: Record<string, unknown> }> {
      const data = await exec(query, params);
      return { success: true, meta: { changes: Number(data.changes ?? 0) } };
    },
  });

  return {
    prepare(query: string) {
      return makeStmt(query);
    },
    async batch<T = unknown>(statements: D1PreparedStatementLike[]): Promise<T[]> {
      const out: T[] = [];
      for (const s of statements) {
        out.push((await s.run()) as T);
      }
      return out;
    },
  };
}

export async function getD1(): Promise<D1DatabaseLike | null> {
  const env = await getCfEnv();
  if (env.DB) return env.DB;
  const supaUrl = env.SUPABASE_URL || process.env.SUPABASE_URL;
  const supaKey = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supaUrl && supaKey) {
    return createSupabaseD1Adapter(supaUrl, supaKey, env.SUPABASE_SCHEMA || process.env.SUPABASE_SCHEMA || "doccraftly");
  }
  return null;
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
