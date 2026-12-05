"use client";

import { Render, type Data } from "@puckeditor/core";
import { themePuckConfig } from "@/puck/theme/config";
import { storefrontPuckConfig } from "@/puck/storefront/config";
import { StorefrontRuntimeProvider } from "@/puck/storefront/runtime";
import type { CustomerAccountContext } from "@/lib/customer-account-types";
import type { ShopifyCart, ShopifyStorefrontArticle, ShopifyStorefrontBlog, ShopifyStorefrontCollection, ShopifyStorefrontProduct, ShopifyStorefrontSearchResults } from "@/lib/shopify";

export function StorefrontTemplateRenderer({
  data,
  product,
  collection,
  blog,
  article,
  searchResults,
  searchQuery,
  searchSort,
  searchReverse,
  selectedSearchFilters,
  searchError,
  cart,
  customerAccount,
  headerData,
  footerData,
}: {
  data: Data;
  product?: ShopifyStorefrontProduct | null;
  collection?: ShopifyStorefrontCollection | null;
  blog?: ShopifyStorefrontBlog | null;
  article?: ShopifyStorefrontArticle | null;
  searchResults?: ShopifyStorefrontSearchResults | null;
  searchQuery?: string;
  searchSort?: "RELEVANCE" | "PRICE";
  searchReverse?: boolean;
  selectedSearchFilters?: Record<string, unknown>[];
  searchError?: string | null;
  cart?: ShopifyCart | null;
  customerAccount?: CustomerAccountContext;
  headerData: Data | null;
  footerData: Data | null;
}) {
  return (
    <StorefrontRuntimeProvider product={product} collection={collection} blog={blog} article={article} searchResults={searchResults} searchQuery={searchQuery} searchSort={searchSort} searchReverse={searchReverse} selectedSearchFilters={selectedSearchFilters} searchError={searchError} initialCart={cart} initialCustomerAccount={customerAccount}>
      {headerData ? <Render config={themePuckConfig} data={headerData} /> : null}
      <Render config={storefrontPuckConfig} data={data} />
      {footerData ? <Render config={themePuckConfig} data={footerData} /> : null}
    </StorefrontRuntimeProvider>
  );
}
