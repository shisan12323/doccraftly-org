import { cookies, headers } from "next/headers";
import { getD1 } from "@/lib/d1";

export const TRIAL_DEVICE_COOKIE = "dc_dev";
export const FREE_TRIAL_CREDITS = 0;
const DEVICE_COOKIE_TTL = 60 * 60 * 24 * 365; // 1 year
const SITE_SALT = "doccraftly-anti-abuse-v1";

const DISPOSABLE_DOMAINS = new Set([
  "10minutemail.com", "10minutemail.net", "guerrillamail.com", "guerrillamail.org",
  "guerrillamail.net", "sharklasers.com", "grr.la", "mailinator.com", "maildrop.cc",
  "tempmail.com", "temp-mail.org", "temp-mail.io", "yopmail.com", "yopmail.fr",
  "trashmail.com", "trashmail.net", "dispostable.com", "getnada.com", "nada.email",
  "mohmal.com", "emailondeck.com", "throwawaymail.com", "fakeinbox.com", "mintemail.com",
  "mailnesia.com", "mytemp.email", "burnermail.io", "inboxbear.com", "tmpmail.org",
  "tmpmail.net", "moakt.com", "tempr.email", "dropmail.me", "mailcatch.com", "getairmail.com",
]);

interface MemBucket {
  windowStart: number;
  count: number;
}

interface MemAbuseState {
  rateLimits: Map<string, MemBucket>;
  ipGrants: Map<string, number[]>;
  claimedDevices: Set<string>;
  claimedEmails: Set<string>;
}

const g = globalThis as unknown as { __dcAbuseState?: MemAbuseState };
function getMemAbuse(): MemAbuseState {
  if (!g.__dcAbuseState) {
    g.__dcAbuseState = {
      rateLimits: new Map(),
      ipGrants: new Map(),
      claimedDevices: new Set(),
      claimedEmails: new Set(),
    };
  }
  return g.__dcAbuseState;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function b64UrlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64UrlDecode(input: string): string {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  const b64 = input.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return toHex(new Uint8Array(digest));
}

async function signDevicePayload(b64: string): Promise<string> {
  const secret = process.env.SESSION_SECRET || process.env.AUTH_SECRET || SITE_SALT;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(b64));
  return toHex(new Uint8Array(sig));
}

export interface TrialDevicePayload {
  did: string;
  claimed: boolean;
  ts: number;
}

export async function readTrialDeviceCookie(): Promise<TrialDevicePayload | null> {
  try {
    const jar = await cookies();
    const raw = jar.get(TRIAL_DEVICE_COOKIE)?.value;
    if (!raw) return null;
    const parts = raw.split(".");
    if (parts.length !== 2) return null;
    const [b64, sig] = parts;
    const expected = await signDevicePayload(b64);
    if (sig.length !== expected.length) return null;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    if (diff !== 0) return null;
    const parsed = JSON.parse(b64UrlDecode(b64)) as Partial<TrialDevicePayload>;
    if (!parsed.did) return null;
    return { did: parsed.did, claimed: Boolean(parsed.claimed), ts: Number(parsed.ts || 0) };
  } catch {
    return null;
  }
}

