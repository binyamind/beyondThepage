# QA & Testing Tasks

## Phase 1: Feature Validation

### TASK-Q1: Test anonymous auth flow
**Assignee Role:** QA Engineer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-F2, TASK-B3

**Description:**
Verify that anonymous authentication works correctly: user can visit the site, get assigned an anon session, and proceed through the generation flow without creating an account.

**Acceptance Criteria:**
- [ ] New visitor automatically gets anonymous auth session
- [ ] Supabase `anonymous_sessions` row is created with correct `user_id`
- [ ] User can select prompts and submit generation without logging in
- [ ] Session persists across page refreshes (same session ID used)
- [ ] Can generate multiple stories from same session
- [ ] Payment is tied to session ID correctly

**Test Cases:**
1. Visit homepage → check browser console / network for anon auth call
2. Open DevTools → Supabase client should show authenticated user
3. Go through full generation flow → verify DB row created for session
4. Refresh page → session ID should remain the same
5. Generate two stories → both should have same `session_id`

**Technical Notes:**
- Test in dev environment with local Supabase
- Check `anonymous_sessions` table in Supabase UI
- Verify RLS policies allow anon user to read required tables

---

### TASK-Q2: Test prompt selection and custom twist
**Assignee Role:** QA Engineer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-F3, TASK-F2

**Description:**
Validate that prompt selection works: pre-configured prompts load and display correctly, custom twist input accepts and validates user input, and only one mode is active at a time.

**Acceptance Criteria:**
- [ ] Pre-configured prompts display with correct title and body preview
- [ ] Clicking a prompt highlights it (visual feedback)
- [ ] Custom twist toggle reveals textarea
- [ ] Custom twist textarea accepts input up to character limit
- [ ] Toggling between pre-configured and custom mode is seamless
- [ ] Cannot select both a pre-configured prompt and custom twist simultaneously
- [ ] Empty/invalid selections disable Generate button

**Test Cases:**
1. Load homepage → verify 6 prompts appear (from seed data)
2. Click each prompt → verify selection highlight
3. Click "Write your own twist" → verify textarea appears
4. Click back to prompts → verify textarea hides
5. Type in custom twist → verify character count displays
6. Leave both empty → Generate button should be disabled
7. Select prompt → Generate button enabled
8. Clear prompt selection → Generate button disabled

**Technical Notes:**
- Prompts loaded from `pre_configured_prompts` table (query in `app/page.tsx`)
- Character limit: ~200 chars recommended (set in UI and validate on backend)

---

### TASK-Q3: Test payment flow (Polar integration)
**Assignee Role:** QA Engineer
**Priority:** P1-High
**Estimated Effort:** L (1-2d)
**Dependencies:** TASK-B1, TASK-B2, TASK-F4

**Description:**
Validate Polar payment integration: checkout creation, embed display, completion callback, and confirmation status flow.

**Acceptance Criteria:**
- [ ] Clicking Generate button creates Polar checkout via `/api/payments/create`
- [ ] Checkout appears as embed/modal on screen
- [ ] Can close checkout (returns to prompt selection)
- [ ] After "payment" (use Polar test mode), modal closes automatically
- [ ] App calls `/api/payments/confirm` and receives success status
- [ ] Payment row created in `payments` table with `status = 'pending'`
- [ ] After webhook/confirmation, payment status is `succeeded`
- [ ] Failed payments show error and allow retry

**Test Cases:**
1. Enter checkout flow → verify Polar embed loads
2. Close embed → should return to prompt selection
3. In Polar test mode, complete payment → verify callback fires
4. Check `payments` table → row should exist with correct session_id
5. Verify `/api/payments/confirm` returns `status: 'succeeded'`
6. (Advanced) Simulate failed payment → verify error message
7. Retry after failure → new checkout created, can complete

**Technical Notes:**
- Use Polar test cards (see Polar docs)
- `POLAR_PRODUCT_ID` env var must be set in `.env.local`
- Test in dev environment with Supabase local instance
- Check Supabase logs for any errors during payment creation
- Verify webhook was called (check `app/api/payments/webhook` logs)

---

### TASK-Q4: Test story generation end-to-end
**Assignee Role:** QA Engineer
**Priority:** P1-High
**Estimated Effort:** L (1-2d)
**Dependencies:** TASK-B2, TASK-F2, TASK-F5

**Description:**
Full end-to-end test: select prompt → pay → generate → display result. Verify AI response is parsed correctly and house assignment works.

**Acceptance Criteria:**
- [ ] POST `/api/generate` is called with correct payload
- [ ] Generates a story and returns within 10 seconds (latency requirement)
- [ ] AI response includes JSON block with `{ house, summary }`
- [ ] House is correctly mapped to one of 4 outcomes (gryffindor|hufflepuff|ravenclan|slytherin)
- [ ] Story full text displays on result page
- [ ] Story summary displays in blockquote
- [ ] House banner shows correct color and description
- [ ] Generation row created with `status = 'completed'`
- [ ] If AI response malformed, generation still saves (with story_summary = null)

