import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createPublicKey,
  randomBytes,
  timingSafeEqual,
  verify as verifySignature,
} from "node:crypto";
import type { CustomerAccountAddress, CustomerAccountContext, CustomerAccountOrder } from "@/lib/customer-account-types";

export const CUSTOMER_SESSION_COOKIE = "shopify_lander_customer_session";
export const CUSTOMER_OAUTH_COOKIE = "shopify_lander_customer_oauth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const OAUTH_TTL_SECONDS = 10 * 60;
const ACCOUNT_SCOPE = process.env.SHOPIFY_CUSTOMER_ACCOUNT_SCOPES?.trim() || "openid email customer-account-api:full";

type OpenIdConfiguration = {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint?: string;
  jwks_uri: string;
  issuer: string;
};
type CustomerApiConfiguration = { graphql_api: string };
type TokenResponse = { access_token?: string; refresh_token?: string; id_token?: string; expires_in?: number; error?: string; error_description?: string };
export interface CustomerSession {
  shopDomain: string;
  accessToken: string;
  refreshToken: string | null;
  idToken: string | null;
  expiresAt: number;
  createdAt: number;
}
interface OAuthState {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  createdAt: number;
}

function getConfiguration() {
  const shopDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase() || "";
  const clientId = process.env.SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID?.trim() || "";
  const redirectUri = process.env.SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI?.trim() || "";
  const customerAccountDomainRaw = process.env.SHOPIFY_CUSTOMER_ACCOUNT_DOMAIN?.trim() || "";
  const secret = process.env.CUSTOMER_ACCOUNT_SESSION_SECRET || "";
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(shopDomain)) {
    throw new Error("Set SHOPIFY_STORE_DOMAIN to your Shopify *.myshopify.com domain.");
  }
  if (!clientId) throw new Error("Set SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID from the Headless sales channel Customer Account API settings.");
  if (!redirectUri) throw new Error("Set SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI to the exact callback URL registered in Shopify.");
  let customerAccountDomain: string | null = null;
  if (customerAccountDomainRaw) {
    const customDomainUrl = new URL(customerAccountDomainRaw.includes("://") ? customerAccountDomainRaw : `https://${customerAccountDomainRaw}`);
    if (customDomainUrl.protocol !== "https:" || customDomainUrl.username || customDomainUrl.password || customDomainUrl.port || customDomainUrl.pathname !== "/" || customDomainUrl.search || customDomainUrl.hash) {
      throw new Error("SHOPIFY_CUSTOMER_ACCOUNT_DOMAIN must be a hostname only, without a path, credentials, port or query string.");
    }
    customerAccountDomain = customDomainUrl.hostname.toLowerCase();
  }
  const redirect = new URL(redirectUri);
  if (redirect.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("Customer Account API redirect URI must use HTTPS in production.");
  }
  if (!redirect.pathname.endsWith("/api/customer/auth/callback")) {
    throw new Error("SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI must end with /api/customer/auth/callback.");
  }
  if (secret.length < 32) throw new Error("CUSTOMER_ACCOUNT_SESSION_SECRET must contain at least 32 characters and must be dedicated to customer account sessions.");
  return { shopDomain, clientId, redirectUri, customerAccountDomain, secret };
}

export function isCustomerAccountConfigured(): boolean {
  try { getConfiguration(); return true; } catch { return false; }
}

function encryptionKey(secret: string): Buffer {
  return createHash("sha256").update(`shopify-lander-customer-session:${secret}`).digest();
}

function encryptPayload(value: unknown): string {
  const { secret } = getConfiguration();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(secret), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString("base64url")).join(".");
}

function decryptPayload<T>(value: string | undefined): T | null {
  if (!value) return null;
  try {
    const { secret } = getConfiguration();
    const [ivRaw, tagRaw, payloadRaw] = value.split(".");
    if (!ivRaw || !tagRaw || !payloadRaw) return null;
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(secret), Buffer.from(ivRaw, "base64url"));
    decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
    const clear = Buffer.concat([decipher.update(Buffer.from(payloadRaw, "base64url")), decipher.final()]).toString("utf8");
    return JSON.parse(clear) as T;
  } catch {
    return null;
  }
}

