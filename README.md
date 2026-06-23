# Sentinel — Shop Surveillance System

Final Year Project · GCUF · June 2026

Real-time shop surveillance with YOLO-based weapon and trespassing detection, fed through a web dashboard for shop owners. The system streams a live camera feed, raises in-app and email alerts on detection, stores 10-second event clips with annotated snapshots, and manages employee attendance via a stubbed facial-recognition flow.

---

## What it does

| Capability | How |
|---|---|
| **Live surveillance** | YOLO inference on every frame, MJPEG stream consumed by browser `<img>` |
| **Weapon detection** | Custom-trained `weapon_detection.pt` — knife / pistol classes routed to weapon events |
| **Trespassing detection** | Person / person-like classes routed to trespassing events |
| **Real-time alerts** | Push to dashboard (5s heartbeat) + email (nodemailer + Gmail SMTP) |
| **Event playback** | 10-second clip per event (~5s pre-buffer + 5s post-detection), annotated snapshot |
| **Attendance** | Employee clock-in/out (stubbed face-recognition with manual button) |
| **Admin** | User CRUD with audit log, role-based access (Admin / Shop Owner / Employee) |

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                       Demo laptop (localhost)                       │
│                                                                     │
│  ┌──────────────────────┐         ┌──────────────────────────────┐ │
│  │  Next.js (port 3000) │◄────────┤  Python detection (port 5000) │ │
│  │  ─ App Router        │ webhook │  ─ Flask                       │ │
│  │  ─ NextAuth v5       │  POST   │  ─ ultralytics (YOLO)          │ │
│  │  ─ Prisma → Mongo    │         │  ─ supervision                 │ │
│  │  ─ shadcn/ui         ├────────►│  ─ opencv-python               │ │
│  │  ─ public/uploads/   │ MJPEG   │  ─ Rolling 5s buffer           │ │
│  └──────────┬───────────┘ in img  └────────────┬─────────────────┘ │
│             │                                  │                   │
│             └──────────────┐  ┌────────────────┘                   │
│                            ▼  ▼                                    │
│                ┌──────────────────────┐                            │
│                │   USB webcam (cv2)   │                            │
│                └──────────────────────┘                            │
└────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
                ┌──────────────────────┐
                │   MongoDB Atlas      │
                │  (free M0 tier)      │
                └──────────────────────┘
```

The Python service handles all ML/streaming. On every detection it POSTs a multipart webhook (snapshot + clip + metadata) to Next.js, which writes to MongoDB, saves files under `webapp/public/uploads/<eventId>/`, and fires off the email alert.

---

## Tech stack

**Webapp** — Next.js 15 (App Router, TypeScript), Tailwind CSS, shadcn/ui (base-nova style), NextAuth.js v5 (credentials + JWT), Prisma (MongoDB provider), bcryptjs, nodemailer, zod, date-fns-tz.

**Detection service** — Python 3.12, Flask 3, ultralytics 8.x (YOLO), supervision 0.27, opencv-python 4.x, python-dotenv, requests.

**Design system** — Wise-inspired (lime-green CTAs `#9fe870`, sage canvas `#e8ebe6`, ink text `#0e0f0c`, 24 px pill radii). Fonts: DM Sans (UI), Manrope (display), IBM Plex Mono (data). Light + dark mode via `next-themes`.

**Database** — MongoDB Atlas free tier. Single shop, single camera.
**Media storage** — Local `webapp/public/uploads/<eventId>/` (no cloud storage in MVP).

---

## Quick start (already-configured machine)

```bash
./start.sh
```

Boots both services, polls `/api/health` until Next.js is ready, then launches Python. Tails the detection log. Open <http://localhost:3000/login>.

Stop with `./start.sh stop`.

For a **first-time setup on a new machine** see [`HANDOFF.md`](./HANDOFF.md).

---

## Demo credentials

| Role | Username (or email) | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Shop Owner | `owner` (or the configured alert email) | `owner123` |
| Employee | `emp1` / `emp2` / `emp3` | `emp123` |

Login accepts either username or email.

---

## Repo layout

```
FYP/
├── webapp/                      # Next.js webapp
│   ├── app/                     # App Router (auth, admin, dashboard, me, api)
│   ├── components/              # Design system + shadcn primitives
│   ├── lib/                     # Prisma client, auth, server actions, email
│   ├── prisma/                  # schema.prisma + seed.ts
│   └── public/uploads/          # event snapshots + clips (gitignored)
├── detection-service/           # Python sidecar
│   ├── main.py                  # Flask app + frame loop
│   ├── detectors.py             # YOLO model wrappers + class routing
│   ├── recorder.py              # Rolling buffer + clip writer
│   ├── webhook.py               # Multipart POST to Next.js
│   ├── config.py
│   ├── models/                  # *.pt weights
│   └── test-clips/              # demo rehearsal videos
├── design-mockups/              # Standalone HTML mockups + design tokens
├── docs/superpowers/specs/      # PRD / design spec
├── start.sh                     # one-command boot script
├── README.md
└── HANDOFF.md                   # new-machine setup walkthrough (AI-friendly)
```

---

## Spec

The full PRD lives at `docs/superpowers/specs/2026-05-15-shop-surveillance-mvp-design.md`. It documents scope, data model, auth flows, error handling, demo flow, and explicit non-goals.

---

## Authors

- Nida Tariq
- Mariyam Khalid

Supervisor: Dr. Maryam Rehman, Department of Information Technology, Government College University Faisalabad.
