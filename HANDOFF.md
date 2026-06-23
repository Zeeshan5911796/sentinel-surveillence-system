# Handoff — Sentinel Surveillance · New-Machine Setup

> Written so an LLM coding agent (or a human following step-by-step) can take this repo from `git clone` to a running demo. Each step lists what to do, what to verify, and what to do if it fails.

This is a **two-process system**: a Next.js webapp (port 3000) and a Python detection service (port 5000). You'll set up both, plus their external dependencies (MongoDB Atlas, Gmail App Password).

---

## 0 · Prerequisites

Confirm these are installed on the target machine. Install whatever's missing before proceeding.

| Tool | Version | How to install (Ubuntu/Debian) | Check |
|---|---|---|---|
| Node.js | ≥ 20 | `curl -fsSL https://deb.nodesource.com/setup_20.x \| sudo bash - && sudo apt install -y nodejs` | `node --version` |
| npm | ≥ 10 | ships with Node | `npm --version` |
| Python | ≥ 3.10 | `sudo apt install python3 python3-venv python3-pip` | `python3 --version` |
| git | any | `sudo apt install git` | `git --version` |
| curl | any | `sudo apt install curl` | `curl --version` |
| (optional) `gh` | latest | `sudo apt install gh` | `gh --version` |

**Camera:** a USB webcam at `/dev/video0`. Verify with `ls /dev/video*`. The Python service expects index `0` by default but can be pointed at a video file (see §6.5).

---

## 1 · Clone

```bash
git clone <your-repo-url> sentinel
cd sentinel
```

Verify the repo layout matches the tree in `README.md`. Specifically these must exist:
- `webapp/package.json`
- `detection-service/main.py`, `detection-service/models/*.pt`
- `start.sh`

---

## 2 · MongoDB Atlas — set up the database

The webapp uses MongoDB Atlas (free tier) — no local mongod needed.

1. Create a free account at <https://cloud.mongodb.com> if you don't have one.
2. Create a free **M0** cluster (any region close to you).
3. Under **Database Access** → create a database user with a password. Save both.
4. Under **Network Access** → add `0.0.0.0/0` (allow from anywhere — fine for a demo machine).
5. Click **Connect** → **Drivers** → **Node.js** → copy the connection string. It looks like:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
6. **Insert a database name** before the `?`:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/shop_surveillance?retryWrites=true&w=majority&appName=Cluster0
   ```
   Without a database name in the path, Prisma will throw `Invalid datasource URL`.

Keep this string. You'll paste it into `webapp/.env.local` in §4.

---

## 3 · Gmail App Password — for detection email alerts

The webapp sends detection alerts via Gmail SMTP. You need a **Gmail App Password** (not the regular account password).

1. The sending Google account must have **2-Step Verification** enabled. Enable it at <https://myaccount.google.com/security> if it isn't.
2. Go to <https://myaccount.google.com/apppasswords>.
3. Create a new app password — label it "Sentinel". Google generates a 16-character password like `abcd efgh ijkl mnop`.
4. Save it. You'll paste it into `webapp/.env.local` in §4.

You'll need three pieces:
- The sending Gmail address (e.g. `you@gmail.com`) — goes into `SMTP_USER` and `SMTP_FROM`.
- The app password — goes into `SMTP_PASSWORD`.
- The **recipient** address (where alerts arrive — can be the same Gmail or a different inbox you have access to).

---

## 4 · Configure the webapp

```bash
cd webapp
cp .env.local.example .env.local
```

Then edit `.env.local` and fill in the placeholders. The required keys:

```ini
# MongoDB (from §2 — make sure /shop_surveillance is in the path)
DATABASE_URL="mongodb+srv://USER:PASS@HOST/shop_surveillance?retryWrites=true&w=majority&appName=Cluster0"

# NextAuth — generate a fresh random secret
NEXTAUTH_SECRET="<paste output of: openssl rand -base64 32>"
NEXTAUTH_URL="http://localhost:3000"

# Webhook secret — generate a fresh hex string, the SAME value goes in detection-service/.env
WEBHOOK_SECRET="<paste output of: openssl rand -hex 32>"

# Python service URL (server-side, used by Next.js API routes)
PYTHON_SERVICE_URL="http://localhost:5000"
# Same URL exposed to the browser (used to embed the MJPEG stream)
NEXT_PUBLIC_PYTHON_SERVICE_URL="http://localhost:5000"

# Gmail SMTP (from §3)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_USER="you@gmail.com"
SMTP_PASSWORD="abcd efgh ijkl mnop"
SMTP_FROM="Sentinel Surveillance <you@gmail.com>"

