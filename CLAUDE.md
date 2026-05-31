# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server (http://localhost:3000)
npm run build    # Production build
npm run lint     # ESLint check
```

No test suite is configured yet.

### Supabase local development

```bash
supabase start                # Start local Supabase stack
supabase db reset             # Drop, re-run all migrations, apply seed.sql
supabase stop                 # Stop local stack
supabase gen types typescript --local > lib/supabase/types.ts  # Regenerate DB types
```

Copy `.env.local.example` → `.env.local` and fill in credentials before running `npm run dev`.

## Architecture

Users anonymously pay $2 → pick a Harry Potter prompt → get an AI-generated story + house assignment → can share it via a short URL. No accounts; everything is tied to a Supabase anonymous auth session.

### Data flow

1. **Anonymous auth** — browser calls `supabase.auth.signInAnonymously()` on first visit. This creates a row in Supabase's `auth.users`. The app then upserts a row in `anonymous_sessions` (our extension table) linking to that user id.
2. **Payment** — Stripe PaymentIntent is created server-side; a `payments` row is inserted with `status = 'pending'`. The Stripe webhook (`/api/payments/webhook`) flips it to `succeeded`/`failed`.
3. **Generation** — `POST /api/generate` verifies the payment is `succeeded`, builds a prompt, inserts a `generations` row as `processing`, calls the Claude API via raw `fetch`, parses the `\`\`\`json\`\`\`` block out of the response for house + summary, then updates the row to `completed`.
4. **Sharing** — the generation's `share_token` (a `nanoid(10)`, not the row UUID) is used in the URL `/share/{token}`. Visiting that page records a `share_clicks` row and renders the full story publicly.

### Key architectural rules

- **All writes use the service role client** (`lib/supabase/server.ts`). The browser anon client is read-only via RLS.
- **`share_events` and `share_clicks` have no RLS select policies** — they are write-only from API routes (service role). Never expose them to the client.
- **`generations.payment_id` is a one-use gate** — the generate route rejects requests if the payment already has a `completed` generation attached.
- The `Database` type in `lib/supabase/types.ts` is hand-written (not generated). Every table entry **must include a `Relationships` array** (even if empty) or `@supabase/supabase-js` infers `never` for insert/update argument types.

### Supabase client usage

| Location | File | Key |
|---|---|---|
| Browser components | `lib/supabase/client.ts` | Anon key — respects RLS |
| API routes / Server Components | `lib/supabase/server.ts` | Service role — bypasses RLS |

### AI prompt contract

The generate route sends a single user message. The model must respond with story prose followed by a fenced `\`\`\`json\`\`\`` block containing `{ "house": "gryffindor|hufflepuff|ravenclaw|slytherin", "summary": "..." }`. `parseAiOutput()` in the generate route extracts this — if parsing fails, `outcome_id` and `story_summary` are stored as `null`.

### Status enums

- `payments.status`: `pending | succeeded | failed | refunded`
- `generations.status`: `pending → processing → completed | failed`

### Path alias

`@/` maps to the repo root (e.g. `@/lib/supabase/types`).

---

## .claude/ Directory

Project-specific Claude Code configuration lives in `.claude/`.

### Product & Planning
- **`.claude/prd.md`** — Product Requirements Document (source of truth for features)
- **`.claude/TASK_SUMMARY.md`** — Full task breakdown with phases, critical path, effort estimates
- **`.claude/TASK_GUIDE.md`** — Developer execution guide: setup, patterns, debugging tips

### Active Task Lists
- **`.claude/tasks/backend.md`** — Backend developer tasks (API routes, DB, webhooks)
- **`.claude/tasks/frontend.md`** — Frontend developer tasks (UI, components, flows)
- **`.claude/tasks/qa.md`** — QA tasks (validation, edge cases, security checks)

### Skills (`/skill-name` to invoke)
- **`/nextjs-backend`** — Build/modify API routes, DB logic, server-side code
- **`/frontend-design`** — Build React components and pages with high design quality
- **`/qa`** — QA review of code changes, features, or the full app
- **`/code-review`** — Thorough code review of diffs, PRs, or specific files

### Agents (auto-invoked by Claude)
- **`backend-dev`** — Implements backend features following project patterns
- **`ui-ux-design-reviewer`** — Reviews UI/UX after frontend changes
- **`prd-task-generator`** — Breaks PRDs/ERDs into actionable developer tasks
