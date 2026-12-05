import { NextResponse } from "next/server";
import { createCheckoutCart } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const { variantId, quantity = 1 } = body as {
      variantId?: unknown;
      quantity?: unknown;
    };
    if (typeof variantId !== "string" || !/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) {
      return NextResponse.json({ error: "A valid Shopify variant ID is required." }, { status: 400 });
    }
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 250) {
      return NextResponse.json({ error: "Quantity must be an integer between 1 and 250." }, { status: 400 });
    }

    const buyerIp = getTrustedBuyerIp(req.headers);
    const checkoutUrl = await createCheckoutCart(variantId, quantity, buyerIp);
    return NextResponse.json({ checkoutUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create cart" },
      { status: 500 }
    );
  }
}
