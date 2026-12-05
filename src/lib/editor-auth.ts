import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const EDITOR_SESSION_COOKIE = "shopify_lander_editor_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export type EditorAuthMode = "configured" | "disabled-development" | "misconfigured";

function getPassword(): string | null {
  const value = process.env.EDITOR_ACCESS_PASSWORD;
  return value && value.length >= 16 ? value : null;
}

function getSessionSecret(): string | null {
  const value = process.env.EDITOR_SESSION_SECRET;
  return value && value.length >= 32 ? value : null;
}

export function getEditorAuthMode(): EditorAuthMode {
  if (getPassword() && getSessionSecret()) return "configured";
  const noCredentialsProvided =
    !process.env.EDITOR_ACCESS_PASSWORD && !process.env.EDITOR_SESSION_SECRET;
  if (process.env.NODE_ENV !== "production" && noCredentialsProvided) {
    return "disabled-development";
  }
  return "misconfigured";
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left).digest();
  const rightDigest = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function verifyEditorPassword(candidate: unknown): boolean {
  const configured = getPassword();
  return (
    typeof candidate === "string" &&
    Boolean(configured) &&
    safeEqual(candidate, configured as string)
  );
}

export function createEditorSessionToken(now = Date.now()): string {
  const secret = getSessionSecret();
  if (!secret) throw new Error("EDITOR_SESSION_SECRET must contain at least 32 characters.");

  const issuedAt = Math.floor(now / 1000);
  const expiresAt = issuedAt + SESSION_TTL_SECONDS;
  const payload = `${issuedAt}.${expiresAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyEditorSessionToken(token: string | undefined, now = Date.now()): boolean {
  if (getEditorAuthMode() === "disabled-development") return true;
  const secret = getSessionSecret();
  if (!secret || !token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [issuedAtRaw, expiresAtRaw, signature] = parts;
  const issuedAt = Number(issuedAtRaw);
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isSafeInteger(issuedAt) || !Number.isSafeInteger(expiresAt)) return false;

  const nowSeconds = Math.floor(now / 1000);
  if (issuedAt > nowSeconds + 60 || expiresAt <= nowSeconds) return false;
  if (expiresAt - issuedAt !== SESSION_TTL_SECONDS) return false;

  const payload = `${issuedAt}.${expiresAt}`;
  return safeEqual(signature, sign(payload, secret));
}

export function isEditorRequestAuthorized(request: Request): boolean {
  if (getEditorAuthMode() === "disabled-development") return true;
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${EDITOR_SESSION_COOKIE}=`));
  const token = cookie?.slice(EDITOR_SESSION_COOKIE.length + 1);
  try {
    return verifyEditorSessionToken(token ? decodeURIComponent(token) : undefined);
  } catch {
    return false;
  }
}

export async function hasEditorSession(): Promise<boolean> {
  if (getEditorAuthMode() === "disabled-development") return true;
  const cookieStore = await cookies();
  return verifyEditorSessionToken(cookieStore.get(EDITOR_SESSION_COOKIE)?.value);
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export const EDITOR_SESSION_TTL_SECONDS = SESSION_TTL_SECONDS;