# Recipient email for detection alerts — used by the seed script as the demo "Shop Owner" account
SEED_ALERT_RECIPIENT="recipient@example.com"
```

Generate the secrets:

```bash
openssl rand -base64 32   # for NEXTAUTH_SECRET
openssl rand -hex 32      # for WEBHOOK_SECRET
```

**Both env files must use the same WEBHOOK_SECRET.** Save the value — you'll reuse it in §5.

---

## 5 · Configure the Python detection service

```bash
cd ../detection-service
cp .env.example .env
```

Then edit `detection-service/.env`:

```ini
CAMERA_INDEX=0
WEBHOOK_URL=http://localhost:3000/api/internal/detection-event
# MUST match webapp/.env.local
WEBHOOK_SECRET=<same hex from §4>
WEAPON_CONFIDENCE_THRESHOLD=0.50
TRESPASS_CONFIDENCE_THRESHOLD=0.50
COOLDOWN_SECS=30
FPS=30
HOST=127.0.0.1
PORT=5000
```

---

## 6 · Install dependencies

### 6.1 Python venv + packages

```bash
cd /path/to/repo                # back to repo root
python3 -m venv env
source env/bin/activate
pip install -r detection-service/requirements.txt
```

This pulls in `ultralytics`, `flask`, `supervision`, `opencv-python`, `python-dotenv`, `requests`. First install downloads PyTorch (~1 GB) — be patient. **Heads-up:** `start.sh` expects the venv at `./env/` (not `./venv/`). If you use a different path, set `PYTHON=/path/to/venv/bin/python3` before running `start.sh`.

Verify the YOLO models load:

```bash
python3 -c "from ultralytics import YOLO; print(YOLO('detection-service/models/weapon_detection.pt').model.names)"
```

Expected output: `{0: 'knife', 1: 'person', 2: 'person-like', 3: 'pistol', 4: 'undefined'}`. If you get a different class set, the weapon/trespass routing in `detection-service/detectors.py` will silently drop everything — check `WEAPON_CLASS_NAMES` and `TRESPASS_CLASS_NAMES` and adjust.

### 6.2 Webapp dependencies

```bash
cd webapp
npm install
```

This installs ~600 packages including `next-auth@beta`, `prisma`, `@prisma/client`, `bcryptjs`, `nodemailer`, `date-fns-tz`, `shadcn`, etc. Takes 1-3 minutes.

### 6.3 Prisma — generate client + push schema + seed

```bash
# Still in webapp/
npx prisma generate
npm run db:push     # creates the 4 collections + 7 indexes in MongoDB Atlas
npm run db:seed     # creates 5 users (admin/owner/emp1-3) + 4 historical events
```

Expected `db:seed` output: lists each upserted user. The "Shop Owner" account uses `SEED_ALERT_RECIPIENT` from §4 as its email so detection alerts land in a real inbox.

If `db:push` errors with "Environment variable not found: DATABASE_URL", the scripts didn't load `.env.local` — verify `dotenv-cli` is installed (`npm list dotenv-cli`).

### 6.4 (One-time) Verify camera access

```bash
python3 -c "import cv2; cap=cv2.VideoCapture(0); print('camera ok:', cap.isOpened()); cap.release()"
```

If it prints `camera ok: False`, troubleshoot:
- Check `ls /dev/video*` — at least `/dev/video0` should exist.
- Check the current user is in the `video` group: `groups | grep video`. Add with `sudo usermod -aG video $USER` and re-login.
- If running in WSL/Docker without a webcam, point `CAMERA_INDEX` to a video file (next step).

### 6.5 (Optional) Demo rehearsal with a recorded video

If you don't have a webcam, or want a deterministic demo, drop an MP4 with visible weapon/intruder content into `detection-service/test-clips/` and set:

```ini
CAMERA_INDEX=test-clips/weapon-demo.mp4
```

The Python service handles a file path identically to a numeric index — it loops the file as if it were a live camera.

---

## 7 · Run

From the repo root:

```bash
./start.sh
```

The script:
1. Starts `npm run dev` in `webapp/`, redirects logs to `webapp/.next.log`.
2. Polls `/api/health` until it returns 200 (max 30 s).
3. Starts `detection-service/main.py` using `env/bin/python3` (override via `PYTHON=` env var if needed).
4. Tails `detection-service/.python.log` so you see live detection activity.

Open <http://localhost:3000/login>. Log in as admin with the credentials from §6.3. Click "Start Surveillance" on the dashboard. Within seconds:
- The live feed shows your camera (or test video).
- Bounding boxes appear when the YOLO models detect classes they're trained on.
- Detection events appear in the Recent Alerts panel.
- An email lands in `SMTP_USER`'s recipient inbox.

Stop everything with `./start.sh stop` (or Ctrl+C twice — once stops the log tail, second kills the background processes).

---

## 8 · Verification checklist

Tick each box before declaring setup complete:

- [ ] `curl -sf http://localhost:3000/api/health` → returns `{"status":"ok"}`
- [ ] `curl -sf http://localhost:5000/control/status` → returns JSON with `camera_ok: true`
- [ ] `http://localhost:3000/login` renders the split-screen login page
- [ ] Logging in as `admin` / `admin123` lands on `/admin/users` with 5 seeded users
- [ ] Logging in as `owner` / `owner123` lands on `/dashboard` with the live feed visible
- [ ] Clicking "Start Surveillance" shows `Service: Online · Camera: OK · FPS: ~30`
- [ ] Walking in front of the camera triggers a "TRESPASSING" event in Recent Alerts within ~10 seconds
- [ ] An email arrives in the configured recipient inbox
- [ ] Logging in as `emp1` / `emp123` lands on `/me/attendance` with the Clock In button

