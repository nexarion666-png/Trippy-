# Trippy

Trippy is an X-connected rewards and quest platform built with Next.js, TypeScript and Supabase.

## Development status

- Phase 2 public website: complete.
- Phase 3 authentication foundation: X OAuth 2.0 / PKCE routes, signed HTTP-only sessions, encrypted provider-token storage, unique X identity constraint, session inspection, logout and account deletion endpoints are implemented.
- X sign-in is not live until the X Developer app and Supabase project are configured and the SQL migration is applied.
- Account confirmation, onboarding, reward ledger, referrals and admin permissions are separate upcoming phases.

## Local development

1. Use Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure the secrets.
4. Apply `supabase/migrations/202612080001_trippy_profiles.sql` in the Supabase SQL editor.
5. Run `npm run dev`.

Never commit real API keys, OAuth secrets, database service-role keys, encryption keys or user tokens.

## X OAuth callback

Register the exact callback URL `https://YOUR_DOMAIN/api/auth/x/callback` in the X Developer Portal. For local development, register the matching localhost callback separately if your X app configuration supports it.

The OAuth flow requests `users.read`, `tweet.read` and `offline.access`. Provider tokens are encrypted before they are written to Supabase. The browser receives only a signed, HTTP-only application session cookie.

## Cloudflare deployment

This repository is connected to the Trippy Cloudflare Worker through Git integration. Push a commit to the production branch to trigger a fresh build and deployment. After changing Worker environment variables or secrets in the Cloudflare dashboard, verify the active deployment version and test the production application; do not assume a settings save has rebuilt the Worker.
