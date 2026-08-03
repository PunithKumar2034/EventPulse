# PS-3 : Event Participation Tracking Application — brain.md
**Team size:** 4-5 people | **Time budget:** ~7 hrs (fits 6-8 hr window) | **Stack:** React (Vite) + Node/Express + Supabase (Postgres + Auth)

---

## 0. Definition of Done (what MUST work live on stage)

- [ ] Admin logs in, creates an event, a QR (form-access) appears instantly
- [ ] User logs in, registers via that form, gets a personal check-in QR ("ticket")
- [ ] Admin scans that QR with a phone camera → attendance marked instantly
- [ ] Admin enters results/points for a finished event, marks a winner
- [ ] Leaderboard updates automatically — viewable per-event AND overall
- [ ] Reminder notification can be triggered (doesn't have to *actually* wait 24h live — see §5)

If these 6 things work end-to-end, you have a demo. Everything else is polish.

---

## 1. Scope Decisions (read this before building — saves you hours)

| # | Full spec asked for | What we're actually building today | Why |
|---|---|---|---|
| 1 | Admin builds fully custom/dynamic form fields per event | **Fixed-schema form** (name, USN, phone, dept auto-filled from profile + team name/members *if* event is a team event) | A real drag-and-drop form builder is a multi-day feature on its own. This still satisfies "admin creates a form per event" — the form just has a consistent shape. |
| 2 | Notification sent exactly 1 day before event | Notification **send function built + a manual "Send Reminder Now" button** in admin panel for the demo. Real 24h-before scheduling documented as a 5-minute post-hackathon add (pg_cron / Edge Function) | You can't demo "wait a day" live. Building the trigger mechanism proves the concept; the scheduler is just a cron wrapper around it later. |
| 3 | Ranking per-dept and overall, multiple depts eventually | `dept` column exists in schema now (future-proofed), but with only 1 dept active, **"overall" leaderboard ranks by team/individual**, not by dept (a 1-row dept table tells you nothing) | Avoids building a meaningless dashboard today; zero rework needed when dept #2 shows up. |
| 4 | Full role-based access control | Admin-only actions protected in **Express middleware** (checks role from Supabase, using the service-role key) rather than hand-tuned Postgres RLS policies | RLS policies are easy to get subtly wrong under time pressure and hard to debug live. Middleware checks are fast to write and fast to fix. |
| 5 | Long-duration competitions (rangoli, football, etc.) | Single **result entry per event** (position + points), not multi-round tracking | Multi-round scoring (heats, finals) is a real feature but not needed for a working demo. |

**Two different QR codes — don't conflate these:**
- **QR Type 1 – "Form Access QR"**: generated the moment admin creates an event. Encodes the registration page URL (`/events/:eventId/register`). Put this on posters/screens so people can scan to register.
- **QR Type 2 – "Check-in Ticket QR"**: generated per-registration, unique to each person/team. Encodes a random `checkin_token`. This is what admin scans *at the venue* to mark attendance. This is the "rapid on-site check-in" from the problem statement.

---

## 2. Team Role Split (4-5 people)

| Role | Owns | 
|---|---|
| **Backend Lead** | Express API, Supabase service-role integration, auth/role middleware, QR generation + validation logic |
| **Frontend – Admin** | Login, create-event form, QR display, scanner/check-in page, results entry, admin dashboard |
| **Frontend – User** | Login/signup, browse events, registration form, "My Ticket" QR page, leaderboard view |
| **DB / DevOps** | Supabase schema + seed data, env vars, deployment (Vercel/Render), notification send function |
| **5th (Integration/QA)** | Wires frontend↔backend together, end-to-end testing, demo data seeding, owns the pitch/demo script |

If you're only 4 people, fold "Integration/QA" duties into whoever finishes their track first — don't skip it, it's what prevents a broken demo.

---

## 3. Database Schema (Supabase / Postgres)

```
profiles
  id            uuid PK  (= auth.users.id)
  full_name     text
  usn           text unique
  email         text
  phone         text
  dept          text default 'CSE'      -- single dept for now, ready for more later
  role          text check in ('admin','user') default 'user'
  created_at    timestamptz default now()

events
  id              uuid PK default gen_random_uuid()
  title           text
  description     text
  venue           text
  event_type      text check in ('scheduled','competition')  -- orientation vs rangoli/football etc
  start_time      timestamptz
  end_time        timestamptz
  is_team_event   boolean default false
  max_team_size   int default 1
  points_map      jsonb   -- e.g. {"1":100,"2":70,"3":50,"participation":10}
  created_by      uuid FK -> profiles.id
  created_at      timestamptz default now()

registrations
  id              uuid PK default gen_random_uuid()
  event_id        uuid FK -> events.id
  user_id         uuid FK -> profiles.id      -- registrant / team leader
  team_name       text nullable
  checkin_token   uuid default gen_random_uuid() unique   -- encoded in Ticket QR
  checked_in      boolean default false
  checked_in_at   timestamptz nullable
  created_at      timestamptz default now()
  unique(event_id, user_id)                   -- no duplicate registrations

team_members            -- only populated when is_team_event = true
  id                uuid PK
  registration_id   uuid FK -> registrations.id
  name              text
  usn               text
  phone             text

results
  id                uuid PK
  event_id          uuid FK -> events.id
  registration_id   uuid FK -> registrations.id
  position          int nullable         -- 1, 2, 3...
  points_awarded    int default 0
  is_winner         boolean default false
  announced_at      timestamptz default now()
  unique(event_id, registration_id)

notifications
  id                uuid PK
  registration_id   uuid FK -> registrations.id
  type              text check in ('reminder','result','general')
  message           text
  scheduled_at      timestamptz nullable
  sent              boolean default false
  sent_at           timestamptz nullable
  created_at        timestamptz default now()
```

**Leaderboard is a query, not a stored table:**
```sql
-- Per-event
SELECT COALESCE(r.team_name, p.full_name) AS participant, res.points_awarded, res.position
FROM results res
JOIN registrations r ON res.registration_id = r.id
JOIN profiles p ON r.user_id = p.id
WHERE res.event_id = $1
ORDER BY res.points_awarded DESC;

-- Overall
SELECT COALESCE(r.team_name, p.full_name) AS participant, SUM(res.points_awarded) AS total_points
FROM results res
JOIN registrations r ON res.registration_id = r.id
JOIN profiles p ON r.user_id = p.id
GROUP BY participant
ORDER BY total_points DESC;
```
Turn both into a Supabase **view** (`leaderboard_overall`) so the frontend can subscribe to it via Supabase Realtime and update without polling.

**Admin accounts:** don't build an admin-signup flow. Seed 1-2 admin rows directly in Supabase SQL editor (`update profiles set role='admin' where email = '...'`). Saves you a whole feature.

---

## 4. Phase-Wise Plan (targets ~7 hrs — compress or stretch by ±1hr as needed)

### Phase 0 — Kickoff & Setup (0:00 – 0:30) — everyone
- [ ] GitHub repo, branch protection on `main`
- [ ] Supabase project created, connection keys shared securely (never commit the service-role key)
- [ ] Vite React app + Express app skeletons pushed
- [ ] Confirm schema above, adjust if needed, lock it — schema churn later is the #1 time-killer

### Phase 1 — Foundations (0:30 – 1:30) — parallel
- **DB/DevOps:** create all tables in Supabase, enable Auth, seed 1 admin + 1 test user
- **Backend:** Express skeleton, Supabase client (service role), middleware to verify Supabase JWT + check role
- **Frontend x2:** routing (React Router), login/signup pages wired to Supabase Auth, protected-route wrapper (admin vs user redirect)

**✅ Checkpoint @1:30:** both logins work and redirect to the correct dashboard.

### Phase 2 — Core Admin + User Flows (1:30 – 3:00) — parallel
- **Backend:** `POST/GET /api/events`, `POST /api/events/:id/register`, QR generation (`qrcode` npm package) for Form Access QR
- **Frontend-Admin:** Create Event form (title, venue, type, start/end time, team toggle, points map) → renders the Form QR immediately after save
- **Frontend-User:** browse/list events, event detail page, registration form (name/USN/phone auto-filled, team fields if applicable)
- **DB:** finalize `team_members` handling, add indexes on `event_id`, `user_id`

**✅ Checkpoint @3:00:** admin creates an event and sees a QR; a user can register for it.

### Phase 3 — Check-in Loop (3:00 – 4:00)
- **Backend:** `POST /api/checkin` — validates `checkin_token`, sets `checked_in = true`
- **Frontend-User:** "My Ticket" page rendering the personal Ticket QR
- **Frontend-Admin:** scanner page using a camera QR-scan library (e.g. `html5-qrcode`) → calls check-in endpoint, shows success/already-checked-in/invalid states
- **Integration/QA:** test on an actual phone camera early — browser camera permission issues are the classic last-minute surprise

**✅ Checkpoint @4:00:** register → get ticket → admin scans → attendance flips to true, live.

### Phase 4 — Points, Results, Leaderboard (4:00 – 5:00)
- **Backend:** `POST /api/results`, `GET /api/leaderboard?event_id=` (per-event or overall)
- **Frontend-Admin:** "Enter Results" screen — pick event, assign position/points per team/participant, mark winner
- **Frontend (shared):** Leaderboard page, two tabs: *This Event* / *Overall*; use Supabase Realtime subscription on the `results` table (or 10s polling if Realtime setup is slowing you down) so it updates without refresh

**✅ Checkpoint @5:00:** admin announces a winner, leaderboard reflects it immediately.

### Phase 5 — Notifications + Admin Dashboard (5:00 – 6:00)
- **Backend:** notification send function using Resend or Nodemailer — for demo, admin panel gets a **"Send Reminder Now"** button per event that emails all registrants for that event (see §5 for the real version)
- **Frontend-Admin:** dashboard summary cards — total events, total registrations, checked-in %, upcoming event countdown
- **Everyone else:** bug bash on everything built so far

**✅ Checkpoint @6:00:** feature-complete. Nothing new after this — only fixes and polish.

### Phase 6 — Polish + Demo Prep (6:00 – 7:00, use remaining buffer to 8:00)
- [ ] Consistent styling, loading states, error toasts, empty states
- [ ] Mobile responsiveness pass (students will register from phones — this matters more than desktop polish)
- [ ] Seed realistic demo data: 3-4 events (mix of both types), 15-20 fake registrations, some checked in, a couple with results already entered
- [ ] Full dry-run of the demo script (§6) start to finish
- [ ] Deploy if time allows (Vercel for frontend, Render/Railway for backend) — otherwise run locally, that's fine too

---

## 5. Notifications — the real version (for after the hackathon, don't build now)

What you build today: a callable function `sendReminder(eventId)` that queries all `registrations` for that event and emails each registrant.

To make it truly "a day before" later: wrap that same function in a Supabase **Edge Function**, triggered by **pg_cron** running hourly, querying `events where start_time between now()+23h and now()+25h`. ~15 lines of SQL + one cron schedule. Don't touch this today — the manual button proves the same mechanism live.

---

## 6. Demo Script (~2.5 min)

1. **Problem** (10s) — manual registration + check-in chaos at college events
2. **Admin creates an event live** (30s) — QR appears instantly
3. **Switch to "student" phone** (30s) — register, get personal ticket QR
4. **Admin scans the ticket** (20s) — camera scan, instant check-in confirmation
5. **Admin enters results** for a pre-seeded finished event (20s) — winner announced
6. **Leaderboard updates live** (30s) — show per-event tab, then overall tab
7. **Close** (20s) — mention the reminder-notification mechanism + what you'd add with more time (multi-dept, real scheduling, custom form builder)

---

## 7. Env Vars Checklist

**Frontend (.env):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`
**Backend (.env):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (never expose this to frontend), `PORT`, email API key (Resend or Gmail app password)

---

## 8. Pitfalls to Avoid

- Never ship the `service_role` key to the frontend — it bypasses every permission check
- Lock the DB schema at the end of Phase 0; changing table shape mid-build cascades into every layer
- Test QR scanning on a real phone camera by Phase 3, not at 7:30
- Keep the registration form short — every extra field costs you build time now and completion time on demo day
- Seed demo data *before* the last hour, not during it
- Keep `main` always demoable — merge small, merge often, don't let 4 people sit on giant unmerged branches until hour 6

---

## Stretch Goals (only if you finish early)
- Real pg_cron scheduled reminders
- True per-event custom form fields (dynamic form builder)
- Multi-department support + dept-level leaderboard
- Individual check-in for team members (not just the team leader)
- CSV export of registrations/leaderboard
