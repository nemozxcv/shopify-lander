import { NextResponse } from "next/server";
import {
  getBrandKit,
  saveBrandKit,
  type BrandKitConfig,
} from "@/lib/brand-kit";

export async function GET() {
  const kit = await getBrandKit();
  return NextResponse.json({ kit });
}

export async function POST(request: Request) {
  try {
    const raw = (await request.json()) as
      | Partial<BrandKitConfig>
      | { kit?: Partial<BrandKitConfig> };

    const payload: Partial<BrandKitConfig> =
      raw && typeof raw === "object" && "kit" in raw && raw.kit
        ? raw.kit
        : (raw as Partial<BrandKitConfig>);

    const saved = await saveBrandKit(payload);
    return NextResponse.json({ ok: true, kit: saved });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save brand kit";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}