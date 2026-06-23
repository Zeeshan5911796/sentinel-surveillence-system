# Shop Surveillance System — MVP Design (PRD)

**Date:** 2026-05-15
**Author:** brainstormed with Claude
**Status:** Approved — ready for implementation plan
**Target:** FYP committee demo

---

## 1. Overview

A web-based shop surveillance system that streams a single camera, runs YOLO weapon and trespassing detection in real time, alerts the shop owner via email and in-app notification on detection, stores 10-second event clips for playback, and manages employee attendance via a stubbed facial-recognition flow.

This MVP targets a single-shop, single-camera deployment running entirely on the demo laptop. Multi-tenant, multi-camera, and real face-recognition are out of scope.

### Goals
1. Cover the modules listed in the FYP documentation: user management, weapon detection, trespassing detection, alerts, recordings, attendance, admin management.
2. Be demonstrable end-to-end in 5-7 minutes.
3. Use proven, simple tech: Next.js + MongoDB + Prisma + a thin Python sidecar for ML.
4. Keep schema ownership in one place (Prisma).

### Non-goals
- Production deployment, multi-tenancy, scaling beyond one camera.
- Real facial recognition for attendance (stubbed).
- Continuous video recording (event clips only).
- Forgot-password email flow (admin resets manually).
- Mobile-native apps (web-responsive only).

---

## 2. Scope (MVP modules)

| # | Module | Status | Notes |
|---|---|---|---|
| 1 | Auth (Admin / Shop Owner / Employee) | In | NextAuth.js v5, credentials provider, JWT sessions |
| 2 | Admin user management | In | Create/edit/delete users; reset passwords |
| 3 | Live surveillance | In | MJPEG embed, both detectors run simultaneously |
| 4 | Weapon detection | In | Existing `weapon_detection.pt`, webhook events |
| 5 | Trespassing detection | In | Existing `trespassing_detection.pt`, full-frame ROI |
| 6 | Detection events log | In | Filter by type/date, paginated table |
| 7 | Recordings (event clips) | In | 10s clip per event, grid view + playback |
| 8 | Email alerts | In | SMTP from Next.js after webhook |
| 9 | In-app notifications | In | Bell badge with unread count; polling |
| 10 | Employee attendance | Stubbed | UI + flow built; recognition mocked with manual button |
| 11 | Edit profile (password change) | In | Per doc UC-2/UC-12 |
| 12 | Help page | In | Static markdown |
| — | Forgot password | Cut | Admin manually resets |
| — | Multi-shop / multi-camera | Cut | Single shop, single camera |
| — | Continuous video recording | Cut | Event clips only |
| — | Cloudinary | Cut | Local `public/uploads/` |
| — | Polygon ROI picker | Cut | Trespassing uses full frame |

---

## 3. System Architecture

### 3.1 Processes

```
┌──────────────────────────────────────────────────────────────┐
│                    Demo laptop (localhost)                    │
│                                                               │
│  ┌──────────────────────┐         ┌────────────────────────┐ │
│  │  Next.js (port 3000) │         │  Python (port 5000)    │ │
│  │  ─ App Router        │         │  ─ Flask                │ │
│  │  ─ NextAuth v5       │         │  ─ ultralytics (YOLO)   │ │
│  │  ─ Prisma → Mongo    │         │  ─ supervision          │ │
│  │  ─ shadcn/ui         │         │  ─ opencv-python        │ │
│  │  ─ public/uploads/   │         │  ─ Rolling 5s buffer    │ │
│  └──────────┬───────────┘         └───────────┬────────────┘ │
│             │                                 │              │
│             └─────────────┐    ┌──────────────┘              │
│                           ▼    ▼                             │
│                ┌──────────────────────┐                      │
│                │   USB webcam (cv2)   │                      │
│                └──────────────────────┘                      │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
                ┌──────────────────────┐
                │   MongoDB Atlas      │
                │   (free tier, cloud) │
                └──────────────────────┘
```

### 3.2 Tech stack

