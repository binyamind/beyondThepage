# Task Execution Guide

This guide helps engineers pick up tasks and execute them efficiently.

## Quick Start

### Setup Local Environment
```bash
# Copy env template
cp .env.local.example .env.local

# Fill in required vars:
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
# - SUPABASE_SERVICE_ROLE_KEY
# - ANTHROPIC_API_KEY
# - POLAR_PRODUCT_ID

# Start local Supabase
supabase start

# Start dev server
npm run dev

# Open http://localhost:3000
```

### Key Commands
```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run lint         # ESLint check

supabase start       # Start local DB
supabase stop        # Stop local DB
supabase db reset    # Drop all, re-run migrations, seed
supabase gen types typescript --local > lib/supabase/types.ts  # Regen types
```

## Task Organization

Tasks are organized in three files by role:
- `.claude/tasks/backend.md` — API routes, DB operations, webhooks
- `.claude/tasks/frontend.md` — React components, UI flows, styling
- `.claude/tasks/qa.md` — Testing, validation, performance

Each task has:
- **Title & ID**: e.g., `TASK-B1` for backend task 1
- **Priority**: P0 (critical), P1 (high), P2 (medium), P3 (low)
- **Effort**: XS (< 2h), S (2-4h), M (4-8h), L (1-2d), XL (2-5d)
- **Dependencies**: Other task IDs or "None"
- **Description**: What to build and why
- **Acceptance Criteria**: Must-pass checklist (2+ items)
- **Technical Notes**: File paths, patterns, gotchas

## Task Execution Workflow

### 1. Pick a Task
Start with **Phase 1** tasks (marked with MVP flag):
- Backend: B1-B3 (API completeness)
- Frontend: F1-F5 (Landing + generation flow)
- QA: Q1-Q6 (Feature validation)

Parallel work possible on independent tasks:
- F1 (LandingHero) can start before B1 (webhook fix)
- F3 (PromptSelector) independent of payments

### 2. Review Context
Read the **Acceptance Criteria** — these are your test cases.
Read the **Technical Notes** — they reference actual file paths and patterns.

### 3. Implement
- Create/modify files at paths specified in notes
- Follow existing code patterns (see CLAUDE.md and `app/api/` for examples)
- Use service role (`lib/supabase/server.ts`) for DB writes
- Use anon client (`lib/supabase/client.ts`) for client reads
- Run `npm run lint` before committing

### 4. Verify Acceptance Criteria
For backend tasks:
```bash
# Test API route
curl -X POST http://localhost:3000/api/your-route \
  -H "Content-Type: application/json" \
  -d '{"param": "value"}'

# Check Supabase
supabase status  # View DB
```

For frontend tasks:
- Run dev server and navigate in browser
- Check React DevTools for component state
- Verify Tailwind classes are applied

For QA tasks:
- Follow the test cases step-by-step
- Document results in task comment
- Create bug reports if criteria fail

### 5. Commit
```bash
git add .
git commit -m "TASK-XXX: Brief description

- Detailed change 1
- Detailed change 2

Closes #XXX"
```

## Key Patterns

### Backend: Add an API Route
1. Create file: `app/api/your-route/route.ts`
2. Use service role: `const supabase = createServiceClient();`
3. Validate input: `body = await request.json();`
4. Query DB: `supabase.from('table').select(...)`
5. Return: `NextResponse.json({ ... })`
6. Error: `NextResponse.json({ error: '...' }, { status: 400 })`

Example: See `app/api/generate/route.ts` (184 lines)

