import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { getShopifyCart } from "@/lib/shopify";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false, follow: false },
};

export default async function StorefrontCartPage() {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const cartId = cookieStore.get("shopify_lander_cart")?.value;
  const buyerIp = getTrustedBuyerIp(requestHeaders);
  const cart = cartId ? await getShopifyCart(cartId, buyerIp).catch(() => null) : null;

  const [brandKit, headerData, footerData, templateData] = await Promise.all([
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("cart", "cart"),
  ]);

  return (
    <div style={resolveBrandKitCssVars(brandKit)}>
      <StorefrontTemplateRenderer
        data={templateData ?? createDefaultStorefrontTemplateData("cart")}
        cart={cart}
        headerData={headerData}
        footerData={footerData}
      />
    </div>
  );
}
