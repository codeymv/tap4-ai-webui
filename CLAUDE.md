# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is **Get AI Tools** - an open-source AI Tools Directory built with Next.js 14 (App Router). It's an AI navigation
and discovery platform that allows users to discover, submit, and explore AI tools. The project features multi-language
support, SEO optimization, and connects to a crawler system for automatic content collection.

## Development Commands

### Package Manager

- **Primary**: pnpm (>=8.0.0) - use `pnpm` for all commands
- **Node**: >=20.0.0 (specified in `.nvmrc`)

### Common Development Tasks

```bash
# Install dependencies
pnpm i

# Development server
pnpm dev

# Production build
pnpm build

# Start production server
pnpm start

# Lint code
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code with Prettier
pnpm prettier
```

### Code Quality Tools

- **ESLint**: Airbnb config with TypeScript support
- **Prettier**: With import sorting and Tailwind CSS plugin
- **Husky**: Pre-commit hooks for lint-staged

## Architecture

### Core Structure

```
app/[locale]/          # Internationalized routes with dynamic locale
├── (with-footer)/     # Route groups for layout organization
├── layout.tsx         # Root layout with i18n provider
└── page.tsx          # Homepage

components/           # Reusable React components
├── ui/               # shadcn/ui component library
├── home/             # Homepage components
├── auth/             # Authentication components
└── [feature]/        # Feature-specific components

lib/                  # Utilities and constants
├── constants.ts      # Application constants
├── utils.ts          # Utility functions (cn for className merging)
└── utils/            # Additional utilities

db/                   # D1 binding, queries, and row types
migrations/           # Wrangler D1 migrations

messages/             # Internationalization JSON files (9 languages)
```

### Key Technical Stack

- **Framework**: Next.js 14 with App Router (React Server Components)
- **UI**: shadcn/ui + Tailwind CSS
- **Runtime**: OpenNext on Cloudflare Workers
- **Database**: Cloudflare D1
- **i18n**: next-intl with middleware-based routing
- **Forms**: react-hook-form + zod validation
- **Notifications**: sonner (toasts)
- **Markdown**: react-markdown
- **Theming**: next-themes

### Internationalization Architecture

- Uses `[locale]` dynamic segment in App Router (e.g., `/en`, `/zh-CN`)
- Middleware (`/middlewares/`) handles locale detection and routing
- Translation files in `/messages/` directory (9 languages)
- SEO optimized with locale-specific sitemaps

### Database Integration

- **Cloudflare D1**: SQLite-compatible serverless database bound as `DB`
- **Tables**: `web_navigation` (AI tools), `navigation_category` (categories), `submit` (user submissions, linked via
  `user_id`), `crawler_candidate`, and `auth_users` / `auth_oauth_requests` / `auth_sessions` / `auth_login_rate`
- **Migrations**: Located in `/migrations/` (`0005_auth.sql` adds Google sign-in)
- **Queries**: Configured in `/db/d1.ts`, `/db/queries.ts`, and `/lib/auth/db.ts`

### Google Sign-In

- `/sign-in` offers both Google One Tap and the standard OAuth redirect; `/dashboard` lists only the signed-in user's submissions (`/account` redirects there).
- `/api/auth/google/start`, `/api/auth/google/callback`, `/api/auth/google/one-tap/{start,finish}`, and `/api/auth/signout`
  implement PKCE S256, one-time state/nonce challenges bound to HttpOnly cookies, Origin checks, IP rate limiting, and
  Web Crypto RS256 ID token verification (`lib/auth/oidc.ts`).
- Accounts are keyed by an HMAC of the Google `sub`; email addresses never merge accounts. Sign-in grants no admin rights.
- See `docs/google-sign-in.md` for Cloudflare secret setup.

## Environment Variables

Required environment variables (see `.env.example`):

