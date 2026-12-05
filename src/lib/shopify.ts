const domain = process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase();
const privateToken = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim();
const apiVersion = process.env.SHOPIFY_API_VERSION || "2026-10";

function getShopifyConfiguration(): {
  domain: string;
  privateToken: string;
  apiVersion: string;
} {
  if (!domain || !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) {
    throw new Error("Set SHOPIFY_STORE_DOMAIN to the store's *.myshopify.com domain.");
  }
  if (!privateToken) {
    throw new Error("SHOPIFY_STOREFRONT_PRIVATE_TOKEN is not configured.");
  }
  if (!/^20\d{2}-(01|04|07|10)$/.test(apiVersion)) {
    throw new Error("SHOPIFY_API_VERSION must use a stable Shopify version such as 2026-10.");
  }
  return { domain, privateToken, apiVersion };
}

export interface ShopifyVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: { amount: string; currencyCode: string };
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  featuredImage: { url: string; altText: string | null } | null;
  variants: { nodes: ShopifyVariant[] };
}

async function shopifyFetch<T>(
  query: string,
  variables?: Record<string, unknown>,
  buyerIp?: string
): Promise<T> {
  const config = getShopifyConfiguration();
  const res = await fetch(`https://${config.domain}/api/${config.apiVersion}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Shopify-Storefront-Private-Token": config.privateToken,
      ...(buyerIp ? { "Shopify-Storefront-Buyer-IP": buyerIp } : {}),
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Shopify API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  return json.data;
}

export async function getProducts(first = 20, buyerIp?: string): Promise<ShopifyProduct[]> {
  const safeFirst = Number.isSafeInteger(first) ? Math.max(1, Math.min(first, 250)) : 20;
  const query = `
    query GetProducts($first: Int!) {
      products(first: $first) {
        nodes {
          id
          handle
          title
          description
          featuredImage { url altText }
          variants(first: 10) {
            nodes {
              id
              title
              availableForSale
              price { amount currencyCode }
            }
          }
        }
      }
    }
  `;
  const data = await shopifyFetch<{ products: { nodes: ShopifyProduct[] } }>(
    query,
    { first: safeFirst },
    buyerIp
  );
  return data.products.nodes;
}

export async function createCheckoutCart(
  variantId: string,
  quantity = 1,
  buyerIp?: string
): Promise<string> {
  if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) {
    throw new Error("variantId must be a Shopify ProductVariant GID.");
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) {
    throw new Error("quantity must be an integer between 1 and 250.");
  }
  const query = `
    mutation CartCreate($lines: [CartLineInput!]!) {
      cartCreate(input: { lines: $lines }) {
        cart { checkoutUrl }
        userErrors { message }
      }
    }
  `;
  const data = await shopifyFetch<{
    cartCreate: {
      cart: { checkoutUrl: string } | null;
      userErrors: { message: string }[];
    };
  }>(query, { lines: [{ merchandiseId: variantId, quantity }] }, buyerIp);

  if (data.cartCreate.userErrors.length > 0) {
    throw new Error(data.cartCreate.userErrors[0].message);
  }
  if (!data.cartCreate.cart?.checkoutUrl) {
    throw new Error("Failed to create Shopify checkout URL.");
  }
  return data.cartCreate.cart.checkoutUrl;
}