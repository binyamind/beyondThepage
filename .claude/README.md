# Beyond the Page — Task Breakdown & Execution Guide

Welcome to the task planning directory for Beyond the Page, an AI-powered Harry Potter story generation platform.

## Overview

**Status**: Tasks generated March 9, 2026
**Total Tasks**: 25
**Estimated Effort**: ~151 hours (4-5 weeks @ 40h/week)
**MVP Critical Path**: ~85 hours (8 must-complete tasks)

This directory contains a complete task breakdown derived from the PRD and current codebase state. Use these files to plan, assign, and execute work.

## Directory Structure

```
.claude/
├── README.md                      ← You are here
├── TASK_SUMMARY.md               ← Overview of all 25 tasks, phases, critical path
├── TASK_GUIDE.md                 ← Developer execution guide (setup, patterns, debugging)
├── prd.md                         ← Original product requirements
├── tasks/
│   ├── backend.md                ← 5 backend tasks (API routes, webhooks, DB)
│   ├── frontend.md               ← 9 frontend tasks (UI, components, flows)
│   └── qa.md                     ← 11 QA tasks (testing, validation, performance)
└── agent-memory/
    └── prd-task-generator/
        └── MEMORY.md             ← Persisted insights for future sessions
```

## Quick Links

- **Start here**: [TASK_GUIDE.md](./TASK_GUIDE.md) — How to set up, pick tasks, and execute
- **See all tasks**: [TASK_SUMMARY.md](./TASK_SUMMARY.md) — Complete overview with phase breakdown
- **Backend tasks**: [tasks/backend.md](./tasks/backend.md) — 5 tasks for API developers
- **Frontend tasks**: [tasks/frontend.md](./tasks/frontend.md) — 9 tasks for React developers
- **QA tasks**: [tasks/qa.md](./tasks/qa.md) — 11 tasks for testing engineers

## Task Organization

Tasks are grouped by **role** and **phase**:

### Roles
- **Backend**: API routes, webhooks, database operations
- **Frontend**: React components, UI flows, styling
- **QA**: Feature testing, edge cases, performance validation

### Phases
1. **Phase 1 (MVP)**: Core feature completion — 8 critical tasks
2. **Phase 2 (Polish)**: Error handling, analytics, UX improvements — 12 tasks
3. **Phase 3 (Scale)**: Performance tuning, load testing — 5 tasks

### Priority Levels
- **P1 (High)**: 14 tasks — Must complete for MVP
- **P2 (Medium)**: 8 tasks — Important for quality
- **P3 (Low)**: 3 tasks — Nice-to-have enhancements

## Critical Path to MVP

These 8 tasks must be completed (in dependency order) to launch:

**Backend**:
1. TASK-B1 — Fix Polar webhook handler (4-8h)
2. TASK-B2 — Payment confirmation route (4-8h)
3. TASK-B3 — Session creation API (2-4h)

**Frontend**:
4. TASK-F1 — Complete LandingHero component (4-8h)
5. TASK-F2 — Complete AppFlow component (8-16h)
6. TASK-F3 — Prompt selector UI (4-8h)
7. TASK-F4 — Polar checkout integration (8-16h)
8. TASK-F5 — Story result display (4-8h)

**Total Critical Path**: ~44-64 hours (1-2 weeks)

After Phase 1, QA validates with tasks Q1-Q6 (testing takes ~24 hours in parallel).

## Parallel Work Opportunities

These tasks are independent and can run in parallel:
- F1 (LandingHero) before B1 (webhook)
- F3 (PromptSelector) before B2 (payment confirm)
- Q1-Q3 can start as soon as features are ready

## Key Architectural Decisions

All tasks enforce these rules:

1. **Database Writes**: Always use service role (`lib/supabase/server.ts`), never anon client
2. **Client Reads**: Use anon key (`lib/supabase/client.ts`), respects RLS
3. **Payment Gate**: One payment = one generation (checked in API)
4. **RLS Policies**: `share_clicks` and `share_events` write-only from API
5. **Type Safety**: Every table in `lib/supabase/types.ts` must have `Relationships: []`
6. **Status Enums**: `payments` (pending→succeeded|failed|refunded), `generations` (pending→processing→completed|failed)

See [CLAUDE.md](../CLAUDE.md) for full architecture.

## How to Use These Files

### For Product Managers
1. Read [TASK_SUMMARY.md](./TASK_SUMMARY.md) to understand scope and timeline
2. Review task priorities and dependencies
3. Assign tasks to team members
4. Track progress by phase

### For Developers
1. Read [TASK_GUIDE.md](./TASK_GUIDE.md) to set up your environment
2. Pick a task from your role file (`backend.md`, `frontend.md`, or `qa.md`)
3. Follow the **Acceptance Criteria** as your test cases
4. Follow **Technical Notes** for file paths and patterns
5. Commit with `TASK-XXX` in the message

### For QA Engineers
1. Read your [tasks/qa.md](./tasks/qa.md) file
2. Each task has detailed test cases and validation steps
3. Test criteria are executable (not abstract)
4. Document results and create bug reports if needed

## Task Format

Every task includes:

```markdown
## [TASK-XXX] Title
**Assignee Role:** Backend / Frontend / QA
**Priority:** P1-High / P2-Medium / P3-Low
**Estimated Effort:** XS (< 2h) / S (2-4h) / M (4-8h) / L (1-2d) / XL (2-5d)
**Dependencies:** [List of task IDs or "None"]

**Description:**
[What to build and why]

**Acceptance Criteria:**
- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

**Technical Notes:**
[File paths, patterns, gotchas, references to existing code]
```

## Resources

- **Setup**: See [TASK_GUIDE.md](./TASK_GUIDE.md) for environment setup
- **Project Rules**: See [CLAUDE.md](../CLAUDE.md) for architecture and commands
- **Database Schema**: Check `supabase/migrations/` (10 files)
- **Type Definitions**: Check `lib/supabase/types.ts` (hand-written)
- **API Examples**: Check `app/api/generate/route.ts` and `app/api/payments/`
- **Component Examples**: Check `components/ShareButtons.tsx` and `app/share/[token]/page.tsx`

## Troubleshooting

**Task unclear?**
→ Check the Technical Notes section for file paths and code references.

**Can't find a file?**
→ Check file paths are absolute. Use `find` or look in the referenced directories.

**Need to set up environment?**
→ See "Quick Start" in [TASK_GUIDE.md](./TASK_GUIDE.md).

**Stuck on a task?**
→ Check "Common Gotchas" in [TASK_GUIDE.md](./TASK_GUIDE.md) and ask your tech lead.

## Timeline Estimates

| Scenario | Duration | Phases Completed |
|----------|----------|------------------|
| 1 developer, 40h/week | 4-5 weeks | Phase 1 only (MVP) |
| 3 developers, 40h/week | 2 weeks | Phase 1 + Phase 2 (MVP + Polish) |
| 3 developers, 60h/week | 1 week | Phase 1 (MVP) |
| Full team (5+ dev) | 1 week | All phases (MVP + Scale) |

Actual timeline depends on experience, coordination, and testing rigor.

## Document Updates

These files were generated on **March 9, 2026** and persist across sessions:
- New insights are added to `.claude/agent-memory/prd-task-generator/MEMORY.md`
- Task definitions remain in their original files
- Update this README if scope changes

---

**Questions?** Ask the product owner or tech lead.
**Ready to start?** See [TASK_GUIDE.md](./TASK_GUIDE.md).