If any step fails, jump to the corresponding troubleshooting note in §9.

---

## 9 · Troubleshooting (common failures)

**`prisma db push` says "Environment variable not found: DATABASE_URL"**
Prisma CLI doesn't auto-load `.env.local`. The repo wires this via `dotenv-cli` in the `db:push` script. If you bypass `npm run db:push` and run `npx prisma db push` directly, do this instead: `set -a && source .env.local && set +a && npx prisma db push`.

**`./start.sh` exits silently after a few seconds**
Look at `webapp/.next.log`. If it shows the Next.js banner but stops, the dev server hit an error. Most common: missing `DATABASE_URL` or `NEXTAUTH_SECRET`. Re-check §4.

**Python service: `Cannot open camera 0. Retrying in 5 s …`**
The camera is busy (held by another process) or doesn't exist. Run `fuser /dev/video0` to see who's holding it; kill that process. Or change `CAMERA_INDEX` to a video file (see §6.5).

**Detection events fire but no email arrives**
Check `webapp/.next.log` for `[email] Alert sent for event ...` (success) or `[email] Failed to send detection alert email` (failure). Common causes:
- Gmail blocked the sign-in — open `https://myaccount.google.com/notifications` and approve the access.
- App Password was regenerated and is now stale — generate a new one (§3) and update `SMTP_PASSWORD`.
- `alertEmail` is `false` on every user — log in as admin, edit the Shop Owner profile, toggle "Receive detection alerts" on.

**Dashboard shows "Detection service is offline"**
Python isn't running or isn't reachable. Check `curl -sf http://localhost:5000/control/status`. If empty: `tail detection-service/.python.log` for the cause. Most common: missing Python dep — re-run `pip install -r requirements.txt` inside the venv.

**Webcam works but detection never fires**
Two likely causes:
- Model class names don't match the routing tables. At Python startup the service logs `[detectors] weapon model classes: { ... }` and `[detectors]   → 'knife' → weapon · 'person' → trespassing · ...` — if you see `DROPPED` for everything, the class names changed; edit `WEAPON_CLASS_NAMES` / `TRESPASS_CLASS_NAMES` in `detection-service/detectors.py`.
- Confidence threshold too high. Lower `WEAPON_CONFIDENCE_THRESHOLD` / `TRESPASS_CONFIDENCE_THRESHOLD` in `detection-service/.env` from `0.50` to `0.30` for a more sensitive demo.

**Mobile / narrow viewport scrolls horizontally**
By design — the dashboard is laid out for desktop. Use ≥1280 px width for the demo. Sidebar collapses on `< md` to a hamburger menu but the main grid keeps its desktop proportions per UX choice.

---

## 10 · What's deliberately out of scope

Listed for transparency — the FYP committee should know what isn't here:

- **Real facial recognition** — Attendance is stubbed (manual button). The "Facial recognition demo mode — click to simulate" label is intentional and required by spec §6.8.
- **Multi-shop / multi-camera** — Single shop, single camera. The data model has no `Shop` entity.
- **Continuous video recording** — Only event clips (10 s around each detection).
- **Cloud storage** — Snapshots and clips are saved to `webapp/public/uploads/`; not Cloudinary or S3.
- **Forgot-password email flow** — Admin manually resets passwords from `/admin/users/[id]`.
- **Automated tests** — Manual smoke-test checklist only (§8 above).
- **Production deployment** — Local laptop only.

See the spec at `docs/superpowers/specs/2026-05-15-shop-surveillance-mvp-design.md` §11 for full deferral rationale.

---

## 11 · One-page TL;DR for an LLM

If you're an agent following this end-to-end, here's the dependency graph compressed:

```
1. Verify Node ≥20, Python ≥3.10, USB camera at /dev/video0.
2. Get MongoDB Atlas connection string (free M0 cluster + DB user + IP whitelist 0.0.0.0/0).
3. Get Gmail App Password (account must have 2FA enabled).
4. Generate two secrets:  NEXTAUTH_SECRET (base64) and WEBHOOK_SECRET (hex).
5. Fill webapp/.env.local with: DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL,
   WEBHOOK_SECRET, PYTHON_SERVICE_URL, NEXT_PUBLIC_PYTHON_SERVICE_URL,
   SMTP_HOST/PORT/USER/PASSWORD/FROM, SEED_ALERT_RECIPIENT.
6. Fill detection-service/.env with the SAME WEBHOOK_SECRET.
7. python3 -m venv env && source env/bin/activate
   pip install -r detection-service/requirements.txt
8. cd webapp && npm install
   npx prisma generate && npm run db:push && npm run db:seed
9. cd ../ && ./start.sh
10. Browse http://localhost:3000, log in as admin/admin123, click Start Surveillance.
```

Done.
