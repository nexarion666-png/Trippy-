# Trippy

Trippy is an X-connected rewards and quest platform built with Next.js, TypeScript and Supabase.

## Development status

- Public website and dashboard foundation: implemented.
- X OAuth 2.0 / PKCE authentication: implemented with signed HTTP-only sessions and encrypted provider-token storage.
- X reputation snapshot: implemented; the score is capped at 1,000 points.
- Onboarding: five required tasks with an explicit user confirmation for each task, followed by account confirmation.
- Snapshot rewards: the one-time X snapshot reward is credited to the user's main USDT and TRIPPY balances after onboarding is confirmed. The ledger uses an idempotency key to prevent duplicate credits.
- Rewards and quests: available in separate dashboard sections; reward and quest actions require completed onboarding.
- Referrals, admin control centre and full production end-to-end validation remain future work.

## Reward conversion

The current configured proposal is 1 score point = 0.10 USDT and 50 TRIPPY, up to 1,000 points. Confirm reward-pool funding and token supply before public launch.

## Local development

1. Use Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure the secrets.
4. Apply the Supabase migrations in `supabase/migrations` in filename order.
5. Run `npm run dev`.

Never commit real API keys, OAuth secrets, database service-role keys, encryption keys or user tokens.

## X OAuth callback

Register the exact callback URL `https://YOUR_DOMAIN/api/auth/x/callback` in the X Developer Portal. For local development, register the matching localhost callback separately if your X app configuration supports it.

The OAuth flow requests `users.read`, `tweet.read` and `offline.access`. Provider tokens are encrypted before they are written to Supabase. The browser receives only a signed, HTTP-only application session cookie.

## Cloudflare deployment

This repository is connected to the Trippy Cloudflare Worker through Git integration. A commit pushed to the production branch should trigger a fresh build and deployment. After changing Worker environment variables or secrets in the Cloudflare dashboard, verify the active deployment version and test the production application; do not assume a settings save has rebuilt the Worker.
