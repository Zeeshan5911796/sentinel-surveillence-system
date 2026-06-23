"""
config.py — Load and validate all environment variables via python-dotenv.
Exposes typed constants used by the rest of the service.
"""

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

# Load .env from the same directory as this file
_env_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=_env_path)


def _require(key: str) -> str:
    """Return env var value or print a friendly error and exit."""
    value = os.environ.get(key, "").strip()
    if not value:
        print(
            f"[config] ERROR: Required environment variable '{key}' is missing or empty.\n"
            f"  Copy .env.example to .env and fill in all required values.",
            file=sys.stderr,
        )
        sys.exit(1)
    return value


def _optional(key: str, default: str) -> str:
    return os.environ.get(key, default).strip() or default


# ---------------------------------------------------------------------------
# Camera — accept int (webcam index) or string path (video file for rehearsal)
# ---------------------------------------------------------------------------
def _parse_camera_index(raw: str) -> int | str:
    """Return int if the value is a bare integer, otherwise keep as string path."""
    stripped = raw.strip()
    try:
        return int(stripped)
    except ValueError:
        return stripped


_RAW_CAMERA = _optional("CAMERA_INDEX", "0")
CAMERA_INDEX: int | str = _parse_camera_index(_RAW_CAMERA)

# ---------------------------------------------------------------------------
# Webhook
# ---------------------------------------------------------------------------
WEBHOOK_URL: str = _optional(
    "WEBHOOK_URL",
    "http://localhost:3000/api/internal/detection-event",
)
WEBHOOK_SECRET: str = _require("WEBHOOK_SECRET")

# ---------------------------------------------------------------------------
# Detection thresholds (float, 0–1)
# ---------------------------------------------------------------------------
WEAPON_CONFIDENCE_THRESHOLD: float = float(
    _optional("WEAPON_CONFIDENCE_THRESHOLD", "0.50")
)
TRESPASS_CONFIDENCE_THRESHOLD: float = float(
    _optional("TRESPASS_CONFIDENCE_THRESHOLD", "0.50")
)

# ---------------------------------------------------------------------------
# Timing / rate control
# ---------------------------------------------------------------------------
# COOLDOWN_SECS must be >= POST_EVENT_SECS + webhook_max_worst_case to ensure
# the two event-worker threads are never simultaneously blocked by a failing
# webhook retry sequence for the full duration of the next cooldown window.
# Formula: POST_EVENT_SECS(5) + worst-case webhook(~26 s with 8 s timeout) ≈ 31 s.
# Default raised to 30 (from 20) to respect this budget.
COOLDOWN_SECS: int = int(_optional("COOLDOWN_SECS", "30"))
FPS: int = int(_optional("FPS", "30"))

# Post-event collection window (fixed per spec: 5 s of post-frames)
POST_EVENT_SECS: int = 5

# ---------------------------------------------------------------------------
# Flask server binding
# ---------------------------------------------------------------------------
HOST: str = _optional("HOST", "127.0.0.1")
PORT: int = int(_optional("PORT", "5000"))

# Auto-start the frame loop on Python boot.
# Default: false → camera stays closed until the dashboard's
# "Start Surveillance" button (or POST /control/start) is hit.
# Set true for headless / 24-7 deployments where the service should
# begin monitoring immediately on boot.
AUTO_START: bool = _optional("AUTO_START", "false").strip().lower() in {"1", "true", "yes", "on"}

# ---------------------------------------------------------------------------
# Model paths (relative to this file's directory)
# ---------------------------------------------------------------------------
_BASE = Path(__file__).parent
WEAPON_MODEL_PATH: Path = _BASE / "models" / "weapon_detection.pt"
TRESPASS_MODEL_PATH: Path = _BASE / "models" / "trespassing_detection.pt"

# Validate model files exist at import time so we fail fast with a clear message
for _model_path in (WEAPON_MODEL_PATH, TRESPASS_MODEL_PATH):
    if not _model_path.exists():
        print(
            f"[config] ERROR: Model file not found: {_model_path}\n"
            f"  Ensure the .pt files are placed in detection-service/models/",
            file=sys.stderr,
        )
        sys.exit(1)

# ---------------------------------------------------------------------------
# Output clip / snapshot settings
# ---------------------------------------------------------------------------
CLIP_WIDTH: int = 480
CLIP_HEIGHT: int = 270
CLIP_FPS: int = 15
SNAPSHOT_JPEG_QUALITY: int = 85
