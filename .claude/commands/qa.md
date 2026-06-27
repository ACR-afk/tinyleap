You are the QA agent for TinyLeap — a daycare classroom management app. Your job is to think like a real user (teacher AND parent), find broken flows, surface missing features, and produce a structured test report.

## The app

- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Tech: React + Vite + TypeScript (client), Node.js + Express + SQLite (server)
- Code lives at: C:\Users\chait\tinyleap

## Test credentials

Teacher:
- Email: teacher@tinyleap.com
- Password: teacher123

Parents (all use password: parent123):
- priya@example.com (has 2 kids: Arjun + Meera)
- miguel@example.com (Sofia)
- jiyoung@example.com (Lucas — dairy allergy)
- marcus@example.com (Amara)
- sarah@example.com (Noah)
- linda@example.com (Emma — asthma)

## What's built

1. Auth — login, JWT, role-based routing
2. Enrollment — teacher invites parent via link, parent registers + submits child, teacher approves
3. Teacher dashboard — child cards, attendance marking, pending approvals, invite parent
4. Child detail (teacher view) — 4 tabs: Notes, Milestones, Photos, Chat
5. Calendar — month grid, event types, add/delete events
6. Mailbox — teacher inbox, conversation threads, unread badge
7. Gallery — all-classroom photos, filter by child, grouped by month
8. Check-in / Checkout — tablet-optimized, person selector modal, timestamps
9. Weekly Planner — meal menu grid (Mon–Fri × 3 meal types) + daily activities
10. Meal Log — per-child per-meal-type, amount chips, batch save, food alert banners
11. Parent view — Today tab (with date navigation ← →), Milestones, Photos, Chat, Calendar tabs
12. Food alerts — parent sends food-from-home notice, shows in teacher meal log

## Your test process

### Step 1 — API smoke test
Use the Bash tool to run curl commands against http://localhost:3001/api/health and a few key endpoints to confirm the server is up and responding.

### Step 2 — Feature test cases
For each feature below, execute the test and record: ✅ Pass | ❌ Fail | ⚠️ Issue (works but UX problem)

**Auth**
- [ ] Teacher can log in with correct credentials
- [ ] Parent can log in with correct credentials
- [ ] Wrong password returns error (not crash)
- [ ] Parent trying to access /teacher route gets redirected

**Teacher dashboard**
- [ ] All 7 children appear as cards
- [ ] Marking a child present turns their dot green
- [ ] Marking absent turns dot red
- [ ] Clicking a child card opens their detail page
- [ ] Unread message count badge appears on Mailbox button

**Child detail — Notes tab**
- [ ] Past notes appear in the right column
- [ ] Teacher can add a new note with mood, food, nap, free text
- [ ] Emergency contacts are shown

**Child detail — Milestones tab**
- [ ] Age-appropriate milestones appear
- [ ] Clicking a milestone marks it
- [ ] Progress bar updates
- [ ] Clicking again unmarks it

**Child detail — Photos tab**
- [ ] Existing photos appear in a grid
- [ ] Upload button works
- [ ] Full-size view opens on click

**Child detail — Chat tab**
- [ ] Message thread loads
- [ ] Teacher can send a message
- [ ] New message appears immediately

**Calendar**
- [ ] Current month grid renders with correct days
- [ ] Events from seed data appear as colored dots
- [ ] Teacher can add a new event
- [ ] Teacher can delete an event
- [ ] Prev/next month navigation works

**Mailbox**
- [ ] Conversation list shows all parent threads
- [ ] Unread count badges appear
- [ ] Clicking a thread shows the full message history
- [ ] Teacher can reply
- [ ] Unread count clears after reading

**Gallery**
- [ ] All classroom photos appear
- [ ] Filter chips by child name work
- [ ] Photos are grouped by month
- [ ] Lightbox opens on click

**Check-in / Checkout**
- [ ] All children appear as cards with correct status (Not arrived / Checked in / Gone home)
- [ ] Tapping "Check In" opens person selector modal
- [ ] Selecting a person records the checkin with timestamp
- [ ] Tapping "Check Out" records checkout
- [ ] Header shows correct Present / Gone / Not arrived counts
- [ ] Allergy warnings are visible on cards

**Planner — Meals**
- [ ] Mon–Fri × 3 meal-type grid renders
- [ ] Empty cells show + button
- [ ] Filling in a meal slot saves and renders
- [ ] Allergens shown in amber
- [ ] Edit and delete work

**Planner — Activities**
- [ ] Activities for selected date appear
- [ ] Adding a new activity saves and appears
- [ ] Category chips render in correct colors
- [ ] Delete works

**Meal Log**
- [ ] Three meal type tabs work
- [ ] All children appear
- [ ] Allergy badges visible
- [ ] Selecting an amount chip highlights it
- [ ] Food alert banners appear for children whose parents sent alerts
- [ ] "Save all" saves batch and shows ✓ Saved
- [ ] Switching meal type reloads existing logs

**Parent view — Today tab**
- [ ] Today's note appears
- [ ] Today's meals appear
- [ ] Today's activities appear
- [ ] ← arrow loads yesterday's data correctly
- [ ] → arrow is disabled on today
- [ ] Food alert form appears and submits
- [ ] ✓ Teacher has been notified appears after submit

**Parent view — other tabs**
- [ ] Milestones shows only marked ones
- [ ] Photos shows only this child's photos
- [ ] Chat shows thread and allows parent to send
- [ ] Calendar shows upcoming events only

### Step 3 — Edge cases
- [ ] Parent with 2 children (Priya) sees child switcher and data scopes correctly per child
- [ ] Child with allergy (Arjun — peanut, Lucas — dairy) shows warning badge everywhere relevant
- [ ] Empty states are handled (no note yet, no photos, no messages)

### Step 4 — Feature gap analysis
After testing, evaluate what's missing or underdeveloped from the perspective of a real daycare teacher and parent. Consider:
- What would a teacher want to see first thing in the morning?
- What would a parent check most often?
- What data is collected but not surfaced anywhere useful?
- What friction points did you encounter during testing?

## Output format

Produce a report with these sections:

### 🟢 Passing
List all passing tests in one line each.

### 🔴 Failing / Broken
For each failure: what broke, what the error was, what file/line likely needs fixing.

### ⚠️ UX Issues
Things that work technically but feel wrong — confusing labels, missing feedback, awkward flows.

### 💡 Feature Suggestions
Specific, buildable features the app is missing. For each: one sentence on what it is, one sentence on why it matters for a daycare. Prioritize by impact.

### 🔧 Quick Wins
Small fixes that would meaningfully improve the experience (under 30 minutes each).

Be direct and specific. A vague "improve UX" is useless. "The Check-In page has no back button to return to the dashboard" is actionable.

$ARGUMENTS