**Webapp (`webapp/`):**
- Next.js 15 (App Router, TypeScript, no `src/`)
- Tailwind CSS + shadcn/ui
- NextAuth.js v5 (Auth.js) — credentials provider, JWT sessions
- Prisma (MongoDB provider)
- bcryptjs (password hashing)
- nodemailer (SMTP email alerts)
- zod (input validation)

**Detection service (`detection-service/`):**
- Python 3.11
- Flask 3.x
- ultralytics 8.x (YOLO)
- supervision 0.24.x
- opencv-python 4.10.x
- requests (webhook)
- python-dotenv

**Database:** MongoDB Atlas (free M0 tier).
**Object storage:** Local `webapp/public/uploads/<eventId>/`.

### 3.3 Communication

| Direction | Channel | Auth | Purpose |
|---|---|---|---|
| Browser → Python `:5000/video_feed` | MJPEG (HTTP long-poll) | None (local-only) | Live stream |
| Python → Next.js `:3000/api/internal/detection-event` | HTTP POST (multipart) | `x-webhook-secret` header | Detection events + clip + snapshot |
| Next.js → Python `:5000/control/*` | HTTP POST/GET | Shared local network only | Start/stop, status |
| Both → MongoDB Atlas | TCP+TLS | DB user/pass | Only Next.js writes; Python has no DB access |

### 3.4 Python detection service internals

Single background thread runs the frame loop:

```python
cap = cv2.VideoCapture(CAMERA_INDEX)
buffer = RollingBuffer(seconds=5, fps=30)
cooldown = {"weapon": 0, "trespassing": 0}

while running:
    frame = cap.read()
    weapon = weapon_model(frame)
    trespass = trespass_model(frame)
    annotated = annotate(frame, weapon, trespass)
    buffer.push(annotated)
    latest_frame = annotated     # consumed by MJPEG endpoint

    for det_type, dets in [("weapon", weapon), ("trespassing", trespass)]:
        conf = max_confidence(dets)
        if conf > THRESHOLD[det_type] and time.time() > cooldown[det_type]:
            cooldown[det_type] = time.time() + COOLDOWN_SECS
            spawn_thread(handle_event, det_type, conf, buffer.snapshot())
```

The MJPEG endpoint reads `latest_frame` written by the loop, not its own `VideoCapture`, fixing the single-client bug in the original scripts.

`handle_event` (separate thread): collects 5 more seconds of frames, encodes MP4 (`cv2.VideoWriter`, `mp4v`) and JPEG snapshot, POSTs multipart to webhook with `x-webhook-secret` header, retries 3× on failure.

### 3.5 Project layout

```
/home/sherryy/Code/FYP/
├── webapp/                          # Next.js
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx
│   │   ├── admin/
│   │   │   ├── users/
│   │   │   └── audit/
│   │   ├── dashboard/
│   │   │   ├── page.tsx             # live feed
│   │   │   ├── events/
│   │   │   ├── recordings/
│   │   │   └── attendance/
│   │   ├── me/
│   │   │   ├── attendance/
│   │   │   └── profile/
│   │   ├── help/
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/
│   │   │   ├── internal/
│   │   │   │   └── detection-event/
│   │   │   ├── control/
│   │   │   │   ├── start/
│   │   │   │   ├── stop/
│   │   │   │   └── status/
│   │   │   └── notifications/
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                      # shadcn primitives
│   │   ├── live-feed.tsx
│   │   ├── surveillance-toggle.tsx
│   │   ├── recent-alerts.tsx
│   │   ├── notification-bell.tsx
│   │   └── …
│   ├── lib/
│   │   ├── auth.ts                  # NextAuth config
│   │   ├── prisma.ts
│   │   ├── email.ts
│   │   └── webhook-secret.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── public/uploads/              # event snapshots + clips
│   ├── middleware.ts
│   ├── .env.local
│   └── package.json
├── detection-service/               # Python
│   ├── main.py
│   ├── detectors.py
│   ├── recorder.py
│   ├── webhook.py
│   ├── config.py
│   ├── models/
│   │   ├── weapon_detection.pt
│   │   └── trespassing_detection.pt
│   ├── test-clips/                  # demo rehearsal videos
│   ├── requirements.txt
│   └── .env
├── docs/superpowers/specs/
│   └── 2026-05-15-shop-surveillance-mvp-design.md
└── start.sh                         # convenience: start both processes
```

