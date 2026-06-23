# Detection Service

Python Flask sidecar for the Shop Surveillance System. Runs both YOLO models
(weapon + trespassing) in a single background thread, streams annotated video
via MJPEG, and POSTs detection events to the Next.js webapp webhook.

---

## Requirements

- Python 3.11+
- A USB webcam (or an MP4 test clip for rehearsal mode)

---

## Installation

```bash
cd detection-service

# Create and activate a virtual environment
python3.11 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

---

## Environment setup

Copy the example file and fill in the required values:

```bash
cp .env.example .env
```

Edit `.env`:

| Variable | Required | Default | Description |
|---|---|---|---|
| `CAMERA_INDEX` | No | `0` | Webcam index (int) **or** path to a video file |
| `WEBHOOK_URL` | No | `http://localhost:3000/api/internal/detection-event` | Next.js webhook endpoint |
| `WEBHOOK_SECRET` | **Yes** | — | Shared secret; must match `WEBHOOK_SECRET` in `webapp/.env.local` |
| `WEAPON_CONFIDENCE_THRESHOLD` | No | `0.50` | Min confidence to trigger a weapon alert (0–1) |
| `TRESPASS_CONFIDENCE_THRESHOLD` | No | `0.50` | Min confidence to trigger a trespassing alert (0–1) |
| `COOLDOWN_SECS` | No | `20` | Seconds to wait before re-triggering the same detection type |
| `FPS` | No | `30` | Target capture/stream FPS |
| `HOST` | No | `127.0.0.1` | Flask bind address |
| `PORT` | No | `5000` | Flask bind port |

> `WEBHOOK_SECRET` is the only required variable. The service will print a clear
> error and exit immediately if it is missing.

---

## Running

Start Next.js **first** (it must be accepting connections before Python posts
webhook events). Then in a second terminal:

```bash
source .venv/bin/activate
python main.py
```

The service starts surveillance automatically on boot. Open
`http://127.0.0.1:5000/video_feed` in a browser to confirm the stream is live.

---

## Demo / rehearsal trick

Point `CAMERA_INDEX` at an MP4 file instead of a webcam to run fully
deterministic rehearsals without touching any hardware:

```bash
CAMERA_INDEX=test-clips/weapon.mp4 python main.py
```

Place your rehearsal clips in `test-clips/`. A `.gitkeep` file keeps the
directory tracked by git even when empty.

---

## API endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/video_feed` | GET | MJPEG stream (`multipart/x-mixed-replace; boundary=frame`) |
| `/control/start` | POST | Start surveillance; 409 if already running |
| `/control/stop` | POST | Stop surveillance; 409 if already stopped |
| `/control/status` | GET | `{"running": bool, "fps": float, "camera_ok": bool}`; 503 if camera unavailable |

All control endpoints are called by the Next.js webapp on behalf of
authenticated users (ADMIN or SHOP_OWNER). They are unauthenticated on the
Python side because the service only binds to `127.0.0.1`.

---

## Webhook contract

On each detection the service POSTs `multipart/form-data` to `WEBHOOK_URL`:

| Field | Type | Value |
|---|---|---|
| `event_type` | form field | `"weapon"` or `"trespassing"` |
| `confidence` | form field | Float string, 4 decimal places (e.g. `"0.8731"`) |
| `detected_at` | form field | ISO 8601 UTC with milliseconds (e.g. `"2026-05-15T10:23:45.123Z"`) |
| `snapshot` | file | JPEG bytes, filename `snapshot.jpg` |
| `clip` | file | MP4 bytes, filename `clip.mp4` |

Header: `x-webhook-secret: <WEBHOOK_SECRET>`

The service retries up to 3 times (1 s, 2 s, 4 s backoff) before dropping the
event and logging an error.

---

## Project structure

```
detection-service/
├── main.py          # Flask app, frame loop, control routes
├── detectors.py     # YOLO model loading and inference
├── recorder.py      # RollingBuffer and ClipWriter
├── webhook.py       # Multipart POST with retries
├── config.py        # Env-driven configuration
├── models/
│   ├── weapon_detection.pt
│   └── trespassing_detection.pt
├── test-clips/      # Place rehearsal MP4s here
├── requirements.txt
├── .env.example
└── README.md
```