```bash
# Site configuration
NEXT_PUBLIC_SITE_URL="https://your-domain.com"

# Google sign-in (Worker secrets; see docs/google-sign-in.md)
GOOGLE_CLIENT_ID="your-google-oauth-client-id"
GOOGLE_CLIENT_SECRET="replace-with-google-client-secret"
AUTH_SECRET="replace-with-a-random-secret-of-at-least-32-chars"

# Cloudflare D1 is provided by the DB binding in wrangler.jsonc

# Built-in crawler and discovery
CRON_SECRET="cron-auth-key"
GITHUB_TOKEN="optional-github-token"
DISCOVERY_GITHUB_TOPICS="ai,llm,generative-ai"
CRAWL_BATCH_SIZE="5"
CRAWL_CONCURRENCY="2"
CRAWL_REQUEST_TIMEOUT_MS="7000"

# Authentication keys
CRON_AUTH_KEY="cron-auth-key"
CRAWLER_WORKER_KEY="crawler-worker-key"

# Analytics and contact
GOOGLE_TRACKING_ID="G-XXXXXXX"
GOOGLE_ADSENSE_URL="https://adsense-url"
# Optional; defaults to zxidev2upb when unset
CLARITY_PROJECT_ID="zxidev2upb"
CONTACT_US_EMAIL="contact@email.com"
```

## Code Style Guidelines

### ESLint Configuration

- Extends: `next/core-web-vitals`, `prettier`, `airbnb`, `airbnb-typescript`
- JSX quotes: Single quotes preferred (`jsx-quotes: ["error", "prefer-single"]`)
- React in JSX scope: Disabled (Next.js doesn't require React import)

### Prettier Configuration

- Single quotes for JS/JSX/TS
- 120 character print width
- Import sorting with `@ianvs/prettier-plugin-sort-imports`
- Tailwind CSS class sorting with `prettier-plugin-tailwindcss`
- Import order: React → Next.js → Built-ins → Third-party → Internal

### Component Patterns

- Use shadcn/ui components from `/components/ui/` as base
- Class name merging: Use `cn()` utility from `lib/utils.ts`
- Server Components: Default to React Server Components where possible
- Client Components: Use `"use client"` directive only when necessary

## Database Operations

### Common Database Tasks

1. **Initialize database**: Run `pnpm db:migrate:local` (or the reviewed remote equivalent)
2. **Add AI tools**: Review built-in crawler candidates or manually insert into `web_navigation`
3. **Update content**: Modify `web_navigation` with proper Markdown formatting
4. **Manage categories**: Use `navigation_category` for tool categorization

### Built-in crawler

- `/api/cron/discover` discovers candidates; `/api/cron/process` consumes bounded waves within a time budget
- Sources are user submissions, Show HN, and GitHub topics
- The external crawler worker claims and publishes candidates through `/api/crawl/worker/*`; manual review is disabled

## Deployment

### Cloudflare deployment

- Build with `pnpm cf:build` and deploy with `pnpm cf:deploy`
- D1 and R2 bindings plus the daily cron are configured in `wrangler.jsonc`
- Follow `docs/cloudflare-d1-migration.md` before any production cutover

### Build Considerations

- Internationalization requires locale-specific builds
- Sitemap generation: Dynamic with locale support
- Image optimization: Next.js Image component with remote patterns configured

## Important Notes

1. **Node Version**: Must use Node >=20.0.0 (check `.nvmrc`)
2. **Package Manager**: Use pnpm exclusively (yarn/npm disabled in `package.json`)
3. **Database**: Cloudflare D1 binding `DB` is required
4. **Crawler**: Apply D1 migrations and configure Cron/worker keys before enabling Cron
5. **Google sign-in**: Apply `0005_auth.sql` and configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET` as Worker secrets
6. **Internationalization**: English copy only; middleware strips retired locale prefixes
6. **SEO**: Dynamic sitemaps, robots.txt, and meta tags are implemented

## File References

- **Internationalization config**: `i18n.ts`
- **Next.js config**: `next.config.mjs`
- **Tailwind config**: `tailwind.config.ts`
- **shadcn/ui config**: `components.json`
- **TypeScript config**: `tsconfig.json`
- **Database migration**: `migrations/0001_initial.sql` and `docs/cloudflare-d1-migration.md`
