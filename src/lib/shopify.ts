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

export interface ShopifyStorefrontVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  sku: string | null;
  price: { amount: string; currencyCode: string };
  compareAtPrice: { amount: string; currencyCode: string } | null;
}

export interface ShopifyStorefrontProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml: string;
  vendor: string;
  productType: string;
  tags: string[];
  featuredImage: { url: string; altText: string | null; width?: number; height?: number } | null;
  images: { nodes: Array<{ url: string; altText: string | null; width?: number; height?: number }> };
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
  compareAtPriceRange: { maxVariantPrice: { amount: string; currencyCode: string } };
  variants: { nodes: ShopifyStorefrontVariant[] };
}

export interface ShopifyCollectionProduct {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  featuredImage: { url: string; altText: string | null; width?: number; height?: number } | null;
  priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
}

export interface ShopifyStorefrontCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  descriptionHtml: string;
  image: { url: string; altText: string | null; width?: number; height?: number } | null;
  products: { nodes: ShopifyCollectionProduct[]; pageInfo?: { hasNextPage: boolean; endCursor: string | null } };
}

export interface ShopifyStorefrontBlogArticle {
  id: string;
  handle: string;
  title: string;
  excerpt: string | null;
  publishedAt: string;
  authorV2: { name: string } | null;
  image: { url: string; altText: string | null; width?: number; height?: number } | null;
}

