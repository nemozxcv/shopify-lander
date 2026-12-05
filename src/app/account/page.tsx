import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getBrandKit, resolveBrandKitCssVars } from "@/lib/brand-kit";
import {
  CUSTOMER_SESSION_COOKIE,
  fetchCustomerAccountContext,
  getCustomerSession,
  isCustomerAccountConfigured,
} from "@/lib/customer-account.server";
import { EMPTY_CUSTOMER_ACCOUNT, type CustomerAccountContext } from "@/lib/customer-account-types";
import { createDefaultStorefrontTemplateData, getPublishedStorefrontTemplate } from "@/lib/storefront-templates";
import { getPublishedThemeTemplate } from "@/lib/theme-builder";
import { StorefrontTemplateRenderer } from "@/app/storefront/StorefrontTemplateRenderer";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const instant = false;

export const metadata: Metadata = {
  title: "Your Account",
  robots: { index: false, follow: false },
};

export default async function CustomerAccountPage({ searchParams }: { searchParams?: Promise<{ auth_error?: string }> }) {
  const params = searchParams ? await searchParams : {};
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  const sessionResult = await getCustomerSession(cookieValue, false).catch(() => ({ session: null }));
  let customerAccount: CustomerAccountContext = { ...EMPTY_CUSTOMER_ACCOUNT, enabled: isCustomerAccountConfigured() };
  const authErrorMessages: Record<string, string> = {
    configuration: "Customer account sign-in is not configured yet. Please contact the store team.",
    unavailable: "Shopify sign-in is temporarily unavailable. Please try again.",
    cancelled: "Sign-in was cancelled. You can try again whenever you are ready.",
    invalid_callback: "The sign-in response could not be verified. Please start again.",
    sign_in_failed: "We could not complete sign-in with Shopify. Please try again.",
  };
  if (params.auth_error && authErrorMessages[params.auth_error]) {
    customerAccount = { ...customerAccount, error: authErrorMessages[params.auth_error] };
  }
  if (sessionResult.session) {
    try {
      customerAccount = await fetchCustomerAccountContext(sessionResult.session);
    } catch {
      customerAccount = { enabled: true, authenticated: false, customer: null, error: "Your Shopify account details could not be loaded. Please try again." };
    }
  }

  const [brandKit, headerData, footerData, templateData] = await Promise.all([
    getBrandKit(),
    getPublishedThemeTemplate("header"),
    getPublishedThemeTemplate("footer"),
    getPublishedStorefrontTemplate("customer_account", "account"),
  ]);

  return (
    <div style={resolveBrandKitCssVars(brandKit)}>
      <StorefrontTemplateRenderer
        data={templateData ?? createDefaultStorefrontTemplateData("customer_account")}
        customerAccount={customerAccount}
        headerData={headerData}
        footerData={footerData}
      />
    </div>
  );
}
