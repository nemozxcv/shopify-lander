import { NextResponse } from "next/server";
import type { Data } from "@measured/puck";
import {
  deletePageData,
  getPageData,
  listPageRevisions,
  publishPageData,
  restorePageRevision,
  sanitizeSlug,
  saveDraftPageData,
} from "@/lib/storage";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const data = await getPageData(safeSlug);
  const revisions = await listPageRevisions(safeSlug);
  return NextResponse.json({ slug: safeSlug, data, revisions });
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const safeSlug = sanitizeSlug(slug);
    if (!safeSlug) {
      return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    const body = (await request.json()) as {
      data?: Data;
      mode?: "draft" | "publish";
      restoreRevisionId?: number;
    };

    if (typeof body.restoreRevisionId === "number") {
      const restored = await restorePageRevision(safeSlug, body.restoreRevisionId);
      if (!restored) {
        return NextResponse.json(
          { error: "Revision not found" },
          { status: 404 }
        );
      }
      const revisions = await listPageRevisions(safeSlug);
      return NextResponse.json({
        ok: true,
        slug: safeSlug,
        mode: "restore",
        data: restored,
        revisions,
      });
    }

    if (!body.data || typeof body.data !== "object") {
      return NextResponse.json(
        { error: "Missing valid Puck page data" },
        { status: 400 }
      );
    }

    if (body.mode === "draft") {
      await saveDraftPageData(safeSlug, body.data);
    } else {
      await publishPageData(safeSlug, body.data);
    }

    const revisions = await listPageRevisions(safeSlug);
    return NextResponse.json({
      ok: true,
      slug: safeSlug,
      mode: body.mode === "draft" ? "draft" : "publish",
      revisions,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save page";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const safeSlug = sanitizeSlug(slug);
    if (!safeSlug) {
      return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    await deletePageData(safeSlug);
    return NextResponse.json({ ok: true, slug: safeSlug });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete page";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}