# Customer Account Templates & Shopify Authentication

## Included

- `/account` customer-facing account page, using the published `customer_account` template when one exists and a built-in fallback otherwise.
- `/theme-builder/customer-account/default` visual template editor.
- Shopify Customer Account API OAuth sign-in and sign-out routes.
- Customer profile display and first/last-name update.
- Recent order history and Shopify-hosted order status links.
- Saved address list, create, edit, delete and set-default actions.
- Account template widgets: `AccountWelcome`, `AccountProfile`, `AccountOrderHistory`, `AccountAddressBook`.

## Database migration

If `DATABASE_URL` is configured, run the storefront-template migration command once after extracting this release. It applies the Customer Account type constraint along with the earlier storefront template migrations. The follow-up type constraints are monotonic and safe to replay; existing Product, Collection, Blog, Article, Search and Cart template records are retained. Local `.data` storage does not require a database migration.

```powershell
npm run db:migrate:storefront-templates
```

## Shopify setup required

1. Enable New Customer Accounts for the Shopify store.
2. Add/configure the Shopify Headless sales channel for the storefront.
3. From the Headless channel's customer account settings, copy the Customer Account API client ID. Do not use a Storefront API token or Admin API token as this client ID.
4. Configure the exact redirect URI in Shopify: `https://YOUR_PUBLIC_DOMAIN/api/customer/auth/callback`.
5. Configure the post-logout redirect URI: `https://YOUR_PUBLIC_DOMAIN/account`.
6. Set the environment variables below on the Next.js server and restart it.
7. Configure required Customer Account API data access scopes in Shopify: `customer_read_customers`, `customer_read_orders`, and `customer_write_customers` for profile/address mutations. Request protected customer data access for the fields your app needs. Customer names, emails, phones and addresses are Level 2 Protected Customer Data for public apps.

```env
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID=your-headless-customer-account-client-id
# Optional: hostname only if Shopify Customer Account API discovery uses your custom accounts domain.
SHOPIFY_CUSTOMER_ACCOUNT_DOMAIN=
SHOPIFY_CUSTOMER_ACCOUNT_REDIRECT_URI=https://your-public-domain.example/api/customer/auth/callback
SHOPIFY_CUSTOMER_ACCOUNT_LOGOUT_URI=https://your-public-domain.example/account
CUSTOMER_ACCOUNT_SESSION_SECRET=your-own-random-secret-at-least-32-characters
SHOPIFY_CUSTOMER_ACCOUNT_SCOPES=openid email customer-account-api:full
```

`CUSTOMER_ACCOUNT_SESSION_SECRET` must be a dedicated, random secret of at least 32 characters. It is used to encrypt the HTTP-only customer session cookie. Do not reuse the Shopify token or the editor password.

## Local development

Shopify Customer Account API redirects require a public HTTPS URL; `http://localhost:3000` is not accepted as the OAuth callback. Use a trusted HTTPS tunnel (for example, ngrok) that forwards to port 3000. Register the exact tunnel callback and logout URLs in the Shopify Headless channel and set the same values in `.env.local`. If the public tunnel URL changes, update both Shopify and `.env.local`.

## Security behavior

- OAuth Authorization Code flow with PKCE S256.
- Random state and nonce; state cookie is encrypted and expires after 10 minutes.
- ID token signature, issuer, audience, nonce and expiry validation using Shopify's discovered JWKS.
- Discovery endpoints are fetched server-side and only HTTPS Shopify endpoints are accepted. If the store uses a custom customer accounts domain, that exact host must be configured in `SHOPIFY_CUSTOMER_ACCOUNT_DOMAIN`; arbitrary discovered hosts are rejected.
- Session tokens are encrypted using AES-256-GCM and stored in an `HttpOnly`, `SameSite=Lax` cookie; `Secure` is enabled in production.
- Customer tokens remain server-side and are never passed into the client component tree.
- Account API GET/POST responses are `no-store`; mutations require same-origin requests.
- Account pages are dynamic and `noindex`.

## Routes

- Customer-facing account: `/account`
- Sign-in start: `GET /api/customer/auth/login?returnTo=%2Faccount`
- OAuth callback: `GET /api/customer/auth/callback`
- Account data: `GET /api/customer/account`
- Profile/address mutation: `POST /api/customer/account`
- Sign-out: `POST /api/customer/logout`
- Editor: `/theme-builder/customer-account/default`

## Important limitations

- This release uses the project's configured single Shopify store. It is not yet a multi-tenant OAuth connection manager.
- It expects the Headless Customer Account API client to return refresh tokens. Shopify only returns refresh tokens for supported shop-configured customer account clients; verify this in the Headless channel setup.
- Customer Account API behavior cannot be fully verified until a real Shopify store, registered HTTPS callback and appropriate customer data access are configured.
- Profile editing currently updates first and last name. Email/phone identity changes are not offered.
- Orders show the latest 10 orders. Pagination and order detail template design are future work.
- Addresses show up to 20 saved addresses.
- The Customer Account API endpoint allowlist supports Shopify-owned domains by default and an explicitly configured custom customer accounts hostname. Other custom endpoint arrangements need additional configuration support.
