import { NextResponse } from "next/server";
import { createCheckoutCart } from "@/lib/shopify";

export async function POST(req: Request) {
  try {
    const { variantId, quantity = 1 } = await req.json();
    if (!variantId) {
      return NextResponse.json({ error: "variantId is required" }, { status: 400 });
    }
    const checkoutUrl = await createCheckoutCart(variantId, quantity);
    return NextResponse.json({ checkoutUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create cart" },
      { status: 500 }
    );
  }
}