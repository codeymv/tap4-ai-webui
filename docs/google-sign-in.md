# Google sign-in

Google sign-in is used for **tool submission accounts**. Users sign in with Google on `/sign-in` (or from `/submit`)
using either Google One Tap or the standard OAuth redirect, then submit tools from `/submit` and view their own
submissions on `/account`. Only English copy is used, matching the active `en` locale.

The manual crawler review console (`/admin/crawl`, `/api/crawl/review/*`, `REVIEW_AUTH_KEY`) has been removed; signing
in never grants admin or crawler privileges.

## Cloudflare configuration

1. Apply the new migration (existing `0001..0004` are untouched):
   ```bash
   pnpm db:migrate:local
   # After review:
   pnpm db:migrate:remote
   ```
2. Create a Google OAuth 2.0 Web application client in Google Cloud Console and add the authorized redirect URI:
   `https://<your-domain>/api/auth/google/callback`. Add your production origin to **Authorized JavaScript origins** for
   Google One Tap.
3. Set Worker secrets (never commit their values or put them in `NEXT_PUBLIC_*` variables):
   ```bash
   pnpm wrangler secret put GOOGLE_CLIENT_ID
   pnpm wrangler secret put GOOGLE_CLIENT_SECRET
   pnpm wrangler secret put AUTH_SECRET
   ```
   `AUTH_SECRET` must be a random string of at least 32 characters. It HMACs Google subjects, session tokens, one-time
   OAuth challenges, and nonces.
4. Set `NEXT_PUBLIC_SITE_URL` in `wrangler.jsonc` to the HTTPS site origin. Google OAuth and One Tap require HTTPS
   (loopback HTTP is allowed for local development).

`GOOGLE_CLIENT_ID` is a public OAuth identifier and is passed to the client component for Google Identity Services;
`GOOGLE_CLIENT_SECRET` and `AUTH_SECRET` are read only from `getCloudflareContext().env` on the server and never enter
the client bundle.

## Flow and security model

- **Standard OAuth (`/api/auth/google/start` → `/api/auth/google/callback`)**: Authorization Code + PKCE S256, random
  `state`, deterministic `nonce = HMAC(AUTH_SECRET, "nonce:" + code_verifier)`, and a single-use D1 challenge bound to
  the `__Host-getaitools_signin` HttpOnly/SameSite=Lax cookie. Expired challenges are purged; IP-based rate limiting
  caps starts.
- **Google One Tap (`/api/auth/google/one-tap/start` → `/finish`)**: GIS returns a credential with the server-issued
  `nonce`; the challenge is single-use and bound to the `__Host-getaitools_one_tap` HttpOnly/SameSite=Strict cookie. One
  Tap auto-select is disabled and cleared on sign-out.
- **ID token verification (`lib/auth/oidc.ts`)**: Web Crypto RS256 signature check against Google's JWKS cache
  (Cache-Control TTL plus one forced refresh on `kid` rotation), strict `iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, and
  `email_verified` checks.
- **Accounts (`migrations/0005_auth.sql`)**: `auth_users.subject_hash = HMAC(AUTH_SECRET, "google:" + sub)` is unique.
  Users are never merged by email. `auth_sessions` stores HMAC-hashed session tokens with a 30-day expiry; the
  `__Host-getaitools_session` cookie is HttpOnly, Secure (on HTTPS), SameSite=Strict, and Path=/.
- **Submissions**: `/api/submit` requires a valid session and its `Origin` must match the site origin. The verified
  Google email is authoritative and `submit.user_id` links the row to the account. `/account` and `listUserSubmissions`
  filter strictly by the authenticated `user_id`.

## Local development

Set the three secrets plus `NEXT_PUBLIC_SITE_URL=http://localhost:3000` in `.dev.vars` (gitignored) when using
`wrangler dev`, and register `http://localhost:3000` as an authorized origin/redirect URI for the Google client. Run
`pnpm test`, `pnpm lint`, and `pnpm cf:build` before deploying.