The existing root-level `weapon_detection_local.py`, `trespassing_detection_local.py`, and `.pt` files will be moved into `detection-service/` during phase 1.

---

## 4. Data Model

Prisma schema (MongoDB provider) — 4 models.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

enum Role              { ADMIN  SHOP_OWNER  EMPLOYEE }
enum EventType         { WEAPON  TRESPASSING }
enum AttendanceMethod  { MOCK_RECOGNITION  MANUAL }

model User {
  id             String       @id @default(auto()) @map("_id") @db.ObjectId
  email          String       @unique
  username       String       @unique
  fullName       String
  passwordHash   String
  role           Role
  phone          String?
  employeeId     String?                          // NOT @unique — see note below
  alertEmail     Boolean      @default(false)     // default false; seed sets true only for ADMIN + SHOP_OWNER
  lastSeenAt     DateTime?
  attendance     Attendance[]
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
}

model DetectionEvent {
  id           String     @id @default(auto()) @map("_id") @db.ObjectId
  eventType    EventType
  confidence   Float
  detectedAt   DateTime
  snapshotUrl  String
  clipUrl      String
  emailSent    Boolean    @default(false)
  createdAt    DateTime   @default(now())

  @@index([detectedAt])
  @@index([eventType, detectedAt])
}

model Attendance {
  id        String              @id @default(auto()) @map("_id") @db.ObjectId
  userId    String              @db.ObjectId
  user      User                @relation(fields: [userId], references: [id])
  date      DateTime
  clockIn   DateTime?
  clockOut  DateTime?
  method    AttendanceMethod
  createdAt DateTime            @default(now())

  @@unique([userId, date])
  @@index([date])
}