export async function writeTrialDeviceCookie(payload: TrialDevicePayload): Promise<void> {
  try {
    const b64 = b64UrlEncode(JSON.stringify(payload));
    const sig = await signDevicePayload(b64);
    const jar = await cookies();
    jar.set(TRIAL_DEVICE_COOKIE, `${b64}.${sig}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DEVICE_COOKIE_TTL,
    });
  } catch {
    // Non-fatal in non-mutable contexts
  }
}

export async function getClientIpContext(request?: Request): Promise<{ ipHash: string; country: string; uaHash: string }> {
  let ip = "unknown";
  let country = "XX";
  let ua = "";
  if (request) {
    ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    country = request.headers.get("cf-ipcountry") || "XX";
    ua = request.headers.get("user-agent") || "";
  } else {
    try {
      const h = await headers();
      ip =
        h.get("cf-connecting-ip") ||
        h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        h.get("x-real-ip") ||
        "unknown";
      country = h.get("cf-ipcountry") || "XX";
      ua = h.get("user-agent") || "";
    } catch {
      ip = "unknown";
    }
  }
  const ipHash = ip === "unknown" ? "unknown" : (await sha256Hex(`${SITE_SALT}:ip:${ip}`)).slice(0, 32);
  const uaHash = (await sha256Hex(`${SITE_SALT}:ua:${ua.slice(0, 120)}`)).slice(0, 24);
  return { ipHash, country, uaHash };
}

export function normalizeEmailForAbuse(rawEmail?: string | null): {
  normalized: string | null;
  isDisposable: boolean;
} {
  if (!rawEmail || !rawEmail.includes("@")) return { normalized: null, isDisposable: false };
  const clean = rawEmail.trim().toLowerCase();
  const [localRaw, domainRaw] = clean.split("@");
  if (!localRaw || !domainRaw) return { normalized: null, isDisposable: false };
  if (domainRaw.startsWith("guest.")) return { normalized: null, isDisposable: false };

  const isDisposable = DISPOSABLE_DOMAINS.has(domainRaw);
  const isGoogle = domainRaw === "gmail.com" || domainRaw === "googlemail.com";
  let local = localRaw.split("+")[0] || localRaw;
  if (isGoogle) local = local.replace(/\./g, "");
  const canonicalDomain = isGoogle ? "gmail.com" : domainRaw;
  return { normalized: `${local}@${canonicalDomain}`, isDisposable };
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
  ipHash: string;
}

export async function checkApiRateLimit(
  request: Request | undefined,
  opts: { scope: string; limit: number; windowSec: number; subjectKey?: string }
): Promise<RateLimitResult> {
  const { ipHash } = await getClientIpContext(request);
  const nowSec = Math.floor(Date.now() / 1000);
  const windowStart = Math.floor(nowSec / opts.windowSec) * opts.windowSec;
  const retryAfterSec = Math.max(1, windowStart + opts.windowSec - nowSec);
  const bucketKey = `${opts.scope}:${opts.subjectKey || ipHash}:${windowStart}`;

  const db = await getD1();
  if (db) {
    try {
      const nowIso = new Date().toISOString();
      await db
        .prepare(
          "INSERT INTO api_rate_limits (bucket_key, window_start, count, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(bucket_key) DO UPDATE SET count = api_rate_limits.count + 1, updated_at = excluded.updated_at"
        )
        .bind(bucketKey, windowStart, nowIso)
        .run();
      const row = await db
        .prepare("SELECT count FROM api_rate_limits WHERE bucket_key = ?")
        .bind(bucketKey)
        .first<{ count: number }>();
      const count = Number(row?.count ?? 1);
      return {
        allowed: count <= opts.limit,
        limit: opts.limit,
        remaining: Math.max(0, opts.limit - count),
        retryAfterSec,
        ipHash,
      };
    } catch {
      // Fall through to memory bucket if D1 migration hasn't run yet
    }
  }

  const mem = getMemAbuse();
  if (mem.rateLimits.size > 5000) {
    for (const [k, v] of mem.rateLimits.entries()) {
      if (v.windowStart + opts.windowSec < nowSec) mem.rateLimits.delete(k);
    }
  }
  const existing = mem.rateLimits.get(bucketKey);
  const count = existing ? existing.count + 1 : 1;
  mem.rateLimits.set(bucketKey, { windowStart, count });
  return {
    allowed: count <= opts.limit,
    limit: opts.limit,
    remaining: Math.max(0, opts.limit - count),
    retryAfterSec,
    ipHash,
  };
}

export interface TrialBonusDecision {
  grantCredits: number;
  riskScore: number;
  riskLevel: "low" | "medium" | "high";
  reasons: string[];
  trialDeviceId: string;
  ipHash: string;
  country: string;
  normalizedEmail: string | null;
}

export async function evaluateFreeTrialGrant(params?: {
  request?: Request;
  email?: string | null;
  deviceHash?: string | null;
  maxIpGrants24h?: number;
}): Promise<TrialBonusDecision> {
  const { ipHash, country, uaHash } = await getClientIpContext(params?.request);
  const existingDevice = await readTrialDeviceCookie();
  const trialDeviceId = existingDevice?.did || `dev_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const deviceHash = params?.deviceHash || `${ipHash.slice(0, 12)}_${uaHash.slice(0, 12)}`;
  const { normalized: normalizedEmail, isDisposable } = normalizeEmailForAbuse(params?.email);
  const maxIp24h = params?.maxIpGrants24h ?? 2;

  let riskScore = 0;
  const reasons: string[] = [];

  // Signal 1: Persistent 1-year signed trial-device cookie already claimed free bonus
  if (existingDevice?.claimed) {
    riskScore += 65;
    reasons.push("trial_device_already_claimed");
  }

  // Signal 2: Disposable throwaway email domain
  if (isDisposable) {
    riskScore += 55;
    reasons.push("disposable_email_domain");
  }

  const db = await getD1();
  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  if (db) {
    try {
      const devHit = await db
        .prepare("SELECT COUNT(*) AS cnt FROM user_signals WHERE (trial_device_id = ? OR device_hash = ?) AND bonus_granted > 0")
        .bind(trialDeviceId, deviceHash)
        .first<{ cnt: number }>();
      if (Number(devHit?.cnt ?? 0) > 0 && !reasons.includes("trial_device_already_claimed")) {
        riskScore += 60;
        reasons.push("device_signal_already_granted");
      }

      if (ipHash !== "unknown") {
        const ipHit = await db
          .prepare("SELECT COUNT(*) AS cnt FROM user_signals WHERE ip_hash = ? AND bonus_granted > 0 AND created_at >= ?")
          .bind(ipHash, cutoffIso)
          .first<{ cnt: number }>();
        if (Number(ipHit?.cnt ?? 0) >= maxIp24h) {
          riskScore += 55;
          reasons.push("ip_24h_free_bonus_cap");
        }
      }

      if (normalizedEmail) {
        const emHit = await db
          .prepare("SELECT COUNT(*) AS cnt FROM user_signals WHERE normalized_email = ? AND bonus_granted > 0")
          .bind(normalizedEmail)
          .first<{ cnt: number }>();
        if (Number(emHit?.cnt ?? 0) > 0) {
          riskScore += 60;
          reasons.push("duplicate_normalized_email");
        }
      }
    } catch {
      // Safe fallback if D1 anti-abuse tables are not migrated yet
    }
  } else {
    const mem = getMemAbuse();
    if (mem.claimedDevices.has(trialDeviceId)) {
      riskScore += 60;
      if (!reasons.includes("trial_device_already_claimed")) reasons.push("device_signal_already_granted");
    }
    if (ipHash !== "unknown") {
      const nowMs = Date.now();
      const recent = (mem.ipGrants.get(ipHash) || []).filter((ts) => nowMs - ts < 24 * 60 * 60 * 1000);
      mem.ipGrants.set(ipHash, recent);
      if (recent.length >= maxIp24h) {
        riskScore += 55;
        reasons.push("ip_24h_free_bonus_cap");
      }
    }
    if (normalizedEmail && mem.claimedEmails.has(normalizedEmail)) {
      riskScore += 60;
      reasons.push("duplicate_normalized_email");
    }
  }

  const grantCredits = riskScore >= 50 ? 0 : FREE_TRIAL_CREDITS;
  const riskLevel: "low" | "medium" | "high" = riskScore >= 65 ? "high" : riskScore >= 35 ? "medium" : "low";

  return {
    grantCredits,
    riskScore,
    riskLevel,
    reasons,
    trialDeviceId,
    ipHash,
    country,
    normalizedEmail,
  };
}

export async function recordTrialSignalAndSealDevice(
  userId: string,
  decision: TrialBonusDecision,
  deviceHash?: string | null
): Promise<void> {
  const now = new Date().toISOString();
  const claimed = decision.grantCredits > 0 || decision.reasons.includes("trial_device_already_claimed");
  await writeTrialDeviceCookie({
    did: decision.trialDeviceId,
    claimed,
    ts: Date.now(),
  });

  const mem = getMemAbuse();
  if (decision.grantCredits > 0) {
    mem.claimedDevices.add(decision.trialDeviceId);
    if (decision.ipHash !== "unknown") {
      const arr = mem.ipGrants.get(decision.ipHash) || [];
      arr.push(Date.now());
      mem.ipGrants.set(decision.ipHash, arr.slice(-20));
    }
    if (decision.normalizedEmail) mem.claimedEmails.add(decision.normalizedEmail);
  }

  const db = await getD1();
  if (!db) return;

  try {
    await db
      .prepare(
        "INSERT INTO user_signals (id, user_id, ip_hash, device_hash, trial_device_id, normalized_email, country, risk_score, risk_level, bonus_granted, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(
        `sig_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        userId,
        decision.ipHash,
        deviceHash || null,
        decision.trialDeviceId,
        decision.normalizedEmail,
        decision.country,
        decision.riskScore,
        decision.riskLevel,
        decision.grantCredits,
        now
      )
      .run();

    if (decision.reasons.length > 0) {
      await db
        .prepare(
          "INSERT INTO abuse_events (id, user_id, ip_hash, device_hash, event_type, risk_score, reasons_json, action, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )
        .bind(
          `abv_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
          userId,
          decision.ipHash,
          deviceHash || null,
          "signup_bonus_check",
          decision.riskScore,
          JSON.stringify(decision.reasons),
          decision.grantCredits === 0 ? "deny_free_bonus" : "monitor",
          now
        )
        .run();
    }
  } catch {
    // Non-fatal if migration pending
  }
}

export function rateLimitErrorResponse(rl: RateLimitResult, message: string): Response {
  return new Response(JSON.stringify({ error: message, retryAfterSec: rl.retryAfterSec }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(rl.retryAfterSec),
      "X-RateLimit-Limit": String(rl.limit),
      "X-RateLimit-Remaining": String(rl.remaining),
    },
  });
}
