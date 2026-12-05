import { NextResponse } from "next/server";
import {
  deleteReusableSection,
  listReusableSections,
  saveReusableSection,
  type ReusableBlockSnapshot,
} from "@/lib/reusable-sections";

export async function GET() {
  const sections = await listReusableSections();
  return NextResponse.json({ sections });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      snapshot?: ReusableBlockSnapshot;
    };

    if (!body.snapshot || !body.snapshot.block?.type) {
      return NextResponse.json(
        { error: "Missing valid block snapshot" },
        { status: 400 }
      );
    }

    const saved = await saveReusableSection({
      name: body.name ?? "Saved Section",
      snapshot: body.snapshot,
    });

    const sections = await listReusableSections();
    return NextResponse.json({ ok: true, section: saved, sections });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save reusable section";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing section id" }, { status: 400 });
    }

    await deleteReusableSection(id);
    const sections = await listReusableSections();
    return NextResponse.json({ ok: true, sections });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete reusable section";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}