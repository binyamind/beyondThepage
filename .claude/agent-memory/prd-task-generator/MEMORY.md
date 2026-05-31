# PRD → Task Generator Memory

## Project: Beyond the Page (AI Story Generation)

### Stack & Architecture
- **Framework**: Next.js (App Router, no src/ dir)
- **Database**: Supabase PostgreSQL + RLS
- **Auth**: Anonymous (no accounts)
- **Payment**: Polar (was Stripe, migrated)
- **AI**: Claude API via raw fetch (claude-sonnet-4-6)
- **State**: Supabase for all writes (service role), client read-only anon

### Critical Architectural Rules
1. **Database writes**: ALWAYS use service role client (`lib/supabase/server.ts`)
2. **Client reads**: Use anon key (`lib/supabase/client.ts`), respects RLS
3. **Write-only tables**: `share_clicks` and `share_events` — never expose to client, API route only
4. **Types**: `lib/supabase/types.ts` is hand-written (generated types break). Every table MUST have `Relationships: []`
5. **Payment gate**: One payment = one generation (payment_id is checked to prevent reuse)
6. **Status enums**:
   - `payments`: pending → succeeded | failed | refunded
   - `generations`: pending → processing → completed | failed

### Database Tables (10 migrations)
- `universes`: Story universes (Harry Potter on launch)
- `universe_outcomes`: House assignments (gryffindor, hufflepuff, ravenclaw, slytherin)
- `pre_configured_prompts`: 6 HP prompts (seeded)
- `anonymous_sessions`: User sessions linked to auth.users
- `payments`: Polar checkout records
- `generations`: AI-generated stories + house assignment
- `share_events`: Social share tracking (write-only API)
- `share_clicks`: Inbound share link tracking (write-only API)

### Task Generation Framework
When decomposing PRD/ERD:
1. **Backend**: API routes, DB ops, webhooks — enforce service role, RLS, one-use payments
2. **Frontend**: Components, UI flows — enforce anon client, no direct writes
3. **QA**: Feature tests, edge cases, RLS verification, performance (< 10s generation)

### Current Project State (March 2026)
**Built**:
- Core API routes (generate, payments, share tracking)
- Full DB schema + migrations + seed data
- Share page (fully polished)
- Landing page skeleton
- AppFlow component (partial)

**TODO** (25 tasks, ~151 hours):
- Backend: 5 tasks (Polar webhook fix, payment confirm, session API, share events, analytics)
- Frontend: 9 tasks (complete UI flows, Polar embed, story display, polish)
- QA: 11 tasks (feature validation, edge cases, RLS, performance)

### Estimated MVP Timeline
~85 hours critical path (4-5 weeks @ 40h/w or 2-3 weeks @ 60h/w)

### Developer Preferences (from CLAUDE.md)
- No test suite yet
- `npm run dev` to start
- `supabase start` for local DB
- `supabase gen types typescript --local > lib/supabase/types.ts` to regenerate types
- Use nanoid(10) for share_token (not UUID)
- AI response expects JSON block wrapped in ```json ... ```

### Common Task Patterns
- **New API route**: Use service role, check payment status, insert + return share_token
- **New component**: Client-side, use anon client, no direct DB writes
- **New table**: Add migration, hand-write types.ts entry with Relationships, add RLS policy
- **Testing**: BYPASS_PAYMENT=true for dev, use Supabase logs for webhook verification