### Frontend: Add a Component
1. Create file: `components/YourComponent.tsx`
2. Mark as client: `'use client';` if using hooks
3. Use anon client only if reading data: `lib/supabase/client.ts`
4. Style with Tailwind: `className="bg-gray-950 text-white ..."`
5. Pass data via props (don't fetch in component unless needed)

Example: See `components/ShareButtons.tsx`

### Database: Hand-Write Types
1. Every table entry in `lib/supabase/types.ts` MUST have `Relationships: []`
2. Without it, `supabase-js` infers `never` and insert/update breaks
3. Example:
```typescript
Tables: {
  my_table: {
    Row: { id: string; name: string };
    Insert: { name: string };
    Update: { name?: string };
    Relationships: []; // REQUIRED
  };
};
```

## Common Gotchas

### Payment One-Use Gate
- A payment can only be used for ONE completed generation
- Before calling `/api/generate`, check:
  1. Payment exists and belongs to session
  2. Payment status is `succeeded`
  3. No completed generation exists for this payment yet
- Code: `app/api/generate/route.ts` lines 36-68

### RLS Policies Block Reads
- Anon client can only read tables with RLS `SELECT` policy
- `share_clicks` and `share_events` have NO `SELECT` policy
- These are write-only from API routes with service role
- Trying to read them from client = permission denied error

### Supabase Types Need Regeneration
- After DB migration: `supabase gen types typescript --local > lib/supabase/types.ts`
- Hand-edit the generated file to add `Relationships: []` if missing
- Types are in `lib/supabase/types.ts` (not auto-generated)

### AI Response Parsing
- Claude returns story prose + JSON block: ` ```json { "house": "...", "summary": "..." } ``` `
- Parser extracts JSON using regex: `/```json\s*([\s\S]*?)```/`
- If JSON missing: story_summary and outcome_id stored as `null` (not an error)
- See `parseAiOutput()` in `app/api/generate/route.ts` lines 237-269

### Environment Variables
- All env vars in `.env.local` must be populated before running
- `BYPASS_PAYMENT=true` skips payment check in `/api/generate` (dev only)
- Supabase URL and keys: Copy from Supabase dashboard
- Anthropic API key: Get from https://console.anthropic.com
- Polar product ID: Get from Polar dashboard settings

## Debugging Tips

### Check Supabase Logs
```bash
supabase logs --function your-function  # If using functions
# Or check Supabase dashboard → Database → Query Performance
```

### View Network Requests
- Browser DevTools → Network tab
- Filter by `api/` to see your API calls
- Check status codes and response bodies

### Test API Routes Directly
```bash
# Create intent
curl -X POST http://localhost:3000/api/payments/create \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "your-session-id"}'

# Generate story
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "paymentId": "...",
    "sessionId": "...",
    "universeId": "...",
    "promptId": "..."
  }'
```

### Check Database State
```bash
# In Supabase dashboard or CLI
SELECT * FROM anonymous_sessions LIMIT 5;
SELECT * FROM payments ORDER BY created_at DESC LIMIT 5;
SELECT * FROM generations ORDER BY created_at DESC LIMIT 5;
```

## QA Testing Checklist

### Before Submitting Task
- [ ] Code follows existing patterns (check `app/` or `components/`)
- [ ] No ESLint warnings: `npm run lint`
- [ ] All acceptance criteria pass
- [ ] Database state is correct (check Supabase)
- [ ] No console errors or warnings
- [ ] Mobile responsive (check on small screen)
- [ ] Dark theme consistent
- [ ] Error messages user-friendly
- [ ] No hardcoded values (use env vars or DB)

### After Submitting (Before Merge)
- [ ] Code review: 1 engineer ✓
- [ ] QA validates criteria: 1 QA engineer ✓
- [ ] All tests pass (if applicable)
- [ ] Commit message clear and references task ID

## Resources

- **CLAUDE.md**: Project setup, commands, architecture rules
- **TASK_SUMMARY.md**: Overview of all 25 tasks, phases, critical path
- **PRD**: `/Users/binyamindeutsch/beyondThePage/.claude/prd.md`
- **Database Schema**: `supabase/migrations/` (10 files)
- **Types**: `lib/supabase/types.ts` (hand-written)

## Questions?

If a task is blocked or unclear:
1. Check the **Technical Notes** section
2. Check `CLAUDE.md` for architectural rules
3. Look for similar code in the codebase (e.g., existing API routes)
4. Ask the product owner or tech lead

---
**Last Updated**: March 9, 2026
**Total Tasks**: 25 | **MVP Critical Path**: 8 tasks | **Est. 85 hours**