export interface ShopifyStorefrontBlog {
  id: string;
  handle: string;
  title: string;
  onlineStoreUrl: string | null;
  seo: { title: string | null; description: string | null } | null;
  articles: {
    nodes: ShopifyStorefrontBlogArticle[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

export interface ShopifyStorefrontArticle {
  id: string;
  handle: string;
  title: string;
  content: string;
  excerpt: string | null;
  publishedAt: string;
  tags: string[];
  authorV2: { name: string } | null;
  image: { url: string; altText: string | null; width?: number; height?: number } | null;
  seo: { title: string | null; description: string | null } | null;
  blog: { id: string; handle: string; title: string };
}

export interface ShopifyStorefrontSearchFilterValue {
  id: string;
  label: string;
  count: number;
  input: unknown;
}

export interface ShopifyStorefrontSearchFilter {
  id: string;
  label: string;
  type: "BOOLEAN" | "LIST" | "PRICE_RANGE";
  presentation: "IMAGE" | "SWATCH" | "TEXT" | null;
  values: ShopifyStorefrontSearchFilterValue[];
}

export interface ShopifyStorefrontSearchResults {
  products: ShopifyCollectionProduct[];
  totalCount: number;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  productFilters: ShopifyStorefrontSearchFilter[];
}

export interface ShopifyCartLine {
  id: string;
  quantity: number;
  instructions: { canRemove: boolean; canUpdateQuantity: boolean };
  cost: {
    totalAmount: { amount: string; currencyCode: string };
    amountPerQuantity: { amount: string; currencyCode: string };
  };
  merchandise: {
    id: string;
    title: string;
    availableForSale: boolean;
    image: { url: string; altText: string | null } | null;
    product: { title: string; handle: string };
  } | null;
}

export interface ShopifyCart {
  id: string;
  totalQuantity: number;
  checkoutUrl: string;
  cost: {
    subtotalAmount: { amount: string; currencyCode: string };
    totalAmount: { amount: string; currencyCode: string };
  };
  lines: { nodes: ShopifyCartLine[] };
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


const STOREFRONT_PRODUCT_FIELDS = `
  id
  handle
  title
  description
  descriptionHtml
  vendor
  productType
  tags
  featuredImage { url altText width height }
  images(first: 12) { nodes { url altText width height } }
  priceRange { minVariantPrice { amount currencyCode } }
  compareAtPriceRange { maxVariantPrice { amount currencyCode } }
  variants(first: 50) {
    nodes {
      id
      title
      availableForSale
      sku
      price { amount currencyCode }
      compareAtPrice { amount currencyCode }
    }
  }
`;

export async function getProductByHandle(handle: string, buyerIp?: string): Promise<ShopifyStorefrontProduct | null> {
  const safeHandle = handle.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(safeHandle)) return null;
  const query = `
    query GetProductByHandle($handle: String!) {
      product(handle: $handle) { ${STOREFRONT_PRODUCT_FIELDS} }
    }
  `;
  const data = await shopifyFetch<{ product: ShopifyStorefrontProduct | null }>(query, { handle: safeHandle }, buyerIp);
  return data.product;
}

export async function getCollectionByHandle(handle: string, buyerIp?: string): Promise<ShopifyStorefrontCollection | null> {
  const safeHandle = handle.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(safeHandle)) return null;
  const query = `
    query GetCollectionByHandle($handle: String!) {
      collection(handle: $handle) {
        id
        handle
        title
        description
        descriptionHtml
        image { url altText width height }
        products(first: 24) {
          nodes {
            id
            handle
            title
            vendor
            featuredImage { url altText width height }
            priceRange { minVariantPrice { amount currencyCode } }
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  `;
  const data = await shopifyFetch<{ collection: ShopifyStorefrontCollection | null }>(query, { handle: safeHandle }, buyerIp);
  return data.collection;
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


const SEARCH_PRODUCT_FIELDS = `
  id
  handle
  title
  vendor
  featuredImage { url altText width height }
  priceRange { minVariantPrice { amount currencyCode } }
`;

function sanitizeSearchAfter(value?: string | null): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= 1024 ? value : null;
}

export async function searchStorefrontProducts(input: {
  query: string;
  first?: number;
  after?: string | null;
  sortKey?: "RELEVANCE" | "PRICE";
  reverse?: boolean;
  filters?: Record<string, unknown>[];
}, buyerIp?: string): Promise<ShopifyStorefrontSearchResults> {
  const queryText = input.query.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 120);
  if (!queryText) {
    return { products: [], totalCount: 0, pageInfo: { hasNextPage: false, endCursor: null }, productFilters: [] };
  }
  const first = Number.isSafeInteger(input.first) ? Math.max(1, Math.min(input.first as number, 48)) : 12;
  const after = sanitizeSearchAfter(input.after);
  const sortKey = input.sortKey === "PRICE" ? "PRICE" : "RELEVANCE";
  const filters = Array.isArray(input.filters) ? input.filters.slice(0, 25) : [];

  const queryWithFilters = `
    query StorefrontProductSearch($query: String!, $first: Int!, $after: String, $sortKey: SearchSortKeys!, $reverse: Boolean!, $filters: [ProductFilter!]) {
      search(query: $query, types: [PRODUCT], first: $first, after: $after, sortKey: $sortKey, reverse: $reverse, productFilters: $filters) {
        totalCount
        pageInfo { hasNextPage endCursor }
        productFilters {
          id label type presentation
          values { id label count input }
        }
        nodes { ... on Product { ${SEARCH_PRODUCT_FIELDS} } }
      }
    }
  `;
  const variables = { query: queryText, first, after, sortKey, reverse: Boolean(input.reverse), filters };
  try {
    const data = await shopifyFetch<{ search: { totalCount: number; pageInfo: { hasNextPage: boolean; endCursor: string | null }; productFilters: ShopifyStorefrontSearchFilter[]; nodes: ShopifyCollectionProduct[] } }>(queryWithFilters, variables, buyerIp);
    return { products: data.search.nodes, totalCount: data.search.totalCount, pageInfo: data.search.pageInfo, productFilters: data.search.productFilters ?? [] };
  } catch (error) {
    if (filters.length > 0) throw error;
    // The Search & Discovery facets require unauthenticated_read_product_listings.
    // Search results can still be displayed when this optional scope is not granted.
    const queryWithoutFacets = `
      query StorefrontProductSearch($query: String!, $first: Int!, $after: String, $sortKey: SearchSortKeys!, $reverse: Boolean!) {
        search(query: $query, types: [PRODUCT], first: $first, after: $after, sortKey: $sortKey, reverse: $reverse) {
          totalCount
          pageInfo { hasNextPage endCursor }
          nodes { ... on Product { ${SEARCH_PRODUCT_FIELDS} } }
        }
      }
    `;
    const data = await shopifyFetch<{ search: { totalCount: number; pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: ShopifyCollectionProduct[] } }>(queryWithoutFacets, { query: queryText, first, after, sortKey, reverse: Boolean(input.reverse) }, buyerIp);
    return { products: data.search.nodes, totalCount: data.search.totalCount, pageInfo: data.search.pageInfo, productFilters: [] };
  }
}

const SHOPIFY_CART_FIELDS = `
  id
  totalQuantity
  checkoutUrl
  cost {
    subtotalAmount { amount currencyCode }
    totalAmount { amount currencyCode }
  }
  lines(first: 100) {
    nodes {
      id
      quantity
      instructions { canRemove canUpdateQuantity }
      cost {
        amountPerQuantity { amount currencyCode }
        totalAmount { amount currencyCode }
      }
      merchandise {
        ... on ProductVariant {
          id
          title
          availableForSale
          image { url altText }
          product { title handle }
        }
      }
    }
  }
`;

function validateCartId(cartId: string): string {
  const value = cartId.trim();
  if (!value.startsWith("gid://shopify/Cart/") || value.length > 2048 || /[\r\n]/.test(value)) {
    throw new Error("The Shopify cart identifier is invalid.");
  }
  return value;
}

function throwCartUserErrors(errors: Array<{ message: string }>, fallback: string): void {
  if (errors?.length) throw new Error(errors[0]?.message || fallback);
}

export async function getShopifyCart(cartId: string, buyerIp?: string): Promise<ShopifyCart | null> {
  const id = validateCartId(cartId);
  const query = `query GetStorefrontCart($id: ID!) { cart(id: $id) { ${SHOPIFY_CART_FIELDS} } }`;
  const data = await shopifyFetch<{ cart: ShopifyCart | null }>(query, { id }, buyerIp);
  return data.cart;
}

export async function createShopifyCart(variantId: string, quantity = 1, buyerIp?: string): Promise<ShopifyCart> {
  if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) throw new Error("A valid Shopify ProductVariant ID is required.");
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) throw new Error("Quantity must be between 1 and 250.");
  const mutation = `mutation CreateStorefrontCart($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { ${SHOPIFY_CART_FIELDS} } userErrors { message } } }`;
  const data = await shopifyFetch<{ cartCreate: { cart: ShopifyCart | null; userErrors: Array<{ message: string }> } }>(mutation, { lines: [{ merchandiseId: variantId, quantity }] }, buyerIp);
  throwCartUserErrors(data.cartCreate.userErrors, "Could not create the Shopify cart.");
  if (!data.cartCreate.cart) throw new Error("Shopify did not return a cart.");
  return data.cartCreate.cart;
}

