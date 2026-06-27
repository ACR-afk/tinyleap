# TinyLeap 🌱

A daycare classroom management web app for home-based daycares. Teachers manage children, attendance, meals, activities, check-ins, and messaging. Parents see real-time updates about their child's day.

## Features

**Teacher / Admin**
- Dashboard with child cards, attendance marking, and pending enrollment approvals
- Check-in / Check-out — tablet-optimized with person selector and timestamps
- Daily notes — mood, food, nap, free-text per child per day
- Developmental milestones — CDC-based, age-filtered, mark/unmark with progress tracking
- Weekly planner — meal menu grid (Mon–Fri × 3 meal types) + daily activities
- Meal log — per-child per-meal-type logging with amount chips, food alert banners
- Photo gallery — classroom-wide view, filter by child, grouped by month
- Calendar — month grid with color-coded event types
- Mailbox — private 1:1 messaging with each parent, unread count badge
- Fee tracker — payment records per child, mark paid inline, outstanding totals

**Parent**
- Today tab — teacher's note, meals, activities for any date (browse with ← →)
- Milestones — see all developmental milestones teacher has marked
- Photos — upload and view their child's photos
- Chat — direct messaging with the teacher
- Calendar — upcoming classroom events
- Food alert — notify teacher when sending food from home

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite + TypeScript |
| Styling | Inline styles + glassmorphism design system (`src/lib/theme.ts`) |
| Backend | Node.js + Express |
| Database | SQLite via `better-sqlite3` |
| Auth | JWT + bcrypt |
| File uploads | Multer (local storage) |

## Getting Started

**Prerequisites:** Node.js 18+

```bash
# Install dependencies
cd server && npm install
cd ../client && npm install

# Seed with test data
cd ../server && node seed.js

# Start backend (port 3001)
node index.js

# Start frontend (port 5173) — in a new terminal
cd ../client && npm run dev
```

Open http://localhost:5173

**Test credentials:**
- Teacher: `teacher@tinyleap.com` / `teacher123`
- Parent: `priya@example.com` / `parent123` (has 2 children: Arjun + Meera)
- Other parents: `miguel`, `jiyoung`, `marcus`, `sarah`, `linda` `@example.com` / `parent123`

## Project Structure

```
tinyleap/
├── client/                    # React + Vite frontend
│   └── src/
│       ├── lib/
│       │   ├── api.ts         # fetch wrapper with JWT header
│       │   ├── auth.ts        # login, logout, role checks
│       │   └── theme.ts       # glassmorphism design system
│       ├── pages/
│       │   ├── Login.tsx
│       │   ├── teacher/       # Dashboard, ChildDetail, Calendar, Mailbox, Gallery,
│       │   │                  # CheckIn, Planner, MealLog, Fees
│       │   └── parent/        # Home (Today/Milestones/Photos/Chat/Calendar)
│       └── App.tsx
├── server/
│   ├── db.js                  # SQLite schema (CREATE TABLE IF NOT EXISTS)
│   ├── seed.js                # Test data seed script
│   ├── middleware/auth.js     # JWT verify middleware
│   ├── routes/                # auth, children, attendance, notes, photos,
│   │                          # messages, milestones, calendar, checkins,
│   │                          # meals, meal-logs, activities, food-alerts, payments
│   └── index.js
└── uploads/                   # Photo storage (gitignored)
```

## Roadmap

- [ ] Multi-tenant support (school registration, school_admin role)
- [ ] Push notifications (Firebase Cloud Messaging)
- [ ] Payment integrations (Stripe, Zelle request links)
- [ ] Batch assignment UI (half-day vs full-day)
- [ ] Fee reminder automation
