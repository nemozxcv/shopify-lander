import { NextResponse } from "next/server";
import {
  completeCustomerAuthorization,
  customerCookieOptions,
  CUSTOMER_OAUTH_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  getCustomerAppOrigin,
} from "@/lib/customer-account.server";

export const dynamic = "force-dynamic";

function accountErrorRedirect(request: Request, code: string) {
  let destination: URL;
  try {
    destination = new URL("/account", getCustomerAppOrigin());
  } catch {
    destination = new URL("/account", request.url);
  }
  destination.searchParams.set("auth_error", code);
  const response = NextResponse.redirect(destination);
  response.cookies.set(CUSTOMER_OAUTH_COOKIE, "", { ...customerCookieOptions(0, "/api/customer/auth/callback"), maxAge: 0 });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const providerError = url.searchParams.get("error");
  if (providerError) return accountErrorRedirect(request, "cancelled");

  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const oauthCookie = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${CUSTOMER_OAUTH_COOKIE}=`))?.slice(CUSTOMER_OAUTH_COOKIE.length + 1);
  let decodedOAuthCookie: string | undefined;
  try { decodedOAuthCookie = oauthCookie ? decodeURIComponent(oauthCookie) : undefined; } catch { decodedOAuthCookie = undefined; }

  if (!code || !state || !decodedOAuthCookie) return accountErrorRedirect(request, "invalid_callback");

  try {
    const result = await completeCustomerAuthorization({ code, state, oauthCookie: decodedOAuthCookie });
    const destination = new URL(result.returnTo, getCustomerAppOrigin());
    const response = NextResponse.redirect(destination);
    response.cookies.set(CUSTOMER_SESSION_COOKIE, result.sessionCookie, customerCookieOptions(result.maxAge));
    response.cookies.set(CUSTOMER_OAUTH_COOKIE, "", { ...customerCookieOptions(0, "/api/customer/auth/callback"), maxAge: 0 });
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  } catch {
    return accountErrorRedirect(request, "sign_in_failed");
  }
}
