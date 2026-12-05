import { NextResponse } from "next/server";
import {
  createCustomerAuthorizationRequest,
  customerCookieOptions,
  CUSTOMER_OAUTH_COOKIE,
  safeCustomerReturnPath,
  isCustomerAccountConfigured,
} from "@/lib/customer-account.server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const returnTo = safeCustomerReturnPath(url.searchParams.get("returnTo"));
    const authorization = await createCustomerAuthorizationRequest(returnTo);
    const response = NextResponse.redirect(authorization.authorizationUrl);
    response.cookies.set(CUSTOMER_OAUTH_COOKIE, authorization.oauthCookie, customerCookieOptions(10 * 60, "/api/customer/auth/callback"));
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  } catch (error) {
    const destination = new URL("/account", request.url);
    destination.searchParams.set("auth_error", isCustomerAccountConfigured() ? "unavailable" : "configuration");
    const response = NextResponse.redirect(destination);
    response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  }
}
