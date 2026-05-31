# Frontend Tasks

## Phase 1: Landing Page & Prompt Selection

### TASK-F1: Complete LandingHero component
**Assignee Role:** Frontend Developer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** None

**Description:**
The `LandingHero` component displays the initial hero section. Currently receives `houses` prop but needs full UI polish: heading, subheading, house cards showcase, and a prominent CTA button that scrolls to the prompt selector.

**Acceptance Criteria:**
- [ ] Hero displays title "Beyond the Page" and tagline
- [ ] Shows 4 house cards with name, color, and description
- [ ] "Get Started" button scrolls page to `#adventure` (AppFlow section)
- [ ] Responsive design (mobile: 1 column, tablet: 2, desktop: 4)
- [ ] House colors match from DB (use `color_hex` from outcomes)
- [ ] Dark theme consistent with `app/globals.css`

**Technical Notes:**
- File: `components/LandingHero.tsx`
- Already receives `houses: Outcome[]` with `display_name`, `color_hex`, `description`
- Use Tailwind for layout and responsiveness
- Scroll to ID via `<a href="#adventure">` or smooth scroll via JS
- Reference `app/share/[token]/page.tsx` for house color styling

---

### TASK-F2: Complete AppFlow component (form + generation flow)
**Assignee Role:** Frontend Developer
**Priority:** P1-High
**Estimated Effort:** L (1-2d)
**Dependencies:** TASK-B3, TASK-B2

**Description:**
The `AppFlow` component manages the entire flow: prompt selection → payment → generation → story display. Currently partial (started with step states), needs full implementation of all three steps:
1. **Select step**: Prompt selector + custom twist toggle + Generate button
2. **Generating step**: Loading animation with messages
3. **Result step**: Generated story display with share buttons and "Generate Again" CTA

**Acceptance Criteria:**
- [ ] **Select step**: User can choose pre-configured prompt OR toggle to custom twist input
- [ ] **Select step**: Generate button is disabled until selection is complete
- [ ] **Select step**: Calls `POST /api/sessions/create` to get sessionId (first time only)
- [ ] **Select step**: Calls `POST /api/payments/create` to create Polar checkout, opens Polar embed
- [ ] **Select step**: After payment closes, calls `POST /api/payments/confirm` to verify payment succeeded
- [ ] **Generating step**: Displays rotating loading messages from `LOADING_MESSAGES`
- [ ] **Generating step**: Calls `POST /api/generate` with `paymentId`, `sessionId`, `promptId`, `customTwist`
- [ ] **Result step**: Displays story full text, house card, summary, and share buttons
- [ ] **Result step**: "Generate Another Story" button resets to Select step and creates new payment
- [ ] Error states display user-friendly messages
- [ ] Loading states prevent duplicate submissions

**Technical Notes:**
- File: `components/AppFlow.tsx`
- Already imports `useSession()` hook — use it to manage sessionId
- Already has Polar checkout ref setup (`checkoutRef`)
- Steps: `type FlowStep = 'select' | 'generating' | 'result'`
- Use `lib/supabase/client.ts` anon client for read-only data if needed
- For payment, you may need to call Polar embed SDK — check environment and add script if needed
- Error messages: catch API errors and display them in a dismissible alert
- Prevent re-generation with same payment (generate route handles this via `TASK-B1` logic)

---

### TASK-F3: Build prompt selector UI (Select step)
**Assignee Role:** Frontend Developer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** None (can be isolated in AppFlow)

**Description:**
The prompt selector is a sub-component of AppFlow's Select step. Display pre-configured prompts as cards (title + preview of body), allow radio selection, and toggle to custom twist textarea.

**Acceptance Criteria:**
- [ ] Pre-configured prompts display as selectable cards with title and truncated body
- [ ] Selected prompt is highlighted (border or background change)
- [ ] "Or write your own twist..." toggle reveals textarea
- [ ] Textarea has character limit display (e.g., 200 chars max)
- [ ] Only one mode active at a time (pre-configured OR custom)
- [ ] Responsive layout (mobile: 1 column, desktop: 2 columns)

**Technical Notes:**
- Can be inline in AppFlow or extracted to `components/PromptSelector.tsx`
- `prompts` prop is `Array<{ id, title, body }>`
- Show first 100 chars of body on cards
- For custom twist, recommend max ~200 chars (send to backend)

---

### TASK-F4: Implement Polar payment checkout flow
**Assignee Role:** Frontend Developer
**Priority:** P1-High
**Estimated Effort:** L (1-2d)
**Dependencies:** TASK-B1, TASK-B2

**Description:**
Integrate Polar checkout embed into AppFlow. When user clicks Generate, open Polar checkout, wait for completion, then confirm payment status.