export async function addShopifyCartLine(cartId: string, variantId: string, quantity = 1, buyerIp?: string): Promise<ShopifyCart> {
  const id = validateCartId(cartId);
  if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) throw new Error("A valid Shopify ProductVariant ID is required.");
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) throw new Error("Quantity must be between 1 and 250.");
  const mutation = `mutation AddStorefrontCartLines($cartId: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ${SHOPIFY_CART_FIELDS} } userErrors { message } } }`;
  const data = await shopifyFetch<{ cartLinesAdd: { cart: ShopifyCart | null; userErrors: Array<{ message: string }> } }>(mutation, { cartId: id, lines: [{ merchandiseId: variantId, quantity }] }, buyerIp);
  throwCartUserErrors(data.cartLinesAdd.userErrors, "Could not add this item to the cart.");
  if (!data.cartLinesAdd.cart) throw new Error("Shopify did not return the updated cart.");
  return data.cartLinesAdd.cart;
}

export async function updateShopifyCartLine(cartId: string, lineId: string, quantity: number, buyerIp?: string): Promise<ShopifyCart> {
  const id = validateCartId(cartId);
  if (!lineId.startsWith("gid://shopify/CartLine/") || lineId.length > 2048) throw new Error("The cart line identifier is invalid.");
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) throw new Error("Quantity must be between 1 and 250.");
  const mutation = `mutation UpdateStorefrontCartLines($cartId: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ${SHOPIFY_CART_FIELDS} } userErrors { message } } }`;
  const data = await shopifyFetch<{ cartLinesUpdate: { cart: ShopifyCart | null; userErrors: Array<{ message: string }> } }>(mutation, { cartId: id, lines: [{ id: lineId, quantity }] }, buyerIp);
  throwCartUserErrors(data.cartLinesUpdate.userErrors, "Could not update the cart quantity.");
  if (!data.cartLinesUpdate.cart) throw new Error("Shopify did not return the updated cart.");
  return data.cartLinesUpdate.cart;
}

