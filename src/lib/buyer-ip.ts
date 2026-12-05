import { isIP } from "node:net";

const ALLOWED_PROXY_HEADERS = new Set([
  "cf-connecting-ip",
  "x-forwarded-for",
  "fly-client-ip",
  "oxygen-buyer-ip",
]);

/**
 * Read the buyer IP from a header that the deployment's trusted edge proxy
 * overwrites. Never infer trust from an arbitrary client-supplied header.
 * Configure SHOPIFY_BUYER_IP_HEADER to match the hosting provider.
 */
export function getTrustedBuyerIp(headers: Pick<Headers, "get">): string | undefined {
  const configuredHeader = process.env.SHOPIFY_BUYER_IP_HEADER?.trim().toLowerCase();

  if (!configuredHeader) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "SHOPIFY_BUYER_IP_HEADER must identify a buyer-IP header set by your trusted hosting proxy."
      );
    }
    return undefined;
  }

  if (!ALLOWED_PROXY_HEADERS.has(configuredHeader)) {
    throw new Error(
      "SHOPIFY_BUYER_IP_HEADER must be one of: cf-connecting-ip, x-forwarded-for, fly-client-ip, oxygen-buyer-ip."
    );
  }

  const rawValue = headers.get(configuredHeader);
  const candidate = rawValue?.split(",")[0]?.trim();
  if (!candidate || isIP(candidate) === 0) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("The trusted proxy did not provide a valid buyer IP address.");
    }
    return undefined;
  }

  return candidate;
}