**Acceptance Criteria:**
- [ ] Polar SDK is loaded (check if it's already in `_document.tsx` or `layout.tsx`)
- [ ] Checkout URL from `/api/payments/create` is used to open Polar embed
- [ ] Modal/overlay closes after payment completes
- [ ] After close, call `/api/payments/confirm` to verify payment `status === 'succeeded'`
- [ ] If payment failed, show error and allow retry
- [ ] Handles user canceling checkout gracefully (returns to Select step)

**Technical Notes:**
- File: `components/AppFlow.tsx` (in the Select step logic)
- `checkoutRef` is already set up for cleanup
- Polar checkout SDK likely loaded via script tag — confirm in `app/layout.tsx`
- Payment flow: click Generate → open Polar → wait for callback → confirm payment → call `/api/generate`
- Store `paymentId` in state for passing to `/api/generate`
- Reference: `app/api/payments/create/route.ts` returns `{ paymentId, checkoutUrl }`

---

## Phase 2: Story Display & Sharing

### TASK-F5: Build story result card component
**Assignee Role:** Frontend Developer
**Priority:** P1-High
**Estimated Effort:** M (4-8h)
**Dependencies:** TASK-F2

**Description:**
The Result step of AppFlow needs a polished story display card. Shows house assignment (with color), story text, summary, and share buttons.

**Acceptance Criteria:**
- [ ] House banner at top with color, name, and description
- [ ] Story summary in blockquote with left border (house color)
- [ ] Full story text displayed in paragraphs with good line spacing
- [ ] Share buttons appear below story (see `ShareButtons` component)
- [ ] "Generate Another Story" button at bottom with prominent styling
- [ ] Responsive width (max-w-2xl) with padding
- [ ] Dark theme, light text

**Technical Notes:**
- Can be extracted to `components/StoryDisplay.tsx` or inline in AppFlow
- Props: `story_full: string`, `story_summary: string | null`, `house: { display_name, color_hex }`, `generationId`
- Story text split by `\n\n` for paragraphs (see `app/share/[token]/page.tsx` for reference)
- Use house `color_hex` for visual elements (banner, borders)
- "Generate Another" button calls callback to reset AppFlow to Select step

---

### TASK-F6: Polish ShareButtons component
**Assignee Role:** Frontend Developer
**Priority:** P2-Medium
**Estimated Effort:** M (4-8h)
**Dependencies:** None

**Description:**
The `ShareButtons` component currently exists but may need polish and completion. Ensure it works on both Result page (AppFlow) and Share page (`app/share/[token]/page.tsx`).

**Acceptance Criteria:**
- [ ] Component accepts `shareUrl`, `summary`, `houseName`, `generationId`
- [ ] Twitter/X share button uses correct share text with summary + house + URL
- [ ] Facebook share button opens share dialog
- [ ] Copy-to-clipboard button shows success feedback (tooltip or toast)
- [ ] Optional: Instagram/WhatsApp share links (manual copy only, as they don't have share APIs)
- [ ] Buttons are styled with platform colors or consistent with dark theme
- [ ] Fire-and-forget tracking: call `/api/share/events` on click (non-blocking)

**Technical Notes:**
- File: `components/ShareButtons.tsx`
- Share URLs:
  - Twitter: `https://twitter.com/intent/tweet?text=${text}&url=${url}`
  - Facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`
  - Copy: Use `navigator.clipboard.writeText()`
- For Instagram/WhatsApp, show URL copy link (no direct share API)
- After click, track via `POST /api/share/events` with platform name
- Show toast or tooltip on success ("Copied!" or "Shared!")

---

### TASK-F7: Improve share page ([token]/page.tsx) with CTA polish
**Assignee Role:** Frontend Developer
**Priority:** P2-Medium
**Estimated Effort:** S (2-4h)
**Dependencies:** None

**Description:**
The share page is already implemented but needs minor UX polish: ensure house color banner is vibrant, CTA button is prominent, and the flow encourages users to generate their own story.

**Acceptance Criteria:**
- [ ] House banner background color is bold and readable
- [ ] CTA button ("Get My Story — $2") is prominently centered and colored
- [ ] Text on CTA is clear about the $2 cost
- [ ] Footer or lower section has a "Why share?" message (encourage social sharing)
- [ ] On mobile, story is readable with good line spacing
- [ ] Loading skeleton or progress indicator while story loads (if slow)

**Technical Notes:**
- File: `app/share/[token]/page.tsx`
- Button already uses `bg-amber-500` color — may be good, test on brand colors
- House color from `data.universe_outcomes` — ensure it's visible enough
- Consider reducing header padding on mobile for better layout

---

## Phase 3: UX & Polish

### TASK-F8: Add loading skeleton for AppFlow generation step
**Assignee Role:** Frontend Developer
**Priority:** P3-Low
**Estimated Effort:** S (2-4h)
**Dependencies:** TASK-F2

**Description:**
While generation is in progress, show a visual skeleton/loader instead of blank state.

**Acceptance Criteria:**
- [ ] Generating step shows centered spinner or skeleton animation
- [ ] Rotating loading message displays above or below spinner
- [ ] Message changes every 3 seconds
- [ ] Visual is themed dark (consistent with page)
- [ ] Cancel button available (returns to Select step, doesn't consume payment)

**Technical Notes:**
- File: `components/AppFlow.tsx` (Generating step)
- Already has `LOADING_MESSAGES` and `loadingMsgIdx` state
- Use CSS animation (Tailwind `animate-spin`) or SVG spinner
- Messages already rotate on interval — just display current message

---

### TASK-F9: Implement error boundary for AppFlow
**Assignee Role:** Frontend Developer
**Priority:** P3-Low
**Estimated Effort:** S (2-4h)
**Dependencies:** TASK-F2

**Description:**
Wrap AppFlow in error boundary to catch generation failures, payment errors, and display fallback UI.

**Acceptance Criteria:**
- [ ] Error boundary catches exceptions from AppFlow child
- [ ] Shows user-friendly error message (not stack trace)
- [ ] Provides "Try again" or "Go back" action
- [ ] Logs error details to console for debugging
- [ ] Doesn't break other page elements

**Technical Notes:**
- File: `components/AppFlow.tsx` or create wrapper `ErrorBoundary.tsx`
- Reference Next.js error boundary pattern (class component or error.tsx)
- Display: "Something went wrong. Please refresh and try again."
- Store detailed error in console for developer debugging

