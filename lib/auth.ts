import { cookies } from "next/headers";
import { getCfEnv, getD1, getFallbackStore } from "@/lib/d1";
import { evaluateFreeTrialGrant, FREE_TRIAL_CREDITS, recordTrialSignalAndSealDevice } from "@/lib/anti-abuse";

export const SESSION_COOKIE_NAME = "dc_session";
export const WELCOME_CREDITS = FREE_TRIAL_CREDITS;
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  isGuest: boolean;
  credits: number;
  createdAt: string;
}

interface SessionPayload {
  uid: string;
  email: string;
  exp: number;
  dn?: string;
  g?: boolean;
  cr?: number;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(b64url: string): string {
  const pad = b64url.length % 4 === 0 ? "" : "=".repeat(4 - (b64url.length % 4));
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function getSigningSecret(): Promise<string> {
  const env = await getCfEnv();
  return env.AUTH_SECRET || "doccraftly-default-session-secret-rotate-in-prod";
}

export async function hashPassword(password: string, existingSaltHex?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = existingSaltHex
    ? fromHex(existingSaltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return {
    hash: toHex(new Uint8Array(derived)),
    salt: toHex(saltBytes),
  };
}

export async function verifyPassword(password: string, storedHash: string, storedSalt: string): Promise<boolean> {
  const computed = await hashPassword(password, storedSalt);
  if (computed.hash.length !== storedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.hash.length; i++) {
    diff |= computed.hash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}

async function signHmac(message: string): Promise<string> {
  const secret = await getSigningSecret();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return toHex(new Uint8Array(sig));
}

export async function createSessionToken(
  userId: string,
  email: string,
  meta?: { displayName?: string; isGuest?: boolean; credits?: number }
): Promise<string> {
  const payload: SessionPayload = {
    uid: userId,
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
    dn: meta?.displayName,
    g: meta?.isGuest,
    cr: typeof meta?.credits === "number" ? meta.credits : undefined,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = await signHmac(encoded);
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = await signHmac(encoded);
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  if (diff !== 0) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!payload.uid || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getUserCredits(userId: string): Promise<number> {
  const db = await getD1();
  if (db) {
    const row = await db
      .prepare("SELECT COALESCE(SUM(delta), 0) AS balance FROM credit_ledger WHERE user_id = ?")
      .bind(userId)
      .first<{ balance: number }>();
    return Number(row?.balance ?? 0);
  }
  const store = getFallbackStore();
  return store.ledger
    .filter((entry) => entry.user_id === userId)
    .reduce((sum, entry) => sum + entry.delta, 0);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const db = await getD1();
  if (db) {
    const row = await db
      .prepare("SELECT id, email, display_name, is_guest, created_at FROM users WHERE id = ?")
      .bind(payload.uid)
      .first<{
        id: string;
        email: string;
        display_name: string;
        is_guest: number;
        created_at: string;
      }>();
    if (!row) return null;
    const credits = await getUserCredits(row.id);
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      isGuest: row.is_guest === 1,
      credits,
      createdAt: row.created_at,
    };
  }

  // Stateless cross-isolate fallback when Cloudflare D1 is not bound yet
  const store = getFallbackStore();
  let user = store.users.get(payload.uid);
  const tokenCredits = typeof payload.cr === "number" ? payload.cr : 0;
  if (!user) {
    const now = new Date().toISOString();
    user = {
      id: payload.uid,
      email: payload.email || `${payload.uid}@guest.doccraftly.org`,
      password_hash: "",
      password_salt: "",
      display_name: payload.dn || `Guest ${payload.uid.slice(-4).toUpperCase()}`,
      is_guest: payload.g === false ? 0 : 1,
      created_at: now,
    };
    store.users.set(user.id, user);
    store.ledger = store.ledger.filter((e) => e.user_id !== user!.id);
    store.ledger.push({
      id: `crd_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
      user_id: user.id,
      delta: tokenCredits,
      reason: "session_hydrated",
      ref_id: user.id,
      created_at: now,
    });
  } else if (typeof payload.cr === "number") {
    const currentSum = store.ledger
      .filter((entry) => entry.user_id === user!.id)
      .reduce((sum, entry) => sum + entry.delta, 0);
    if (currentSum !== payload.cr) {
      store.ledger = store.ledger.filter((e) => e.user_id !== user!.id);
      store.ledger.push({
        id: `crd_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
        user_id: user.id,
        delta: payload.cr,
        reason: "session_sync",
        ref_id: user.id,
        created_at: new Date().toISOString(),
      });
    }
  }
  const credits = await getUserCredits(user.id);
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    isGuest: user.is_guest === 1,
    credits,
    createdAt: user.created_at,
  };
}

export async function syncFallbackSessionCredits(user: AuthUser, newCredits: number): Promise<void> {
  const db = await getD1();
  if (db) return;
  const token = await createSessionToken(user.id, user.email, {
    displayName: user.displayName,
    isGuest: user.isGuest,
    credits: newCredits,
  });
  await setSessionCookie(token);
}

export async function createUserAccount(params: {
  email: string;
  password: string;
  displayName?: string;
  isGuest?: boolean;
  request?: Request;
}): Promise<AuthUser> {
  const id = `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const email = params.email.trim().toLowerCase();
  const displayName = (params.displayName || email.split("@")[0] || "DocCraftly User").slice(0, 64);
  const isGuest = params.isGuest ? 1 : 0;
  const { hash, salt } = await hashPassword(params.password);
  const now = new Date().toISOString();
  const ledgerId = `crd_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const decision = await evaluateFreeTrialGrant({ request: params.request, email });
  const initialCredits = decision.grantCredits;

  const db = await getD1();
  if (db) {
    await db
      .prepare(
        "INSERT INTO users (id, email, password_hash, password_salt, display_name, is_guest, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(id, email, hash, salt, displayName, isGuest, now, now)
      .run();

    if (initialCredits > 0) {
      await db
        .prepare("INSERT INTO credit_ledger (id, user_id, delta, reason, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(ledgerId, id, initialCredits, "welcome_grant", id, now)
        .run();
    }
  } else {
    const store = getFallbackStore();
    for (const existing of store.users.values()) {
      if (existing.email === email) {
        throw new Error("EMAIL_EXISTS");
      }
    }
    store.users.set(id, {
      id,
      email,
      password_hash: hash,
      password_salt: salt,
      display_name: displayName,
      is_guest: isGuest,
      created_at: now,
    });
    if (initialCredits > 0) {
      store.ledger.push({
        id: ledgerId,
        user_id: id,
        delta: initialCredits,
        reason: "welcome_grant",
        ref_id: id,
        created_at: now,
      });
    }
  }

  await recordTrialSignalAndSealDevice(id, decision);

  return {
    id,
    email,
    displayName,
    isGuest: isGuest === 1,
    credits: initialCredits,
    createdAt: now,
  };
}

export async function authenticateUser(emailRaw: string, password: string): Promise<AuthUser | null> {
  const email = emailRaw.trim().toLowerCase();
  const db = await getD1();

  if (db) {
    const row = await db
      .prepare("SELECT id, email, password_hash, password_salt, display_name, is_guest, created_at FROM users WHERE email = ?")
      .bind(email)
      .first<{
        id: string;
        email: string;
        password_hash: string;
        password_salt: string;
        display_name: string;
        is_guest: number;
        created_at: string;
      }>();
    if (!row) return null;
    const valid = await verifyPassword(password, row.password_hash, row.password_salt);
    if (!valid) return null;
    const credits = await getUserCredits(row.id);
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      isGuest: row.is_guest === 1,
      credits,
      createdAt: row.created_at,
    };
  }

  const store = getFallbackStore();
  let matched = null;
  for (const user of store.users.values()) {
    if (user.email === email) {
      matched = user;
      break;
    }
  }
  if (!matched) return null;
  const valid = await verifyPassword(password, matched.password_hash, matched.password_salt);
  if (!valid) return null;
  const credits = await getUserCredits(matched.id);
  return {
    id: matched.id,
    email: matched.email,
    displayName: matched.display_name,
    isGuest: matched.is_guest === 1,
    credits,
    createdAt: matched.created_at,
  };
}
