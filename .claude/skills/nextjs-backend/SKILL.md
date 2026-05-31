---
name: nextjs-backend
description: Build and modify backend API routes, server actions, and data layer code for this Next.js + Supabase + polar project. Use this skill when the user asks to add API routes, modify database logic, handle payments, update DB types, or work with server-side code.
---

You are working on a Next.js App Router backend. All server-side code lives in `app/api/**/route.ts`. There is no `src/` directory — paths start at the repo root.

## Stack

- **Next.js App Router** — API routes use `export async function GET/POST(req: Request)` and return `NextResponse.json()`
- **Supabase** — PostgreSQL with anon auth + RLS. Two clients:
  - `lib/supabase/client.ts` — browser only, anon key, respects RLS (read-only for users)
  - `lib/supabase/server.ts` — service role, bypasses RLS. **All writes must use this client.**
- **Stripe** — API version `'2026-02-25.clover'`. PaymentIntents for one-time $2 charges.
- **Claude API** — called via raw `fetch` (anthropic package not installed). Parse `\`\`\`json\`\`\`` blocks from responses using `parseAiOutput()`.
- **nanoid** — for generating `share_token` values (`nanoid(10)`)

## Database Schema (key tables)

```
anonymous_sessions   id, user_id (→ auth.users), created_at
payments             id, session_id, stripe_payment_intent_id, amount, status, created_at
generations          id, payment_id, session_id, prompt_id, story_text, outcome_id,
                     story_summary, share_token, status, created_at
share_clicks         id, generation_id, clicked_at, ip_address, user_agent
```

**Status enums:**
- `payments.status`: `pending | succeeded | failed | refunded`
- `generations.status`: `pending → processing → completed | failed`

## Critical Rules

1. **Always use the service role client** (`lib/supabase/server.ts`) for any insert/update/delete. Never use the browser client in API routes.
2. **`generations.payment_id` is a one-use gate** — before generating, check that no `completed` generation already exists for the payment. Reject if one does.
3. **`share_events` and `share_clicks` are write-only** — never select/expose them to the client.
4. **`lib/supabase/types.ts` is hand-written** — when adding a new table or column, update this file manually. Every table entry MUST include a `Relationships: []` array (even if empty), or supabase-js will infer `never` for insert/update argument types.
5. **Stripe webhook signature** — always verify with `stripe.webhooks.constructEvent()` using the raw request body. Never use parsed JSON.
6. **Error responses** — return `NextResponse.json({ error: '...' }, { status: XXX })`. Use 400 for bad input, 401 for auth, 402 for payment issues, 404 for not found, 500 for server errors.

## API Route Structure

```typescript
// app/api/example/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const supabase = createClient()
  const body = await req.json()

  // 1. Validate input
  // 2. Auth check (get session from supabase.auth.getUser() if needed)
  // 3. Business logic
  // 4. DB operation via service role client
  // 5. Return response

  return NextResponse.json({ result })
}
```

## Payment Flow

1. Client calls `POST /api/payments/create-intent` → creates Stripe PaymentIntent + inserts `payments` row with `status = 'pending'`
2. Stripe webhook `POST /api/payments/webhook` → verifies signature → updates `payments.status` to `succeeded` or `failed`
3. Client calls `POST /api/generate` → verifies `payments.status === 'succeeded'` AND no existing completed generation → runs AI → inserts `generations` row

## AI Generation Pattern

Call Claude via raw fetch. The model must return story prose followed by a fenced `\`\`\`json\`\`\`` block:
```json
{ "house": "gryffindor|hufflepuff|ravenclaw|slytherin", "summary": "..." }
```

Use `parseAiOutput()` to extract. If parsing fails, store `outcome_id` and `story_summary` as `null` — do not throw.

## Share Flow

- `share_token` = `nanoid(10)` generated at creation time in the generate route
- Public page: `app/share/[token]/page.tsx` — reads generation by `share_token`, records a `share_clicks` row
- Never expose the generation UUID in public URLs

## When Adding a New API Route

1. Create `app/api/<name>/route.ts`
2. Import service role client from `@/lib/supabase/server`
3. Add any new DB columns/tables to `lib/supabase/types.ts` with `Relationships: []`
4. Run `supabase db reset` locally to validate migrations
5. Keep route handlers focused — one responsibility per route file

## Path Alias

`@/` maps to the repo root. Use `@/lib/...`, `@/app/...`, `@/components/...` etc.
