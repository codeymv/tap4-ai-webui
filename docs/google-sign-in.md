# Google sign-in

Google sign-in is used for **tool submission accounts**. Users sign in with Google on `/sign-in` (or from `/submit`)
using either Google One Tap or the standard OAuth redirect, then submit tools from `/submit` and view their own
submissions on `/dashboard`. Only English copy is used, matching the active `en` locale.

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
  `nonce`; the challenge is single-use and bound to the `__Host-getaitools_one_tap` HttpOnly/SameSite=Strict cookie.
  Both OAuth and One Tap starts share the same IP-based rate limiting (30 starts per 15-minute window per flow).
  One Tap auto-select is disabled and cleared on sign-out.
- **ID token verification (`lib/auth/oidc.ts`)**: Web Crypto RS256 signature check against Google's JWKS cache
  (Cache-Control TTL plus one forced refresh on `kid` rotation), strict `iss`, `aud`, `azp`, `exp`, `iat`, `nonce`, and
  `email_verified` checks.
- **Accounts (`migrations/0005_auth.sql`)**: `auth_users.subject_hash = HMAC(AUTH_SECRET, "google:" + sub)` is unique.
  Users are never merged by email. `auth_sessions` stores HMAC-hashed session tokens with a 30-day expiry; the
  `__Host-getaitools_session` cookie is HttpOnly, Secure (on HTTPS), SameSite=Strict, and Path=/.
- **Submissions**: `/api/submit` requires a valid session and its `Origin` must match the site origin. The verified
  Google email is authoritative and `submit.user_id` links the row to the account. `/dashboard` and `listUserSubmissions`
  filter strictly by the authenticated `user_id`.

## Legacy `review` candidates before cutover

`migrations/0005_auth.sql` intentionally does not modify crawler data. The removed review console was previously the
only consumer of `crawler_candidate.status = 'review'`, so any existing rows in that state would otherwise stay stuck
forever, leaving their linked `submit` rows at `status = 0` (Pending) in the new `/dashboard` page. **Resolve legacy
`review` rows before or immediately after cutover** (back up D1 first, then run against the production DB with
`pnpm wrangler d1 execute getaitools --remote --file <file.sql>`):

**Option A — requeue eligible rows for the external crawler worker (recommended):**

```sql
PRAGMA foreign_keys = ON;

-- Rows without a manual-review failure marker are reclaimed by the worker and re-published.
UPDATE crawler_candidate
SET status = 'pending', attempt_count = 0, error_message = NULL,
    locked_at = NULL, next_retry_at = NULL, worker_lease_hash = NULL,
    worker_lease_expires_at = NULL,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status = 'review'
  AND NOT EXISTS (
    SELECT 1 FROM submission_review_failure f
    WHERE f.submission_id = crawler_candidate.source_item_id
  );

-- Rows previously flagged for manual review are rejected and their submissions are closed.
UPDATE crawler_candidate
SET status = 'rejected', worker_lease_hash = NULL, worker_lease_expires_at = NULL,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status = 'review';

UPDATE submit SET status = 2
WHERE status = 0 AND id IN (
  SELECT source_item_id FROM crawler_candidate
  WHERE status = 'rejected' AND source = 'submission' AND source_item_id IS NOT NULL
);
```

**Option B — discard all legacy `review` rows** (skip the first `UPDATE` above and run only the two `rejected` statements).

Verify no rows remain with `SELECT COUNT(*) FROM crawler_candidate WHERE status = 'review'`. Pending `submit` rows that
never produced a candidate remain claimable by `/api/cron/discover` and are unaffected.

## Local development

Set the three secrets plus `NEXT_PUBLIC_SITE_URL=http://localhost:3000` in `.dev.vars` (gitignored) when using
`wrangler dev`, and register `http://localhost:3000` as an authorized origin/redirect URI for the Google client. Run
`pnpm test`, `pnpm lint`, and `pnpm cf:build` before deploying.