export async function removeShopifyCartLine(cartId: string, lineId: string, buyerIp?: string): Promise<ShopifyCart> {
  const id = validateCartId(cartId);
  if (!lineId.startsWith("gid://shopify/CartLine/") || lineId.length > 2048) throw new Error("The cart line identifier is invalid.");
  const mutation = `mutation RemoveStorefrontCartLines($cartId: ID!, $lineIds: [ID!]!) { cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ${SHOPIFY_CART_FIELDS} } userErrors { message } } }`;
  const data = await shopifyFetch<{ cartLinesRemove: { cart: ShopifyCart | null; userErrors: Array<{ message: string }> } }>(mutation, { cartId: id, lineIds: [lineId] }, buyerIp);
  throwCartUserErrors(data.cartLinesRemove.userErrors, "Could not remove the item from the cart.");
  if (!data.cartLinesRemove.cart) throw new Error("Shopify did not return the updated cart.");
  return data.cartLinesRemove.cart;
}

const STOREFRONT_ARTICLE_FIELDS = `
  id
  handle
  title
  content
  excerpt
  publishedAt
  tags
  authorV2 { name }
  image { url altText width height }
  seo { title description }
  blog { id handle title }
`;

export async function getBlogByHandle(handle: string, after?: string | null, first = 12, buyerIp?: string): Promise<ShopifyStorefrontBlog | null> {
  const safeHandle = handle.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(safeHandle)) return null;
  const safeFirst = Number.isSafeInteger(first) ? Math.max(1, Math.min(first, 50)) : 12;
  const safeAfter = typeof after === "string" && after.length <= 512 ? after : null;
  const query = `
    query GetBlogByHandle($handle: String!, $first: Int!, $after: String) {
      blog(handle: $handle) {
        id
        handle
        title
        onlineStoreUrl
        seo { title description }
        articles(first: $first, after: $after, sortKey: PUBLISHED_AT, reverse: true) {
          nodes {
            id
            handle
            title
            excerpt
            publishedAt
            authorV2 { name }
            image { url altText width height }
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  `;
  const data = await shopifyFetch<{ blog: ShopifyStorefrontBlog | null }>(query, { handle: safeHandle, first: safeFirst, after: safeAfter }, buyerIp);
  return data.blog;
}

export async function getArticleByHandles(blogHandle: string, articleHandle: string, buyerIp?: string): Promise<ShopifyStorefrontArticle | null> {
  const safeBlogHandle = blogHandle.trim().toLowerCase();
  const safeArticleHandle = articleHandle.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]*$/.test(safeBlogHandle) || !/^[a-z0-9][a-z0-9-]*$/.test(safeArticleHandle)) return null;
  const query = `
    query GetArticleByHandles($blogHandle: String!, $articleHandle: String!) {
      blog(handle: $blogHandle) {
        articleByHandle(handle: $articleHandle) { ${STOREFRONT_ARTICLE_FIELDS} }
      }
    }
  `;
  const data = await shopifyFetch<{ blog: { articleByHandle: ShopifyStorefrontArticle | null } | null }>(query, { blogHandle: safeBlogHandle, articleHandle: safeArticleHandle }, buyerIp);
  return data.blog?.articleByHandle ?? null;
}