model AuditLog {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  actorId   String   @db.ObjectId
  action    String
  target    String?
  metadata  Json?
  createdAt DateTime @default(now())

  @@index([createdAt])
}
```

### 4.1 Design choices

- **No `Shop` entity.** Single-shop MVP.
- **No `Recording` entity.** A recording IS the clip on a `DetectionEvent`.
- **No `Notification` entity.** Notifications derived from `DetectionEvent`. Unread count = `events where detectedAt > user.lastSeenAt`. Visiting the notifications page sets `lastSeenAt = now()`.
- **No `SurveillanceState` entity.** Python is authoritative; Next.js queries `/control/status`.
- **`AuditLog`** for user CRUD by admin. `actorId` is a bare `ObjectId` with no `@relation` — audit rows must survive user deletion.
- **`employeeId` is not DB-unique.** MongoDB unique indexes treat `null` as a value, so two non-employees would collide. Uniqueness for employees is enforced in the create-user server action via a `prisma.user.findFirst({ where: { employeeId } })` pre-check.
- **`Attendance.date` is a UTC `Date` truncated to local-shop midnight in Asia/Karachi (UTC+5).** A `lib/dates.ts` helper (`toShopDay(date: Date): Date`) is the single source for this conversion. `@@unique([userId, date])` then correctly enforces one row per employee per local day.
- **Cascade delete is NOT automatic.** Prisma's `onDelete: Cascade` is a no-op on MongoDB. The delete-user server action must explicitly run `prisma.attendance.deleteMany({where:{userId}})` before `prisma.user.delete(...)`, wrapped in `prisma.$transaction()`.
- **`detectedAt` vs `createdAt`.** `detectedAt` is the original detection timestamp from Python (used for sorting, filtering, "Recent alerts"). `createdAt` is the DB row creation time (typically ~5s later after clip collection). All UI sorts/filters use `detectedAt`.

### 4.2 Seed data

`prisma/seed.ts` creates:
- 1 admin: `admin@demo.local` / `admin123` — `alertEmail=true`
- 1 shop owner: `owner@demo.local` / `owner123` — `alertEmail=true`
- 3 employees: `emp1@demo.local`, `emp2@demo.local`, `emp3@demo.local` / `emp123` — `alertEmail=false`, `employeeId` set to `EMP001`, `EMP002`, `EMP003`

Passwords bcrypt-hashed at seed.

Plus a small set of seed `DetectionEvent` rows (3-5 historical events with placeholder media) so the events / recordings pages aren't empty on first load during demo.

---

## 5. Auth & Authorization

### 5.1 Library
NextAuth.js v5 (Auth.js) credentials provider with JWT sessions. bcryptjs for password hashing.

### 5.2 Login
Single `/login` page accepting username or email + password. On success, JWT cookie carrying `{ userId, role, fullName }`. Sessions last 7 days.

### 5.3 Role boundaries

| Role | Can access |
|---|---|
| ADMIN | `/admin/*`, all `/dashboard/*` views, all settings |
| SHOP_OWNER | `/dashboard/*` (live feed, events, recordings, attendance, manage employees) |
| EMPLOYEE | `/me/*` (clock in/out, own attendance, edit profile) |

Enforcement layers:
1. **`middleware.ts`** at the edge — route-prefix → role check; redirects unauthorized.
2. **Server actions / API routes** double-check role via `getServerSession()` before writes.
3. **Webhook route** (`/api/internal/detection-event`) bypasses NextAuth; validates `x-webhook-secret` header against env.

### 5.4 Signup / account creation
- Public signup: **Cut**. Admin is pre-seeded.
- Admin creates SHOP_OWNER and EMPLOYEE accounts via `/admin/users/new`. Form fields:
  - `email` — required, unique, email-format
  - `username` — required, unique, 3-20 chars, alphanumeric + underscore
  - `fullName` — required, 1-100 chars
  - `role` — dropdown: SHOP_OWNER / EMPLOYEE
  - `phone` — optional, free-form string
  - `employeeId` — required only when role=EMPLOYEE; admin-entered short string 1-20 chars (e.g. `EMP001`); uniqueness checked in the server action, not via DB index
- System generates a 10-character random password (alphanumeric); admin sees it once on the success screen and shares it with the user out-of-band.

### 5.5 Other flows
- **Edit profile (UC-2 / UC-12):** Form to change password (requires current), edit `fullName`, `phone`, `alertEmail`.
- **Forgot password (UC-5):** Cut. Admin "Reset password" button in `/admin/users/[id]` generates a new password.
- **Logout (UC-6):** `signOut()` clears cookie, redirects to `/login`.

### 5.6 Password rules
Minimum 6 characters; bcrypt cost 10.

### 5.7 Known security limitations (accepted for MVP)
- MJPEG endpoint on Python is unauthenticated. Acceptable because Python only binds to `localhost` for the demo.
- No CSRF tokens beyond NextAuth defaults.
- No rate limiting on `/login`.

---

## 6. Module Feature Specs

### 6.1 Authentication
- **Page:** `/login`
- **API:** `/api/auth/[...nextauth]`
- **Accept:** Valid creds → role-appropriate landing. Bad creds → inline error. Logout clears session.

### 6.2 Admin Panel
- **Pages:** `/admin/users`, `/admin/users/new`, `/admin/users/[id]`, `/admin/audit`
- **API:** Server actions: create/update/delete user, reset password
- **Accept:** Admin can create SHOP_OWNER or EMPLOYEE; generated password shown once after submit; the delete action explicitly removes the user's attendance rows in the same `$transaction()` (no DB-level cascade — see §4.1); audit log records each action.

### 6.3 Live Surveillance
- **Page:** `/dashboard` (landing for SHOP_OWNER and ADMIN)
- **Components:**
  - `<LiveFeed />` — embeds Python MJPEG (`<img src="${PYTHON_URL}/video_feed?t=${mountedAt}">`) with skeleton fallback; shows "Camera offline" placeholder if `/control/status` returns 503 or fails. The `t=` query parameter is a cache-buster set on each mount so the browser re-establishes the long-poll connection cleanly (working around MJPEG-in-`<img>` reconnect quirks)
  - `<SurveillanceToggle />` — Start/Stop button; queries `/control/status` on mount and re-polls every 5s as part of the dashboard heartbeat
  - `<RecentAlerts />` — last 5 events, polls every 5s (same heartbeat as toggle and bell, single interval shared via React context to avoid three timers). Visible to ADMIN and SHOP_OWNER; not rendered for EMPLOYEE (employees don't access `/dashboard`)
- **API:** `POST /api/control/start`, `POST /api/control/stop`, `GET /api/control/status` — all proxy to Python and require an authenticated session (SHOP_OWNER or ADMIN)
- **Accept:** Stream loads within 3s on a healthy network; toggle reflects Python state; recent alerts panel updates within 5s of new event.

### 6.4 Detection Events Log
- **Pages:** `/dashboard/events`, `/dashboard/events/[id]`
- **Filters:** Type (weapon / trespassing / all), date range, confidence ≥ X
- **Components:** Server-rendered table with pagination (20/page); thumbnail preview; detail page shows annotated snapshot + clip player
- **Accept:** Renders ≥100 events in under 1s; filters update via URL search params.

### 6.5 Recordings
- **Page:** `/dashboard/recordings`
- A different view of the same `DetectionEvent` data, grouped by date with clip player inline.
- **Accept:** Grid loads clips; clicking opens playback in `<video>` element with controls.

### 6.6 Detection Webhook + Email Alerts
- **API:** `POST /api/internal/detection-event` (multipart, secret-gated). Implemented as an App Router route handler that streams the request body to disk rather than buffering via `req.formData()`.
- **Media constraints:** clip target ≤ 3 MB, snapshot target ≤ 200 KB. Python encodes clips at 480p × 15 fps with mp4v codec (separate from inference FPS of 30). Snapshot JPEG quality 85.
- **Flow:**
  1. Validate `x-webhook-secret` header against `WEBHOOK_SECRET` env
  2. Create `DetectionEvent` row (`emailSent=false`, URLs initially empty strings)
  3. Stream uploaded files to `public/uploads/<eventId>/snapshot.jpg` and `public/uploads/<eventId>/clip.mp4`
  4. Update event row with `snapshotUrl=/uploads/<eventId>/snapshot.jpg`, `clipUrl=/uploads/<eventId>/clip.mp4`
  5. Fire-and-forget email to users where `alertEmail=true`; set `emailSent=true` on success
- **Accept:** Event appears in DB within 500ms of webhook; email arrives within 30s; SMTP failure logs but doesn't fail the request. Event detail page shows a "Resend alert" button when `emailSent=false`.

### 6.7 In-app Notifications
- **Components:** `<NotificationBell />` rendered in header only for ADMIN and SHOP_OWNER (employees don't see security alerts); polls `/api/notifications/unread-count` every 5s using the shared dashboard heartbeat
- **Page:** `/dashboard/notifications` — full list, marks all as seen via `lastSeenAt = now()`
- **Accept:** New event increments unread badge within 5s for owner/admin sessions; visiting page clears badge; employee sessions never see the bell.

### 6.8 Employee Attendance (stubbed recognition)
- **Pages:**
  - `/me/attendance` — own attendance + "Clock In / Clock Out" button
  - `/dashboard/attendance` — owner/admin sees table of all employees × dates
- **API:** Server actions `clockIn()` / `clockOut()` write Attendance row with `method=MOCK_RECOGNITION`
- **UI note:** Label *"Facial recognition demo mode — click to simulate"* so committee knows it's a stub
- **Accept:** Clock-in creates row dated today; second click same day creates clock-out; owner view aggregates correctly across employees.

### 6.9 Profile / Help
- **Pages:** `/me/profile` (edit name, phone, password), `/help` (static markdown)

---

## 7. Python Detection Service Spec

### 7.1 Endpoints

| Endpoint | Method | Request | Response |
|---|---|---|---|
| `/video_feed` | GET | — | `multipart/x-mixed-replace; boundary=frame` MJPEG stream |
| `/control/start` | POST | — | `200 {"running": true}` or `409 {"running": true, "error":"already running"}` |
| `/control/stop` | POST | — | `200 {"running": false}` or `409 {"running": false, "error":"already stopped"}` |
| `/control/status` | GET | — | `200 {"running": bool, "fps": float, "camera_ok": bool}` — returns `503` with the same payload if camera failed to open |

`fps` is a rolling average over the last 30 frames. `camera_ok` reflects the last successful `cap.read()`.

### 7.2 Configuration (`.env`)

```
CAMERA_INDEX=0
WEBHOOK_URL=http://localhost:3000/api/internal/detection-event
WEBHOOK_SECRET=<shared with Next.js>
WEAPON_CONFIDENCE_THRESHOLD=0.50
TRESPASS_CONFIDENCE_THRESHOLD=0.50
COOLDOWN_SECS=20
FPS=30
```

`CAMERA_INDEX` accepts an integer or a file path — passing a video file enables deterministic demo rehearsal.

### 7.3 Dependencies

```
flask==3.0.*
ultralytics==8.3.*
supervision==0.24.*
opencv-python==4.10.*
python-dotenv==1.0.*
requests==2.32.*
```

---

## 8. Error Handling & Edge Cases

| Scenario | Behaviour |
|---|---|
| Webcam unavailable on start | Python `/control/status` returns 503; UI shows "Camera offline" placeholder |
| Python service down | Next.js dashboard banner "Detection service offline" via 5s heartbeat poll |
| MongoDB unreachable | Login fails with friendly message; error boundary rendered |
| Webhook POST fails | Python retries 3× (1s, 2s, 4s); drops event if all retries fail; logs |
| Webhook secret mismatch | 401, logged on Next.js side |
| Disk full / upload write fails | DB row exists with null URLs; UI shows "media unavailable" |
| SMTP failure | Email skipped; event saved with `emailSent=false`; flag visible in events log |
| Multiple clients viewing MJPEG | All share `latest_frame` — no contention |
| Detection during cooldown | Silently skipped (per type) |
| Clock-in twice in one day | Second click treated as clock-out |

---

## 9. Testing Strategy (MVP)

- **Manual smoke test checklist** maintained per module (covers each acceptance criterion above).
- **Python rehearsal:** `test-clips/` directory holds short MP4s with visible weapon/intruder for deterministic demo runs (`CAMERA_INDEX=test-clips/weapon.mp4`).
- **No automated tests for MVP.** Acknowledged gap; out of scope due to time constraints.

---

## 10. Demo Flow

Roughly 5-7 minutes.

1. **Login as admin (~30s).** `/admin/users` list; create a new employee live; show generated password.
2. **Switch to shop owner (~1 min).** Land on `/dashboard`; live feed visible; both detectors active; toggle button; recent alerts.
3. **Trigger a detection (~1 min).** Hold a prop or play test clip → bounding box appears → notification bell ticks → email arrives in inbox.
4. **Events log + recording (~1 min).** `/dashboard/events` with filter; click event → detail with snapshot + 10s clip playback. Then `/dashboard/recordings`.
5. **Attendance (~1 min).** Login as `emp1@demo.local`; clock in (stub label visible); owner sees the new row in `/dashboard/attendance`.
6. **Admin audit (~30s).** `/admin/audit` shows the create-user action from step 1.

### Pre-demo robustness checklist
- Seed events so events page isn't empty.
- Seed at least one event's clip in `/uploads`.
- Webhook secret matches in both `.env`s.
- Camera permission granted to Python beforehand.
- SMTP credentials valid; recipient inbox open.
- Two browser windows ready (regular + private) for role switching.

---

## 11. Open Limitations / Future Work

Items deliberately excluded from MVP. Each is a thin upgrade path post-FYP.

- **Real facial recognition** for attendance (face_recognition / InsightFace pipeline, enrollment UI, encoding storage)
- **Continuous video recording** + Cloudinary upload
- **Polygon ROI picker** for trespassing zone definition in browser
- **Multi-shop & multi-camera** support (introduce `Shop` and `Camera` entities)
- **Forgot-password email reset**
- **Automated test coverage** (unit + Playwright e2e)
- **Production deployment** (Vercel + Render/Fly + Atlas)
- **Mobile-native apps**
- **Rate limiting and CSRF hardening**

### 11.1 Pre-build cleanup (must happen before phase 1)

- **Rotate the leaked Gmail App Password.** The existing `weapon_detection_local.py` and `trespassing_detection_local.py` contain `SENDER_PASSWORD = "mobf ynht rvks pbqc"` in plaintext. Before any commit:
  1. Revoke that App Password in the Google account
  2. Generate a fresh one
  3. Store it in `webapp/.env.local` only — never in code or `detection-service/`
  4. SMTP sending moves to Next.js (per §6.6); Python no longer needs SMTP creds at all

---

## 12. Implementation Phasing (preview — superseded by writing-plans output)

Orientation only; the authoritative plan will be produced by the `writing-plans` skill.

1. Bootstrap Next.js + Tailwind + shadcn + Prisma + NextAuth
2. Seed users; login + role-based middleware working
3. Admin user management
4. Python service refactor: single frame loop, both detectors, MJPEG fix
5. Webhook endpoint in Next.js; Python POSTs events; live feed embed
6. Events log + recordings pages
7. Email alerts + in-app notifications
8. Attendance (stubbed)
9. Profile, help, polish, demo seed data, dress rehearsal

---

## 13. Known Quirks, Gotchas & Operational Notes

Collected here so implementation doesn't get surprised.

### 13.1 Browser support
Target browser: **Chromium-based** (Chrome / Edge / Brave), latest stable. Firefox should also work for MJPEG and modern CSS but isn't a test target. Safari is unsupported for the demo.

### 13.2 MJPEG reconnect quirks
Browsers hold the MJPEG long-poll connection open indefinitely on an `<img>` tag. Tab background-throttling, sleep/wake, or network blips can leave the stream frozen with no error event. Mitigations in §6.3: cache-buster query param per component mount; `<LiveFeed />` exposes a "Reconnect" button that remounts the `<img>`.

### 13.3 Process startup ordering
Python must POST to a Next.js endpoint that may not yet be listening. The `start.sh` convenience script brings up Next.js first, polls `http://localhost:3000/api/health` until 200 (a new trivial endpoint), then starts Python. Manual two-terminal startup must follow the same order.

### 13.4 Camera handle on stop/restart
After `/control/stop`, OpenCV releases the camera handle but the OS may keep it briefly. Calling `/control/start` immediately afterward can fail with "camera busy". The Python service inserts a 500ms grace period in `start()` before re-opening the device.

### 13.5 Webhook payload size & route handler
Multipart payloads up to ~5 MB. The webhook route handler reads the request body as a stream (`request.body` `ReadableStream` piped via Node `fs.createWriteStream`) rather than `request.formData()`, which buffers everything in memory. This avoids hitting practical Node memory limits and avoids the framework's own thresholds.

### 13.6 SurveillanceState is non-persistent
A Python crash/restart wipes the running state — surveillance always boots in "running" state on Python startup. Acceptable for MVP demo; if persistence is needed later, add a small `SurveillanceState` model.

### 13.7 Local-only assumptions
All addresses are `http://localhost:*`. The webhook secret is shared via env files only. No TLS anywhere. If anyone wants to demo over a tunnel (ngrok, cloudflared), the secret and CORS handling become real concerns — out of scope.
