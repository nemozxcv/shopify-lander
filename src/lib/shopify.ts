const domain = process.env.SHOPIFY_STORE_DOMAIN!;
const privateToken = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN!;
const apiVersion = process.env.SHOPIFY_API_VERSION || "2026-01";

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

async function shopifyFetch<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Shopify-Storefront-Private-Token": privateToken,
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

export async function getProducts(first = 20): Promise<ShopifyProduct[]> {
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
  const data = await shopifyFetch<{ products: { nodes: ShopifyProduct[] } }>(query, { first });
  return data.products.nodes;
}

export async function createCheckoutCart(variantId: string, quantity = 1): Promise<string> {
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
  }>(query, { lines: [{ merchandiseId: variantId, quantity }] });

  if (data.cartCreate.userErrors.length > 0) {
    throw new Error(data.cartCreate.userErrors[0].message);
  }
  if (!data.cartCreate.cart?.checkoutUrl) {
    throw new Error("Failed to create Shopify checkout URL.");
  }
  return data.cartCreate.cart.checkoutUrl;
}