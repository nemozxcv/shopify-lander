import { NextResponse } from "next/server";
import { isEditorRequestAuthorized, isSameOriginRequest } from "@/lib/editor-auth";
import {
  isValidThemeTemplateType,
  getThemeTemplate,
  listThemeTemplates,
  saveThemeTemplate,
  type ThemeTemplateType,
} from "@/lib/theme-builder";
import type { Data } from "@puckeditor/core";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPuckData(value: unknown, type: ThemeTemplateType): value is Data {
  if (!isRecord(value) || !Array.isArray(value.content) || !isRecord(value.root)) return false;
  if (value.content.length > 80) return false;
  if (value.zones !== undefined && !isRecord(value.zones)) return false;
  for (const block of value.content) {
    if (!isRecord(block) || block.type !== (type === "header" ? "SiteHeader" : "SiteFooter")) return false;
    if (block.props !== undefined && !isRecord(block.props)) return false;
  }
  try { return JSON.stringify(value).length <= 1_000_000; } catch { return false; }
}

export async function GET(request: Request) {
  if (!isEditorRequestAuthorized(request)) {
    return NextResponse.json({ error: "Editor authentication required." }, { status: 401 });
  }
  try {
    const type = new URL(request.url).searchParams.get("type");
    if (type) {
      if (!isValidThemeTemplateType(type)) return NextResponse.json({ error: "Unsupported theme template type." }, { status: 400 });
      const template = await getThemeTemplate(type);
      return NextResponse.json({ ok: true, template }, {
        headers: { "Cache-Control": "no-store, max-age=0" },
      });
    }
    return NextResponse.json({ ok: true, templates: await listThemeTemplates() }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load theme templates.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  if (!isEditorRequestAuthorized(request)) return NextResponse.json({ error: "Editor authentication required." }, { status: 401 });

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 1_050_000) return NextResponse.json({ error: "Theme template payload is too large." }, { status: 413 });
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || !isValidThemeTemplateType(body.type)) return NextResponse.json({ error: "Choose a supported theme template type." }, { status: 400 });
    if (body.mode !== "draft" && body.mode !== "publish") return NextResponse.json({ error: "mode must be draft or publish." }, { status: 400 });
    if (typeof body.title !== "string" || body.title.length > 180) return NextResponse.json({ error: "Provide a valid template title." }, { status: 400 });
    if (!isPuckData(body.data, body.type)) return NextResponse.json({ error: "Invalid theme template data. Keep the content under 1 MB." }, { status: 400 });

    const saved = await saveThemeTemplate({
      type: body.type as ThemeTemplateType,
      title: body.title,
      data: body.data,
      mode: body.mode,
    });
    return NextResponse.json({ ok: true, type: saved.type, status: saved.status, updatedAt: saved.updatedAt, publishedAt: saved.publishedAt });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save theme template.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
