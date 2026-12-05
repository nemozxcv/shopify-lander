import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isEditorRequestAuthorized, isSameOriginRequest } from "@/lib/editor-auth";
import { createPageData, listPages, sanitizeSlug } from "@/lib/storage";
import { getTemplateData, PAGE_TEMPLATES, type TemplateId } from "@/puck/templates";

interface CreatePageBody {
  slug?: unknown;
  templateId?: unknown;
}

function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === "string" && PAGE_TEMPLATES.some((template) => template.id === value);
}

export async function GET(request: Request) {
  if (!isEditorRequestAuthorized(request)) {
    return NextResponse.json(
      { error: "Editor authentication required." },
      {
        status: 401,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }

  try {
    const pages = await listPages();
    return NextResponse.json(
      { ok: true, pages },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load pages.";
    return NextResponse.json(
      { error: message },
      {
        status: 500,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  if (!isEditorRequestAuthorized(request)) {
    return NextResponse.json({ error: "Editor authentication required." }, { status: 401 });
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 8_192) {
      return NextResponse.json({ error: "Create request is too large." }, { status: 413 });
    }

    let body: CreatePageBody;
    try {
      body = (await request.json()) as CreatePageBody;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    if (typeof body.slug !== "string" || body.slug.length > 180) {
      return NextResponse.json({ error: "Provide a valid page URL slug." }, { status: 400 });
    }

    if (!isTemplateId(body.templateId)) {
      return NextResponse.json({ error: "Choose a valid page template." }, { status: 400 });
    }

    const requestedSlug = sanitizeSlug(body.slug).slice(0, 120).replace(/-+$/g, "");
    if (!requestedSlug) {
      return NextResponse.json({ error: "The page URL slug cannot be empty." }, { status: 400 });
    }

    // Try the requested slug first. On collision, append -2, -3, etc. The
    // storage layer uses a database unique index or exclusive file creation,
    // so concurrent create requests cannot overwrite an existing page.
    for (let suffix = 1; suffix <= 1_000; suffix += 1) {
      const candidateSlug = suffix === 1
        ? requestedSlug
        : `${requestedSlug}-${suffix}`;
      const initialData = getTemplateData(body.templateId, candidateSlug);
      const created = await createPageData(candidateSlug, initialData);

      if (created) {
        // Refresh the server-rendered dashboard snapshot on the next visit.
        revalidatePath("/");
        return NextResponse.json(
          {
            ok: true,
            slug: candidateSlug,
            requestedSlug,
            slugAdjusted: candidateSlug !== requestedSlug,
          },
          { status: 201 }
        );
      }
    }

    return NextResponse.json(
      { error: "Could not reserve a unique page URL. Please choose another slug." },
      { status: 409 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create page.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
