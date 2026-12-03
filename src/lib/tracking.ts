"use client";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export interface TrackingConfig {
  metaPixelId?: string;
  gaMeasurementId?: string;
}

export interface ViewContentPayload {
  contentName: string;
  contentIds: string[];
  contentType?: string;
  value?: number;
  currency?: string;
}

export interface InitiateCheckoutPayload {
  contentName: string;
  variantId: string;
  variantTitle?: string;
  quantity: number;
  value: number;
  currency: string;
}

function cleanId(raw?: string): string {
  return typeof raw === "string" ? raw.trim() : "";
}

export function trackViewContent(
  config: TrackingConfig,
  payload: ViewContentPayload
): void {
  const pixelId = cleanId(config.metaPixelId);
  const gaId = cleanId(config.gaMeasurementId);
  const currency = payload.currency || "USD";
  const value = Number.isFinite(payload.value) ? Number(payload.value) : 0;

  if (pixelId && typeof window.fbq === "function") {
    window.fbq("track", "ViewContent", {
      content_name: payload.contentName,
      content_ids: payload.contentIds,
      content_type: payload.contentType || "product_group",
      value,
      currency,
    });
  }

  if (gaId && typeof window.gtag === "function") {
    window.gtag("event", "view_item", {
      send_to: gaId,
      currency,
      value,
      items: [
        {
          item_id: payload.contentIds[0] || payload.contentName,
          item_name: payload.contentName,
          quantity: 1,
          price: value,
        },
      ],
    });
  }
}

export function trackInitiateCheckout(
  config: TrackingConfig,
  payload: InitiateCheckoutPayload
): void {
  const pixelId = cleanId(config.metaPixelId);
  const gaId = cleanId(config.gaMeasurementId);
  const quantity = Math.max(1, Number(payload.quantity) || 1);
  const value = Number.isFinite(payload.value) ? Number(payload.value) : 0;
  const currency = payload.currency || "USD";

  if (pixelId && typeof window.fbq === "function") {
    window.fbq("track", "InitiateCheckout", {
      content_name: payload.contentName,
      content_ids: [payload.variantId],
      content_type: "product",
      num_items: quantity,
      value,
      currency,
    });
  }

  if (gaId && typeof window.gtag === "function") {
    window.gtag("event", "begin_checkout", {
      send_to: gaId,
      currency,
      value,
      items: [
        {
          item_id: payload.variantId,
          item_name: payload.variantTitle
            ? `${payload.contentName} - ${payload.variantTitle}`
            : payload.contentName,
          quantity,
          price: quantity > 0 ? Number((value / quantity).toFixed(2)) : value,
        },
      ],
    });
  }
}