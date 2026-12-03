import { NextResponse } from "next/server";
import { getProducts } from "@/lib/shopify";

export async function GET() {
  try {
    const products = await getProducts(20);
    return NextResponse.json({ products });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products" },
      { status: 500 }
    );
  }
}