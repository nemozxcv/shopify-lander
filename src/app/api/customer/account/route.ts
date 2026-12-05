import { NextResponse } from "next/server";
import { isCustomerSameOriginRequest } from "@/lib/customer-account.server";
import {
  customerCookieOptions,
  CUSTOMER_SESSION_COOKIE,
  fetchCustomerAccountContext,
  getCustomerSession,
  isCustomerAccountConfigured,
  updateCustomerAccount,
} from "@/lib/customer-account.server";
import { EMPTY_CUSTOMER_ACCOUNT } from "@/lib/customer-account-types";

export const dynamic = "force-dynamic";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status, headers: { "Cache-Control": "no-store, max-age=0" } });
}

function sessionCookieValue(request: Request): string | undefined {
  const raw = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${CUSTOMER_SESSION_COOKIE}=`))?.slice(CUSTOMER_SESSION_COOKIE.length + 1);
  if (!raw) return undefined;
  try { return decodeURIComponent(raw); } catch { return undefined; }
}

export async function GET(request: Request) {
  const cookieValue = sessionCookieValue(request);
  const sessionResult = await getCustomerSession(cookieValue, true).catch(() => ({ session: null }));
  if (!sessionResult.session) {
    const account = { ...EMPTY_CUSTOMER_ACCOUNT, enabled: isCustomerAccountConfigured() };
    const response = NextResponse.json({ ok: true, account }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    if (cookieValue) response.cookies.set(CUSTOMER_SESSION_COOKIE, "", { ...customerCookieOptions(0), maxAge: 0 });
    return response;
  }

  try {
    const account = await fetchCustomerAccountContext(sessionResult.session);
    const response = NextResponse.json({ ok: true, account }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    if (sessionResult.refreshedCookie) response.cookies.set(CUSTOMER_SESSION_COOKIE, sessionResult.refreshedCookie, customerCookieOptions(sessionResult.maxAge ?? 60 * 60 * 24 * 30));
    return response;
  } catch {
    return errorResponse("Your account details could not be loaded. Please try again.", 502);
  }
}

export async function POST(request: Request) {
  if (!isCustomerSameOriginRequest(request)) return errorResponse("Cross-origin account request rejected.", 403);
  const cookieValue = sessionCookieValue(request);
  const sessionResult = await getCustomerSession(cookieValue, true).catch(() => ({ session: null }));
  if (!sessionResult.session) return errorResponse("Your sign-in session has expired. Please sign in again.", 401);

  const rawBody = await request.text();
  if (rawBody.length > 20_000) return errorResponse("Account update payload is too large.", 413);
  const body = (() => { try { return JSON.parse(rawBody) as Record<string, unknown>; } catch { return null; } })();
  if (!body || typeof body.action !== "string" || !body.payload || typeof body.payload !== "object" || Array.isArray(body.payload)) {
    return errorResponse("Invalid account update request.");
  }

  try {
    await updateCustomerAccount({ session: sessionResult.session, action: body.action, payload: body.payload as Record<string, unknown> });
    const account = await fetchCustomerAccountContext(sessionResult.session);
    const response = NextResponse.json({ ok: true, account, message: "Your account has been updated." }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    if (sessionResult.refreshedCookie) response.cookies.set(CUSTOMER_SESSION_COOKIE, sessionResult.refreshedCookie, customerCookieOptions(sessionResult.maxAge ?? 60 * 60 * 24 * 30));
    return response;
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Your account could not be updated.", 422);
  }
}
