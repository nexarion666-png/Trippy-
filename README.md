# Trippy

Trippy is an X-connected rewards and quest platform. This repository contains the web application foundation.

## Planned stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase (database and server-side services)
- X OAuth 2.0 (PKCE)

## Development status

The initial public website and application scaffold are being built. Authentication, account verification, X API integrations, reward accounting, quest verification, and production deployment require configured provider credentials and security review before they can be enabled.

## Local development

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the required values when integrating Supabase and X OAuth.
4. Run `npm run dev`.

Never commit real API keys, OAuth secrets, database service-role keys, or user tokens.