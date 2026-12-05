import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  addShopifyCartLine,
  createShopifyCart,
  getShopifyCart,
  removeShopifyCartLine,
  updateShopifyCartLine,
} from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";
import { isSameOriginRequest } from "@/lib/editor-auth";

export const dynamic = "force-dynamic";

const CART_COOKIE = "shopify_lander_cart";
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  };
}

function errorResponse(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : "The cart request could not be completed.";
  return NextResponse.json({ ok: false, error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function readCartCookie() {
  const cookieStore = await cookies();
  return cookieStore.get(CART_COOKIE)?.value ?? null;
}

export async function GET(request: Request) {
  const cartId = await readCartCookie();
  if (!cartId) {
    return NextResponse.json({ ok: true, cart: null }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }

  try {
    const cart = await getShopifyCart(cartId, getTrustedBuyerIp(request.headers));
    const response = NextResponse.json({ ok: true, cart }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    if (!cart) response.cookies.set(CART_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    return response;
  } catch {
    // Keep the cookie if Shopify is temporarily unavailable; do not discard a buyer's cart.
    return NextResponse.json({ ok: false, error: "Your cart could not be loaded. Please try again." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return errorResponse("Cross-origin cart request rejected.", 403);
  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) return errorResponse("Invalid cart request body.");
    const variantId = body.variantId;
    const quantity = body.quantity === undefined ? 1 : body.quantity;
    if (typeof variantId !== "string" || !/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) return errorResponse("A valid Shopify variant is required.");
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) return errorResponse("Quantity must be an integer between 1 and 250.");

    const buyerIp = getTrustedBuyerIp(request.headers);
    const existingCartId = await readCartCookie();
    let cart: Awaited<ReturnType<typeof createShopifyCart>>;
    if (existingCartId) {
      try {
        cart = await addShopifyCartLine(existingCartId, variantId, quantity, buyerIp);
      } catch (mutationError) {
        // Only replace a stale cart after Shopify confirms the previous ID no longer resolves.
        // If the verification query itself fails, preserve the cookie and surface the error.
        const existingCart = await getShopifyCart(existingCartId, buyerIp);
        if (existingCart) throw mutationError;
        cart = await createShopifyCart(variantId, quantity, buyerIp);
      }
    } else {
      cart = await createShopifyCart(variantId, quantity, buyerIp);
    }

    const response = NextResponse.json({ ok: true, cart }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(CART_COOKIE, cart.id, cookieOptions());
    return response;
  } catch (error) {
    return errorResponse(error, 502);
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return errorResponse("Cross-origin cart request rejected.", 403);
  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const lineId = body?.lineId;
    const quantity = body?.quantity;
    if (typeof lineId !== "string" || !lineId.startsWith("gid://shopify/CartLine/")) return errorResponse("A valid cart line is required.");
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) return errorResponse("Quantity must be an integer between 1 and 250.");
    const cartId = await readCartCookie();
    if (!cartId) return errorResponse("Your cart is empty.", 404);
    const cart = await updateShopifyCartLine(cartId, lineId, quantity, getTrustedBuyerIp(request.headers));
    return NextResponse.json({ ok: true, cart }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error, 502);
  }
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) return errorResponse("Cross-origin cart request rejected.", 403);
  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const lineId = body?.lineId;
    if (typeof lineId !== "string" || !lineId.startsWith("gid://shopify/CartLine/")) return errorResponse("A valid cart line is required.");
    const cartId = await readCartCookie();
    if (!cartId) return errorResponse("Your cart is empty.", 404);
    const cart = await removeShopifyCartLine(cartId, lineId, getTrustedBuyerIp(request.headers));
    const response = NextResponse.json({ ok: true, cart }, { headers: { "Cache-Control": "no-store" } });
    if (cart.totalQuantity === 0) response.cookies.set(CART_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    return response;
  } catch (error) {
    return errorResponse(error, 502);
  }
}
