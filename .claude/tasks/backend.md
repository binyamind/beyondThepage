# Backend Tasks

## Phase 1: API Completeness

### TASK-B1: Fix payment webhook handler for Polar migration
**Assignee Role:** Backend Developer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** None

**Description:**
The `POST /api/payments/webhook` route currently references a Stripe webhook but the codebase is using Polar for payments (see `app/api/payments/create/route.ts` with `getPolar()`). The webhook handler must be updated to process Polar webhook events correctly and update payment status in the database.

**Acceptance Criteria:**
- [ ] Webhook verifies Polar signature correctly (using Polar's webhook signing method)
- [ ] Webhook updates `payments` table `status` from `pending` → `succeeded` or `failed` based on Polar event type
- [ ] Webhook handles idempotency (same event processed multiple times should not corrupt data)
- [ ] Error responses are logged but don't fail the webhook (Polar retries)

**Technical Notes:**
- File: `app/api/payments/webhook/route.ts`
- Use service role client (`lib/supabase/server.ts`) for writes
- Polar webhook types to handle: `checkout.completed`, `checkout.refunded` (confirm exact Polar types)
- Update only the row matching `provider = 'polar'` and `provider_payment_id = event.checkout.id`
- Reference `app/api/payments/create/route.ts` for how Polar is initialized

---

### TASK-B2: Implement payment confirmation route
**Assignee Role:** Backend Developer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-B1

**Description:**
The `POST /api/payments/confirm` route needs to check payment status from Polar and return whether it's ready for generation. This is called by the frontend before calling `/api/generate` to ensure the user has actually paid.

**Acceptance Criteria:**
- [ ] Route accepts `paymentId` and `sessionId`
- [ ] Route verifies payment exists and belongs to session
- [ ] Route returns `{ status: 'pending' | 'succeeded' | 'failed', message?: string }`
- [ ] Route polls Polar API if payment status is `pending` (caches result briefly)
- [ ] Returns 404 if payment not found

**Technical Notes:**
- File: `app/api/payments/confirm/route.ts`
- Use service role client for DB lookups
- If status is `pending`, optionally call Polar API to fetch fresh status
- Don't block if Polar API call fails — return `pending` and let frontend retry

---

### TASK-B3: Implement session creation route
**Assignee Role:** Backend Developer
**Priority:** P1-High
**Estimated Effort:** S (2-4h)
**Dependencies:** None

**Description:**
The `POST /api/sessions/create` route must create an anonymous session in the database linked to the current Supabase anonymous auth user.

**Acceptance Criteria:**
- [ ] Route verifies user is authenticated (via anon key auth header)
- [ ] Route upserts row in `anonymous_sessions` matching auth user ID
- [ ] Route returns `{ sessionId: string }`
- [ ] Returns 401 if user not authenticated

**Technical Notes:**
- File: `app/api/sessions/create/route.ts`
- Use `lib/supabase/server.ts` (service role) to upsert `anonymous_sessions`
- User ID comes from `request.auth.user.id` (if using Supabase auth context)
- Table schema: `anonymous_sessions(id, user_id, created_at)`

---

### TASK-B4: Implement share event tracking route
**Assignee Role:** Backend Developer
**Priority:** P2-Medium
**Estimated Effort:** M (4-8h)
**Dependencies:** None

**Description:**
Create an optional analytics endpoint `POST /api/share/events` to track share actions (when user clicks a social share button). This is fire-and-forget from the frontend.

**Acceptance Criteria:**
- [ ] Route accepts `generationId`, `platform` (twitter|facebook|instagram|whatsapp), and optional `utm_params`
- [ ] Route inserts row into `share_events` table
- [ ] Route returns 200 immediately (doesn't block)
- [ ] Handles duplicates gracefully (same action sent twice doesn't error)

**Technical Notes:**
- File: Create `app/api/share/events/route.ts`
- Use service role client
- Table: `share_events(id, generation_id, platform, utm_params, created_at)`
- No RLS needed — write-only from API
- See `app/share/[token]/page.tsx` for similar tracking pattern in `recordShareClick`

---

## Phase 2: Analytics & Metrics

### TASK-B5: Create analytics query helper
**Assignee Role:** Backend Developer
**Priority:** P3-Low
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-B4

**Description:**
Build a utility module to query aggregated metrics: generation counts, total revenue, share engagement by platform, top prompts.

**Acceptance Criteria:**
- [ ] Module exports functions: `getGenerationStats()`, `getShareStats()`, `getRevenueStats()`
- [ ] Each function accepts date range filters
- [ ] Functions return structured data (counts, totals, breakdowns)
- [ ] Functions are tested with sample data

**Technical Notes:**
- File: Create `lib/analytics.ts`
- Use service role client
- Query `generations`, `share_clicks`, `share_events`, `payments` tables
- Keep queries simple (no complex aggregations — use SQL for speed if needed)
- Export as async functions for use in API routes or server components

