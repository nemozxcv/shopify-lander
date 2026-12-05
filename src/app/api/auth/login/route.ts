import { NextResponse } from "next/server";
import {
  createEditorSessionToken,
  EDITOR_SESSION_COOKIE,
  EDITOR_SESSION_TTL_SECONDS,
  getEditorAuthMode,
  isSameOriginRequest,
  verifyEditorPassword,
} from "@/lib/editor-auth";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 1024) {
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  }

  const mode = getEditorAuthMode();
  if (mode === "disabled-development") {
    return NextResponse.json({ ok: true, authDisabled: true });
  }
  if (mode === "misconfigured") {
    return NextResponse.json(
      { error: "Editor authentication is not configured. Set EDITOR_ACCESS_PASSWORD and EDITOR_SESSION_SECRET." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const password =
    body && typeof body === "object" && "password" in body
      ? (body as { password?: unknown }).password
      : undefined;
  if (!verifyEditorPassword(password)) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: EDITOR_SESSION_COOKIE,
    value: createEditorSessionToken(),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: EDITOR_SESSION_TTL_SECONDS,
  });
  return response;
}
