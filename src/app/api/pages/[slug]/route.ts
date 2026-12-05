import { NextResponse } from "next/server";
import { isEditorRequestAuthorized, isSameOriginRequest } from "@/lib/editor-auth";
import type { Data } from "@puckeditor/core";
import {
  deletePageData,
  getPublishedPageData,
  listPageRevisions,
  publishPageData,
  restorePageRevision,
  sanitizeSlug,
  saveDraftPageData,
} from "@/lib/storage";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPuckPageData(value: unknown): value is Data {
  if (!isRecord(value) || !Array.isArray(value.content) || !isRecord(value.root)) {
    return false;
  }
  if (value.content.length > 300) return false;
  if (value.zones !== undefined && !isRecord(value.zones)) return false;

  for (const block of value.content) {
    if (!isRecord(block) || typeof block.type !== "string" || block.type.length > 100) {
      return false;
    }
    if (block.props !== undefined && !isRecord(block.props)) return false;
  }

  try {
    return JSON.stringify(value).length <= 2_000_000;
  } catch {
    return false;
  }
}

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const safeSlug = sanitizeSlug(slug);
  if (!safeSlug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  // Public consumers (for example, product tracking widgets) may read only the
  // published snapshot. Draft data and revision history remain editor-only.
  const { data } = await getPublishedPageData(safeSlug);
  return NextResponse.json({ slug: safeSlug, data });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  if (!isEditorRequestAuthorized(request)) {
    return NextResponse.json({ error: "Editor authentication required." }, { status: 401 });
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 2_100_000) {
      return NextResponse.json({ error: "Page payload is too large." }, { status: 413 });
    }

    const { slug } = await context.params;
    const safeSlug = sanitizeSlug(slug);
    if (!safeSlug) {
      return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    const rawText = await request.text();
    if (rawText.length > 2_100_000) {
      return NextResponse.json({ error: "Page payload is too large." }, { status: 413 });
    }
    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    if (!isRecord(rawBody)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    const body = rawBody as {
      data?: Data;
      mode?: "draft" | "publish";
      restoreRevisionId?: number;
    };

    if (body.restoreRevisionId !== undefined) {
      if (
        typeof body.restoreRevisionId !== "number" ||
        !Number.isSafeInteger(body.restoreRevisionId) ||
        body.restoreRevisionId <= 0
      ) {
        return NextResponse.json({ error: "Invalid revision ID." }, { status: 400 });
      }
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

    if (body.mode !== "draft" && body.mode !== "publish") {
      return NextResponse.json(
        { error: "mode must be either 'draft' or 'publish'." },
        { status: 400 }
      );
    }

    if (!isPuckPageData(body.data)) {
      return NextResponse.json(
        { error: "Invalid Puck page data. Check the page structure and keep the payload below 2 MB." },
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

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  if (!isEditorRequestAuthorized(request)) {
    return NextResponse.json({ error: "Editor authentication required." }, { status: 401 });
  }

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