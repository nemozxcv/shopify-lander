import { NextResponse } from "next/server";
import { getProducts } from "@/lib/shopify";
import { getTrustedBuyerIp } from "@/lib/buyer-ip";

export async function GET(request: Request) {
  try {
    const buyerIp = getTrustedBuyerIp(request.headers);
    const products = await getProducts(20, buyerIp);
    return NextResponse.json({ products });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products" },
      { status: 500 }
    );
  }
}