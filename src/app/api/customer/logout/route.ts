import { NextResponse } from "next/server";
import {
  customerCookieOptions,
  isCustomerSameOriginRequest,
  CUSTOMER_SESSION_COOKIE,
  getCustomerAppOrigin,
  getCustomerLogoutUrl,
  getCustomerSession,
} from "@/lib/customer-account.server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isCustomerSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin logout request rejected." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const cookieValue = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${CUSTOMER_SESSION_COOKIE}=`))?.slice(CUSTOMER_SESSION_COOKIE.length + 1);
  let sessionCookie: string | undefined;
  try { sessionCookie = cookieValue ? decodeURIComponent(cookieValue) : undefined; } catch { sessionCookie = undefined; }
  const sessionResult = await getCustomerSession(sessionCookie, true).catch(() => ({ session: null }));

  let destination: string;
  try {
    destination = await getCustomerLogoutUrl(sessionResult.session);
  } catch {
    try { destination = `${getCustomerAppOrigin()}/account`; }
    catch { destination = new URL("/account", request.url).toString(); }
  }

  const response = NextResponse.redirect(destination, 303);
  response.cookies.set(CUSTOMER_SESSION_COOKIE, "", { ...customerCookieOptions(0), maxAge: 0 });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}