function allowedShopifyUrl(raw: string, shopDomain: string, customerAccountDomain: string | null = null): URL {
  const value = new URL(raw);
  const host = value.hostname.toLowerCase();
  if (value.port && value.port !== "443") throw new Error("Shopify discovery returned an unexpected endpoint port.");
  // Shopify's Customer Account API discovery commonly returns a bare shopify.com
  // host (for example https://shopify.com/{shop_id}/account/customer/api/...).
  const allowed = host === shopDomain || host === customerAccountDomain || host === "shopify.com" || host.endsWith(".shopify.com") || host.endsWith(".myshopify.com");
  if (value.protocol !== "https:" || !allowed) throw new Error("Shopify discovery returned an unexpected endpoint.");
  return value;
}

async function discoverOpenId(shopDomain: string, customerAccountDomain: string | null = null): Promise<OpenIdConfiguration> {
  const response = await fetch(`https://${shopDomain}/.well-known/openid-configuration`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Could not discover Shopify sign-in endpoints (${response.status}).`);
  const config = await response.json() as OpenIdConfiguration;
  allowedShopifyUrl(config.authorization_endpoint, shopDomain, customerAccountDomain);
  allowedShopifyUrl(config.token_endpoint, shopDomain, customerAccountDomain);
  allowedShopifyUrl(config.jwks_uri, shopDomain, customerAccountDomain);
  if (config.end_session_endpoint) allowedShopifyUrl(config.end_session_endpoint, shopDomain, customerAccountDomain);
  if (!config.issuer) throw new Error("Shopify OpenID discovery response did not include an issuer.");
  return config;
}

async function discoverCustomerApi(shopDomain: string, customerAccountDomain: string | null = null): Promise<string> {
  const response = await fetch(`https://${shopDomain}/.well-known/customer-account-api`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Could not discover Shopify Customer Account API (${response.status}).`);
  const config = await response.json() as CustomerApiConfiguration;
  if (!config.graphql_api) throw new Error("Shopify Customer Account API discovery did not return graphql_api.");
  return allowedShopifyUrl(config.graphql_api, shopDomain, customerAccountDomain).toString();
}

function base64UrlJson<T>(part: string): T {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as T;
}

async function verifyIdToken(idToken: string, expectedNonce: string, openId: OpenIdConfiguration, clientId: string): Promise<void> {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Shopify returned an invalid ID token.");
  const header = base64UrlJson<{ alg?: string; kid?: string }>(parts[0]);
  const payload = base64UrlJson<{ iss?: string; aud?: string | string[]; azp?: string; exp?: number; iat?: number; nbf?: number; nonce?: string }>(parts[1]);
  const supportedAlgorithms: Record<string, { keyType: string }> = {
    RS256: { keyType: "RSA" },
    ES256: { keyType: "EC" },
  };
  const algorithm = header.alg ? supportedAlgorithms[header.alg] : undefined;
  if (!algorithm || !header.kid) throw new Error("Shopify returned an unsupported ID token signing algorithm.");
  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== openId.issuer || payload.nonce !== expectedNonce || !payload.exp || payload.exp <= now || (payload.nbf && payload.nbf > now + 60)) {
    throw new Error("Shopify ID token validation failed.");
  }
  if (payload.iat && payload.iat > now + 60) throw new Error("Shopify ID token was issued in the future.");
  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audience.includes(clientId) || (audience.length > 1 && payload.azp !== clientId)) throw new Error("Shopify ID token audience did not match this storefront.");
  const jwksResponse = await fetch(openId.jwks_uri, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!jwksResponse.ok) throw new Error("Could not retrieve Shopify signing keys.");
  const jwks = await jwksResponse.json() as { keys?: Array<Record<string, unknown> & { kid?: string; kty?: string; alg?: string; crv?: string }> };
  const jwk = jwks.keys?.find((key) => key.kid === header.kid && key.kty === algorithm.keyType && (!key.alg || key.alg === header.alg));
  if (!jwk || (header.alg === "ES256" && jwk.crv !== "P-256")) throw new Error("Shopify signing key was not found.");
  const publicKey = createPublicKey({ key: jwk as JsonWebKey, format: "jwk" });
  const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`);
  const signature = Buffer.from(parts[2], "base64url");
  const validSignature = header.alg === "ES256"
    ? verifySignature("sha256", signingInput, { key: publicKey, dsaEncoding: "ieee-p1363" }, signature)
    : verifySignature("RSA-SHA256", signingInput, publicKey, signature);
  if (!validSignature) throw new Error("Shopify ID token signature is invalid.");
}

function safeReturnPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/account";
  try {
    const parsed = new URL(value, "https://local.invalid");
    return parsed.origin === "https://local.invalid" ? `${parsed.pathname}${parsed.search}${parsed.hash}` : "/account";
  } catch { return "/account"; }
}

function secureCookie(): boolean { return process.env.NODE_ENV === "production"; }

export function buildCustomerOAuthCookie(state: OAuthState): string { return encryptPayload(state); }
export function readCustomerOAuthCookie(value: string | undefined): OAuthState | null {
  const state = decryptPayload<OAuthState>(value);
  if (!state || Date.now() - state.createdAt > OAUTH_TTL_SECONDS * 1000) return null;
  return state;
}

export function buildCustomerAuthorizationUrl(input: { authorizationEndpoint: string; state: string; nonce: string; challenge: string }): string {
  const { clientId, redirectUri } = getConfiguration();
  const url = new URL(input.authorizationEndpoint);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("scope", ACCOUNT_SCOPE);
  url.searchParams.set("state", input.state);
  url.searchParams.set("nonce", input.nonce);
  url.searchParams.set("code_challenge", input.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export async function createCustomerAuthorizationRequest(returnTo: string): Promise<{ authorizationUrl: string; oauthCookie: string }> {
  const config = getConfiguration();
  const openId = await discoverOpenId(config.shopDomain, config.customerAccountDomain);
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(32).toString("hex");
  const nonce = randomBytes(32).toString("hex");
  const payload: OAuthState = { state, nonce, verifier, returnTo: safeReturnPath(returnTo), createdAt: Date.now() };
  return {
    authorizationUrl: buildCustomerAuthorizationUrl({ authorizationEndpoint: openId.authorization_endpoint, state, nonce, challenge }),
    oauthCookie: buildCustomerOAuthCookie(payload),
  };
}

function safeEqual(left: string, right: string): boolean {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export async function completeCustomerAuthorization(input: { code: string; state: string; oauthCookie: string | undefined }): Promise<{ sessionCookie: string; returnTo: string; maxAge: number }> {
  const config = getConfiguration();
  const oauth = readCustomerOAuthCookie(input.oauthCookie);
  if (!oauth || !safeEqual(oauth.state, input.state)) throw new Error("Sign-in session expired or state verification failed. Please try again.");
  const openId = await discoverOpenId(config.shopDomain, config.customerAccountDomain);
  const body = new URLSearchParams({ grant_type: "authorization_code", client_id: config.clientId, redirect_uri: config.redirectUri, code: input.code, code_verifier: oauth.verifier });
  const response = await fetch(openId.token_endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "Shopify-Lander-Hub/1.0" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const token = await response.json().catch(() => ({})) as TokenResponse;
  if (!response.ok || !token.access_token || !token.id_token || !token.expires_in) {
    throw new Error(token.error_description || token.error || `Shopify sign-in token exchange failed (${response.status}).`);
  }
  await verifyIdToken(token.id_token, oauth.nonce, openId, config.clientId);
  const session: CustomerSession = {
    shopDomain: config.shopDomain,
    accessToken: token.access_token,
    refreshToken: token.refresh_token ?? null,
    idToken: token.id_token,
    expiresAt: Date.now() + token.expires_in * 1000,
    createdAt: Date.now(),
  };
  const sessionCookie = encryptPayload(session);
  if (sessionCookie.length > 3800) throw new Error("Shopify returned a session token that is too large for secure cookie storage.");
  return { sessionCookie, returnTo: safeReturnPath(oauth.returnTo), maxAge: token.refresh_token ? COOKIE_MAX_AGE : Math.max(60, token.expires_in) };
}

export function customerCookieOptions(maxAge: number, path = "/") {
  return { httpOnly: true, secure: secureCookie(), sameSite: "lax" as const, path, maxAge };
}

export function readCustomerSessionCookie(value: string | undefined): CustomerSession | null {
  const session = decryptPayload<CustomerSession>(value);
  if (!session || session.shopDomain !== (process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase() || "")) return null;
  if (!session.accessToken || !session.expiresAt) return null;
  return session;
}

async function refreshCustomerSession(session: CustomerSession): Promise<CustomerSession | null> {
  if (!session.refreshToken) return null;
  const config = getConfiguration();
  const openId = await discoverOpenId(config.shopDomain, config.customerAccountDomain);
  const body = new URLSearchParams({ grant_type: "refresh_token", client_id: config.clientId, refresh_token: session.refreshToken });
  const response = await fetch(openId.token_endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "Shopify-Lander-Hub/1.0" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const token = await response.json().catch(() => ({})) as TokenResponse;
  if (!response.ok || !token.access_token || !token.expires_in) return null;
  return { ...session, accessToken: token.access_token, refreshToken: token.refresh_token ?? session.refreshToken, expiresAt: Date.now() + token.expires_in * 1000 };
}

export async function getCustomerSession(value: string | undefined, allowRefresh = true): Promise<{ session: CustomerSession | null; refreshedCookie?: string; maxAge?: number }> {
  let session = readCustomerSessionCookie(value);
  if (!session) return { session: null };
  if (session.expiresAt <= Date.now() + 30_000) {
    if (!allowRefresh || !session.refreshToken) return { session: null };
    session = await refreshCustomerSession(session).catch(() => null) as CustomerSession | null;
    if (!session) return { session: null };
    const refreshedCookie = encryptPayload(session);
    return { session, refreshedCookie, maxAge: COOKIE_MAX_AGE };
  }
  return { session };
}

async function customerGraphql<T>(session: CustomerSession, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const config = getConfiguration();
  const endpoint = await discoverCustomerApi(session.shopDomain, config.customerAccountDomain);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: session.accessToken, "user-agent": "Shopify-Lander-Hub/1.0" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => ({})) as { data?: T; errors?: Array<{ message?: string }> };
  if (!response.ok || payload.errors?.length || !payload.data) throw new Error(payload.errors?.[0]?.message || `Shopify Customer Account API request failed (${response.status}).`);
  return payload.data;
}

const CUSTOMER_OVERVIEW_QUERY = `query CustomerAccountOverview {
  customer {
    id displayName firstName lastName
    emailAddress { emailAddress }
    phoneNumber { phoneNumber }
    defaultAddress { id }
    addresses(first: 20) {
      nodes { id firstName lastName company address1 address2 city province zoneCode zip country countryCode phoneNumber formatted(withName: true, withCompany: true) }
    }
    orders(first: 10, reverse: true) {
      nodes { id name confirmationNumber createdAt processedAt financialStatus fulfillmentStatus totalPrice { amount currencyCode } statusPageUrl }
    }
  }
}`;

type CustomerOverviewResponse = {
  customer: null | {
    id: string; displayName: string; firstName: string | null; lastName: string | null;
    emailAddress: { emailAddress: string } | null; phoneNumber: { phoneNumber: string } | null;
    defaultAddress: { id: string } | null;
    addresses: { nodes: Array<Omit<CustomerAccountAddress, "isDefault">> };
    orders: { nodes: CustomerAccountOrder[] };
  };
};

export async function fetchCustomerAccountContext(session: CustomerSession | null): Promise<CustomerAccountContext> {
  const enabled = isCustomerAccountConfigured();
  if (!session) return { enabled, authenticated: false, customer: null };
  const data = await customerGraphql<CustomerOverviewResponse>(session, CUSTOMER_OVERVIEW_QUERY);
  if (!data.customer) return { enabled, authenticated: false, customer: null };
  const customer = data.customer;
  return {
    enabled,
    authenticated: true,
    customer: {
      id: customer.id,
      displayName: customer.displayName,
      firstName: customer.firstName ?? "",
      lastName: customer.lastName ?? "",
      email: customer.emailAddress?.emailAddress ?? "",
      phone: customer.phoneNumber?.phoneNumber ?? "",
      addresses: customer.addresses.nodes.map((address) => ({ ...address, isDefault: address.id === customer.defaultAddress?.id })),
      orders: customer.orders.nodes,
    },
  };
}

export async function updateCustomerAccount(input: { session: CustomerSession; action: string; payload: Record<string, unknown> }): Promise<{ ok: true; message: string }> {
  const { session, action, payload } = input;
  let query = "";
  let variables: Record<string, unknown> = {};
  let field = "";
  if (action === "updateProfile") {
    const firstName = typeof payload.firstName === "string" ? payload.firstName.trim().slice(0, 80) : "";
    const lastName = typeof payload.lastName === "string" ? payload.lastName.trim().slice(0, 80) : "";
    if (!firstName) throw new Error("First name is required.");
    query = `mutation UpdateCustomer($input: CustomerUpdateInput!) { customerUpdate(input: $input) { customer { id firstName lastName } userErrors { field message code } } }`;
    variables = { input: { firstName, lastName } }; field = "customerUpdate";
  } else if (action === "createAddress") {
    const address = normalizeAddressInput(payload);
    query = `mutation CreateCustomerAddress($address: CustomerAddressInput!, $defaultAddress: Boolean) { customerAddressCreate(address: $address, defaultAddress: $defaultAddress) { customerAddress { id } userErrors { field message code } } }`;
    variables = { address, defaultAddress: payload.makeDefault === true }; field = "customerAddressCreate";
  } else if (action === "updateAddress") {
    const addressId = typeof payload.addressId === "string" ? payload.addressId : "";
    if (!addressId.startsWith("gid://shopify/CustomerAddress/")) throw new Error("Choose a valid customer address.");
    const address = normalizeAddressInput(payload);
    query = `mutation UpdateCustomerAddress($addressId: ID!, $address: CustomerAddressInput!, $defaultAddress: Boolean) { customerAddressUpdate(addressId: $addressId, address: $address, defaultAddress: $defaultAddress) { customerAddress { id } userErrors { field message code } } }`;
    variables = { addressId, address, defaultAddress: payload.makeDefault === true ? true : null }; field = "customerAddressUpdate";
  } else if (action === "deleteAddress") {
    const addressId = typeof payload.addressId === "string" ? payload.addressId : "";
    if (!addressId.startsWith("gid://shopify/CustomerAddress/")) throw new Error("Choose a valid customer address.");
    query = `mutation DeleteCustomerAddress($addressId: ID!) { customerAddressDelete(addressId: $addressId) { deletedAddressId userErrors { field message code } } }`;
    variables = { addressId }; field = "customerAddressDelete";
  } else if (action === "setDefaultAddress") {
    const addressId = typeof payload.addressId === "string" ? payload.addressId : "";
    if (!addressId.startsWith("gid://shopify/CustomerAddress/")) throw new Error("Choose a valid customer address.");
    query = `mutation SetDefaultCustomerAddress($addressId: ID!, $defaultAddress: Boolean) { customerAddressUpdate(addressId: $addressId, defaultAddress: $defaultAddress) { customerAddress { id } userErrors { field message code } } }`;
    variables = { addressId, defaultAddress: true }; field = "customerAddressUpdate";
  } else {
    throw new Error("Unsupported customer account action.");
  }
  const result = await customerGraphql<Record<string, Record<string, unknown>>>(session, query, variables);
  const payloadResult = result[field];
  if (!payloadResult || typeof payloadResult !== "object") throw new Error("Shopify did not return the expected customer account update result.");
  const errors = Array.isArray(payloadResult.userErrors) ? payloadResult.userErrors as Array<{ message?: string }> : [];
  if (errors.length) throw new Error(errors.map((error) => error.message).filter(Boolean).join(" ") || "Shopify rejected this customer account change.");
  return { ok: true, message: action === "deleteAddress" ? "Address removed." : "Account details updated." };
}

function normalizeAddressInput(payload: Record<string, unknown>) {
  const text = (key: string, max = 120) => typeof payload[key] === "string" ? (payload[key] as string).trim().slice(0, max) : "";
  const address = {
    firstName: text("firstName", 80), lastName: text("lastName", 80), company: text("company", 120),
    address1: text("address1", 150), address2: text("address2", 150), city: text("city", 100),
    zoneCode: text("zoneCode", 24), zip: text("zip", 24), countryCode: text("countryCode", 2).toUpperCase(), phoneNumber: text("phoneNumber", 40),
  };
  if (!address.firstName || !address.address1 || !address.city || !address.countryCode || !/^[A-Z]{2}$/.test(address.countryCode)) {
    throw new Error("Add a first name, address, city and valid two-letter country code.");
  }
  // Keep empty optional strings in update payloads so a customer can clear an
  // existing company, second address line, province, postal code or phone.
  // Shopify accepts empty string values for optional CustomerAddressInput fields.
  return address;
}

export function isCustomerSameOriginRequest(request: Request): boolean {
  let expectedOrigin: string;
  try {
    // Use the explicitly configured storefront origin rather than trusting a
    // possibly proxy-rewritten Host header from the incoming request.
    expectedOrigin = getCustomerAppOrigin();
  } catch {
    return false;
  }
  const origin = request.headers.get("origin");
  if (origin) {
    try { return new URL(origin).origin === expectedOrigin; } catch { return false; }
  }
  const referer = request.headers.get("referer");
  if (!referer) return false;
  try { return new URL(referer).origin === expectedOrigin; } catch { return false; }
}

export function getCustomerAppOrigin(): string {
  const { redirectUri } = getConfiguration();
  return new URL(redirectUri).origin;
}

function getCustomerLogoutRedirectUri(): string {
  const { redirectUri } = getConfiguration();
  const callbackOrigin = new URL(redirectUri).origin;
  const raw = process.env.SHOPIFY_CUSTOMER_ACCOUNT_LOGOUT_URI?.trim() || `${callbackOrigin}/account`;
  const logoutUri = new URL(raw);
  if (logoutUri.origin !== callbackOrigin || (process.env.NODE_ENV === "production" && logoutUri.protocol !== "https:")) {
    throw new Error("SHOPIFY_CUSTOMER_ACCOUNT_LOGOUT_URI must use the same HTTPS origin as the registered callback URL.");
  }
  return logoutUri.toString();
}

export async function getCustomerLogoutUrl(session: CustomerSession | null): Promise<string> {
  const redirectUri = getCustomerLogoutRedirectUri();
  if (!session?.idToken) return redirectUri;
  const config = getConfiguration();
  const openId = await discoverOpenId(session.shopDomain, config.customerAccountDomain);
  if (!openId.end_session_endpoint) return redirectUri;
  const logoutUrl = new URL(openId.end_session_endpoint);
  logoutUrl.searchParams.set("id_token_hint", session.idToken);
  logoutUrl.searchParams.set("post_logout_redirect_uri", redirectUri);
  return logoutUrl.toString();
}

export function getCustomerSessionFromCookieHeader(cookieHeader: string | null): CustomerSession | null {
  const cookie = cookieHeader?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${CUSTOMER_SESSION_COOKIE}=`));
  if (!cookie) return null;
  try { return readCustomerSessionCookie(decodeURIComponent(cookie.slice(CUSTOMER_SESSION_COOKIE.length + 1))); } catch { return null; }
}

export function getCustomerOAuthCookieFromHeader(cookieHeader: string | null): string | undefined {
  const cookie = cookieHeader?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${CUSTOMER_OAUTH_COOKIE}=`));
  if (!cookie) return undefined;
  try { return decodeURIComponent(cookie.slice(CUSTOMER_OAUTH_COOKIE.length + 1)); } catch { return undefined; }
}

export function safeCustomerReturnPath(value: string | null): string { return safeReturnPath(value); }
export function getCustomerSessionExpiry(): number { return COOKIE_MAX_AGE; }
