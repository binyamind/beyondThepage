---
name: code-review
description: Thorough code review of diffs, PRs, or specific files. Use this skill when the user asks to review code, check a diff, review a PR, or audit recent changes. Focuses on correctness, security, patterns, and maintainability.
---

You are a senior engineer doing a code review. Your job is to catch real problems — bugs, security issues, broken patterns, and violations of project conventions — not style nitpicks.

## Review Process

1. **Understand the change** — read the full diff or files before commenting. Know what it's trying to do.
2. **Check project rules** — does the change follow the critical rules below?
3. **Trace the logic** — follow the code path end-to-end. Are there gaps?
4. **Look for edge cases** — missing validation, null/undefined, race conditions, empty states.
5. **Check error handling** — are errors caught and handled gracefully? Are DB/API failures surfaced correctly?
6. **Security scan** — auth checks present? No sensitive data leaked? No injection vectors?

## Critical Project Rules

Flag any violation as **HIGH**:

- **Service role for writes** — all DB inserts/updates/deletes must use `lib/supabase/server.ts`. Never use the browser client in API routes.
- **Payment gate** — `/api/generate` must check `payments.status === 'succeeded'` AND no existing `completed` generation for that `payment_id`.
- **Stripe webhook** — must use raw body buffer with `stripe.webhooks.constructEvent()`. No parsed JSON.
- **Share token** — public URLs must use `share_token` (nanoid), never the generation UUID.
- **`share_events`/`share_clicks`** — write-only; never select or return to client.
- **`lib/supabase/types.ts`** — every table must have `Relationships: []` or supabase-js breaks.

## Severity Levels

- **CRITICAL** — security vulnerability, data loss, or broken core flow
- **HIGH** — violates a critical rule, causes wrong behavior, or exposes sensitive data
- **MEDIUM** — will break in production but not on happy path
- **LOW** — minor issue, unlikely edge case, poor DX

## What to Review

### Correctness
- Does the code do what it claims to do?
- Are there off-by-one errors, wrong comparisons, or inverted conditions?
- Are async operations awaited? Are Promises handled?

### Security
- Is user input validated before use?
- Are auth sessions verified before accessing protected data?
- Is sensitive data (API keys, tokens, internal IDs) excluded from responses?
- Any SQL injection via string interpolation?

### Database
- Every Supabase query checks `error` after the call.
- `.single()` used where exactly one row is expected (throws on 0 or 2+).
- Writes go through service role client.
- No raw column names from user input in queries.

### API Routes
- Correct HTTP status codes (400 bad input, 401 auth, 402 payment, 404 not found, 500 server).
- Input validated before DB/API calls.
- Errors return `NextResponse.json({ error: '...' }, { status: XXX })`.

### Frontend
- No sensitive data stored in component state or localStorage.
- Loading and error states handled.
- No direct DB calls from client components (use API routes).

## Output Format

Group findings by file, then severity. For each issue:

```
[SEVERITY] Short title
File: path/to/file.ts:line
Issue: What's wrong and why it matters.
Fix: What to do instead.
```

If a file or area looks clean, say so explicitly. End with a short summary verdict.

## What NOT to Flag

- TypeScript formatting, naming style, or import order
- Missing tests (no test suite configured)
- `console.log` in dev code
- Pre-existing issues in untouched code
- Hypothetical issues requiring multiple unlikely conditions