**Test Cases:**
1. Go through full flow: select prompt → pay → generate
2. Wait for generation to complete (verify loading screen)
3. Verify result displays: house banner, summary, story, share buttons
4. Check `generations` table: row has `status = 'completed'`, `story_full` not null
5. Verify `share_token` is a valid 10-char string
6. (Edge case) Disable JSON parsing → generation should still save with null summary
7. Test with custom twist input → verify `custom_twist` saved in DB

**Technical Notes:**
- Set `BYPASS_PAYMENT=true` to skip payment check in `/api/generate`
- Check Anthropic API logs for token usage
- Monitor generation latency (`latency_ms` column)
- Verify `ai_raw_response` is stored for debugging

---

### TASK-Q5: Test share flow and social sharing
**Assignee Role:** QA Engineer
**Priority:** P2-Medium
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-F6, TASK-F7

**Description:**
Validate that generated stories can be shared: share page loads correctly, share buttons work, and inbound clicks are tracked.

**Acceptance Criteria:**
- [ ] Share URL format is `/share/{share_token}`
- [ ] Share page loads generation by `share_token`
- [ ] If token is invalid, 404 page shows
- [ ] If generation is not completed, 404 page shows
- [ ] House color, summary, and full story display correctly
- [ ] OpenGraph meta tags are set (for social preview)
- [ ] Share buttons (Twitter, Facebook, Copy) all work
- [ ] Clicking share button tracks in `share_events` table
- [ ] Visiting from social link records platform in `share_clicks`
- [ ] CTA button links back to homepage to generate new story

**Test Cases:**
1. Generate a story → copy share token
2. Open share URL directly in browser → verify page loads
3. Check OpenGraph: `og:title`, `og:description` should show summary
4. Twitter share button → verify text includes house name and summary
5. Copy button → verify URL copied to clipboard
6. Visit with `?utm_source=twitter` → verify recorded in `share_clicks.landing_utm_source`
7. Invalid token → 404 page
8. Generate another story → CTA button works

**Technical Notes:**
- Share URL generation in `/api/generate` returns `shareToken`
- Meta tags in `app/share/[token]/page.tsx` — verify correct OG setup
- `share_clicks` tracked in `recordShareClick()` function
- `share_events` tracked when user clicks share buttons (if TASK-B4 implemented)
- Test platforms: Twitter/X, Facebook, copy-to-clipboard

---

### TASK-Q6: Test share page metadata and SEO
**Assignee Role:** QA Engineer
**Priority:** P2-Medium
**Estimated Effort:** S (2-4h)
**Dependencies:** TASK-F7

**Description:**
Verify that share pages have correct metadata for social sharing and SEO: title, description, images, etc.

**Acceptance Criteria:**
- [ ] Page title includes house name: "I got sorted into [House]! | Beyond the Page"
- [ ] Meta description shows story summary
- [ ] OpenGraph title and description set correctly
- [ ] Twitter card type is set to `summary`
- [ ] When shared on Twitter/Facebook, preview shows correct title + summary
- [ ] Favicon and dark theme are applied

**Test Cases:**
1. Generate story → get share URL
2. Inspect page source → verify `<title>` tag includes house name
3. Check `<meta property="og:title">` → should include house name
4. Paste URL into Twitter/Facebook share preview tool → verify preview shows summary
5. OpenGraph image (if implemented) loads correctly

**Technical Notes:**
- Metadata in `app/share/[token]/page.tsx` — function `generateMetadata()`
- Test using browser DevTools or social platform preview tools
- OG image optional for MVP (can add later)

---

## Phase 2: Edge Cases & Error Handling

### TASK-Q7: Test generation edge cases
**Assignee Role:** QA Engineer
**Priority:** P2-Medium
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-B1, TASK-F2

**Description:**
Test edge cases in generation: invalid payment, payment already used, API timeouts, malformed AI responses.

**Acceptance Criteria:**
- [ ] POST `/api/generate` with invalid paymentId → returns 404 error
- [ ] POST `/api/generate` with payment not yet succeeded → returns 402 error
- [ ] POST `/api/generate` with same paymentId twice → returns 409 (already used)
- [ ] AI API timeout → generation marked as `failed`, user sees error
- [ ] Malformed AI response (no JSON block) → saves story without summary
- [ ] Missing promptId and customTwist → uses default prompt
- [ ] Invalid universeId → returns 400 error

**Test Cases:**
1. Generate with fake paymentId → verify error message
2. Generate with pending payment → verify 402 error
3. Generate again with same paymentId → verify 409 error
4. Trigger AI timeout (test via mock) → verify `status = 'failed'`
5. Mock AI response without JSON → verify story saved with null summary
6. Omit both promptId and customTwist → verify generation still works

