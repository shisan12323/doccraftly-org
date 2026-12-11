"use client";

export interface AttributionParams {
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landing_path?: string;
}

const ATTR_KEY = "dc_attribution_v1";
const PURCHASED_PREFIX = "dc_purchased_";
const ATTR_KEYS: Array<keyof AttributionParams> = [
  "gclid",
  "gbraid",
  "wbraid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
];

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

export function captureAttributionFromUrl(): AttributionParams {
  if (typeof window === "undefined") return {};
  try {
    const existing = getAttribution();
    const params = new URLSearchParams(window.location.search);
    let changed = false;
    const next: AttributionParams = { ...existing };
    for (const k of ATTR_KEYS) {
      const val = params.get(k);
      if (val && val.trim()) {
        next[k] = val.trim().slice(0, 120);
        changed = true;
      }
    }
    if (!next.landing_path) {
      next.landing_path = window.location.pathname;
      changed = true;
    }
    if (changed) {
      window.localStorage.setItem(ATTR_KEY, JSON.stringify(next));
      document.cookie = `${ATTR_KEY}=${encodeURIComponent(JSON.stringify(next))}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
    }
    return next;
  } catch {
    return {};
  }
}

export function getAttribution(): AttributionParams {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ATTR_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AttributionParams;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function trackFunnelEvent(eventName: string, params: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  try {
    const attr = getAttribution();
    const payload = {
      event: eventName,
      ...params,
      page_path: window.location.pathname,
      ...(attr.utm_source ? { utm_source: attr.utm_source } : {}),
      ...(attr.utm_campaign ? { utm_campaign: attr.utm_campaign } : {}),
    };
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, payload);
    }
  } catch {
    // Non-blocking analytics
  }
}

export function trackVerifiedPurchase(params: {
  orderId: string;
  valueUsd: number;
  packId: string;
  currency?: string;
}): boolean {
  if (typeof window === "undefined" || !params.orderId) return false;
  try {
    const dedupeKey = `${PURCHASED_PREFIX}${params.orderId}`;
    if (window.localStorage.getItem(dedupeKey) === "1") return false;
    window.localStorage.setItem(dedupeKey, "1");

    const currency = params.currency || "USD";
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "purchase",
      transaction_id: params.orderId,
      value: params.valueUsd,
      currency,
      items: [{ item_id: params.packId, item_name: params.packId, price: params.valueUsd, quantity: 1 }],
    });

    if (typeof window.gtag === "function") {
      window.gtag("event", "purchase", {
        transaction_id: params.orderId,
        value: params.valueUsd,
        currency,
      });
      const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
      const adsLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL?.trim();
      if (adsId && adsLabel && /^AW-[A-Z0-9]+$/i.test(adsId)) {
        window.gtag("event", "conversion", {
          send_to: `${adsId}/${adsLabel}`,
          value: params.valueUsd,
          currency,
          transaction_id: params.orderId,
        });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function saveDraftState<T>(draftKey: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`dc_draft_${draftKey}`, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDraftState<T>(draftKey: string, maxAgeMs = 1000 * 60 * 60 * 48): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`dc_draft_${draftKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; data?: T };
    if (!parsed || typeof parsed.ts !== "number" || Date.now() - parsed.ts > maxAgeMs) return null;
    return parsed.data ?? null;
  } catch {
    return null;
  }
}
