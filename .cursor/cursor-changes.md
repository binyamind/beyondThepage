# Cursor Changes Log

Changes made to complete the Beyond the Page application frontend and connect the existing backend infrastructure.

---

## Payment Provider: Polar (replaced Stripe)

The application uses [Polar](https://polar.sh) for payment processing instead of Stripe. Polar provides an embedded checkout overlay that keeps users on the page during payment.

### Polar flow

1. User clicks "Generate My Story — $2.00"
2. `POST /api/payments/create` creates a Polar checkout session and inserts a `payments` row as `pending`
3. Polar's embedded checkout overlay opens on the page (dark theme)
4. User pays inside the overlay
5. On the `success` event, the overlay closes and the app calls `/api/payments/confirm` to sync the DB, then calls `/api/generate`
6. Polar webhook (`checkout.updated`) also updates the payment status for reliability

### Required Polar setup

1. Create a Polar organization and a $2.00 one-time product
2. Copy the Product ID → `POLAR_PRODUCT_ID` env var
3. Create an Organization Access Token → `POLAR_ACCESS_TOKEN` env var
4. Add a webhook endpoint pointing to `{APP_URL}/api/payments/webhook` with `checkout.updated` events → `POLAR_WEBHOOK_SECRET` env var
5. Set `POLAR_SERVER=sandbox` for testing, `production` for live

---

## New Files

### API Routes

| File | Purpose |
|---|---|
| `app/api/sessions/create/route.ts` | `POST` — Upserts an `anonymous_sessions` row for a given Supabase user ID. Called on first visit after `signInAnonymously()`. |
| `app/api/payments/create/route.ts` | `POST` — Creates a Polar checkout session and inserts a `payments` row with status `pending`. Returns `paymentId` + `checkoutUrl`. |
| `app/api/payments/confirm/route.ts` | `POST` — Retrieves the checkout from Polar API, verifies its status, and syncs the DB row to `succeeded` if confirmed. |
| `app/api/share/track/route.ts` | `POST` — Records a `share_events` row (fire-and-forget) when a user clicks a social share button. Uses service role (write-only table). |

### Client Components

| File | Purpose |
|---|---|
| `components/AppFlow.tsx` | Main client component orchestrating the entire user flow: prompt selection → Polar checkout → generation → result display. Opens Polar embedded checkout programmatically via `@polar-sh/checkout/embed`. |
| `components/ShareButtons.tsx` | Reusable social share buttons (Twitter/X, Facebook, WhatsApp, Copy Link). Tracks share events via `/api/share/track`. Used on both the result screen and `/share/[token]`. |

### Lib

| File | Purpose |
|---|---|
| `lib/polar.ts` | `getPolar()` factory — lazily creates a `Polar` SDK client with access token and server environment from env vars. |
| `lib/hooks/useSession.ts` | `useSession()` hook that handles anonymous authentication on first visit. Calls `supabase.auth.signInAnonymously()` then upserts the app-level session via `/api/sessions/create`. |

### Configuration

| File | Purpose |
|---|---|
| `.env.local.example` | Documents all required environment variables: Supabase, Polar, Anthropic, and `NEXT_PUBLIC_APP_URL`. |

---

## Modified Files

### `app/page.tsx`
- Replaced the default Next.js starter page with a Server Component that fetches the Harry Potter universe, prompts, and outcomes from Supabase, then renders `<AppFlow>`.
- Added `export const dynamic = 'force-dynamic'` since the page depends on runtime data.

### `app/layout.tsx`
- Updated metadata (title, description, OpenGraph, Twitter card) for app branding.
- Added `className="dark"` to `<html>` and dark background classes to `<body>`.

### `app/globals.css`
- Removed light/dark media query split — app is always dark themed.
- Set `--background` to gray-950 (`#030712`).
- Added custom scrollbar styling.

### `app/api/generate/route.ts`
- Added `storyFull: parsed.storyFull` to the JSON response so the client can display the full story without a second fetch.

### `app/api/payments/webhook/route.ts`
- Completely rewritten to use Polar's `@polar-sh/nextjs` `Webhooks` helper instead of Stripe webhook verification.
- Handles `checkout.updated` events to sync payment status (`succeeded` / `failed`).

### `app/share/[token]/page.tsx`
- Imported and added `<ShareButtons>` between the story content and the CTA.
- Replaced `<a href="/">` with `<Link href="/">` to fix Next.js lint rule.

### `package.json`
- Removed: `stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`
- Added: `@polar-sh/sdk`, `@polar-sh/nextjs`, `@polar-sh/checkout`

---

## Deleted Files

| File | Reason |
|---|---|
| `components/CheckoutForm.tsx` | No longer needed — Polar uses an embedded checkout overlay opened programmatically, rather than inline Stripe Elements. |

---

## User Flow (Complete)

1. **Visit `/`** → Anonymous auth fires automatically (`useSession` hook)
2. **Select prompt** → Choose from 6 pre-configured prompts or write a custom scenario; optionally add a personal twist
3. **Click "Generate My Story — $2.00"** → Polar checkout session created → embedded checkout overlay opens
4. **Pay $2.00** → Polar processes payment → `success` event fires → overlay closes
5. **Generate story** → `/api/payments/confirm` syncs DB → `POST /api/generate` calls Claude, parses house + summary
6. **View result** → House banner, summary blockquote, full story, social share buttons
7. **Share or regenerate** → Share to Twitter/X, Facebook, WhatsApp, or copy link; "Generate Another" resets the flow

---

## Build & Lint

- `npm run build` — passes clean (all routes dynamic where needed)
- `npm run lint` — 0 errors, 0 warnings