**Technical Notes:**
- Use `BYPASS_PAYMENT=true` for testing non-payment edge cases
- Mock AI API timeouts in test environment
- Verify error responses are logged but don't crash the server
- Check `generations.status` field in DB for failed generations

---

### TASK-Q8: Test payment state consistency
**Assignee Role:** QA Engineer
**Priority:** P2-Medium
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-B1, TASK-B2

**Description:**
Validate that payment state is consistent: payment can't be used twice, status transitions are correct, webhook doesn't create duplicates.

**Acceptance Criteria:**
- [ ] Payment status: `pending` → `succeeded` (via webhook) or `failed`
- [ ] Same paymentId cannot be used for two completed generations
- [ ] Webhook processing same event twice doesn't create duplicate updates
- [ ] Payment status is always consistent between checkout and DB
- [ ] Refunded payments show `status = 'refunded'` in DB

**Test Cases:**
1. Create payment → check status is `pending`
2. Simulate webhook → status should change to `succeeded`
3. Simulate webhook again (retry) → status should remain `succeeded`
4. Try to generate with same payment twice → second attempt fails
5. (Advanced) Simulate Polar refund webhook → status changes to `refunded`

**Technical Notes:**
- Use Supabase logs to verify webhook was processed
- Manually trigger webhook testing via `supabase functions serve` if applicable
- Verify idempotency: same event ID processed multiple times = same outcome

---

### TASK-Q9: Test RLS policies
**Assignee Role:** QA Engineer
**Priority:** P2-Medium
**Estimated Effort:** M (4-8h)
**Dependencies:** None

**Description:**
Verify that Row-Level Security (RLS) policies are enforced: anon client can only read certain tables, cannot write, service role can write.

**Acceptance Criteria:**
- [ ] Anon client can read `generations` (own data only, via RLS)
- [ ] Anon client cannot read `payments`
- [ ] Anon client cannot read `share_clicks` or `share_events`
- [ ] Anon client cannot write to any table (except via API routes)
- [ ] Service role can read/write all tables
- [ ] Anonymous user cannot see other users' data

**Test Cases:**
1. Open DevTools → Supabase client (anon key)
2. Try `supabase.from('generations').select()` → should return only own rows
3. Try `supabase.from('payments').select()` → should error (permission denied)
4. Try `supabase.from('share_clicks').select()` → should error
5. Try `supabase.from('share_clicks').insert()` → should error (use API instead)
6. Generate as User A → User B cannot see User A's generations

**Technical Notes:**
- RLS policies defined in `supabase/migrations/009_rls_policies.sql`
- Test using browser console with `supabase` client instance
- Verify policies match the architecture (write-only via API, read via RLS)

---

## Phase 3: Performance & Scale

### TASK-Q10: Load test generation API
**Assignee Role:** QA Engineer
**Priority:** P3-Low
**Estimated Effort:** L (1-2d)
**Dependencies:** TASK-B2

**Description:**
Verify that `/api/generate` can handle concurrent requests and stays within latency budget (< 10 seconds per generation).

**Acceptance Criteria:**
- [ ] Single generation completes in < 10 seconds (majority of the time)
- [ ] 5 concurrent generations complete without errors
- [ ] 10 concurrent generations complete (higher latency acceptable)
- [ ] AI token usage is tracked and within budget
- [ ] No duplicate payments or generations created under load

**Test Cases:**
1. Single generation → measure latency in DevTools Network tab
2. Run 5 concurrent requests via script → all should succeed
3. Run 10 concurrent requests → verify `status = 'completed'` for all
4. Check `generations` table → all rows have correct latency_ms

**Technical Notes:**
- Use `curl` or `Apache Bench` to simulate load
- Monitor Anthropic API rate limits
- Check Supabase connection limits
- Calculate cost: (token count / 1M) * price_per_1M

---

### TASK-Q11: Test database query performance
**Assignee Role:** QA Engineer
**Priority:** P3-Low
**Estimated Effort:** M (4-8h)
**Dependencies:** None

**Description:**
Verify that critical queries run fast: share page load, generation list, analytics queries.

**Acceptance Criteria:**
- [ ] Share page loads in < 500ms (Supabase query only)
- [ ] Listing generations for a session in < 200ms
- [ ] Analytics queries (TASK-B5) run in < 1 second
- [ ] Indexes exist for critical columns (session_id, share_token, etc.)

**Test Cases:**
1. Load share page → check Supabase query time in logs
2. Query `generations` filtered by `session_id` → measure time
3. Run analytics queries with date range → measure time
4. Check Supabase indexes in dashboard → critical columns indexed

**Technical Notes:**
- Use Supabase logs to view query execution time
- If queries slow, add indexes to migrations
- Critical columns to index: `session_id`, `share_token`, `payment_id`, `created_at`

