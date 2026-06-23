"""
main.py — Flask application entry point for the Shop Surveillance detection service.

Responsibilities:
  - Wire all routes (MJPEG feed, control endpoints).
  - Start the background frame-loop thread on startup (surveillance is "running"
    by default, per spec §13.6).
  - Bind Flask to HOST:PORT from config (env-driven).

The actual frame-loop logic, inference, buffering, and webhook dispatch all live
in their respective modules; main.py stays thin.
"""

from __future__ import annotations

import logging
import threading
import time
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from typing import Optional

import cv2
import numpy as np
from flask import Flask, Response, jsonify

import config
import detectors
import webhook
from recorder import ClipWriter, RollingBuffer

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Flask app
# ---------------------------------------------------------------------------
app = Flask(__name__)

# ---------------------------------------------------------------------------
# Shared state (protected by _state_lock where noted)
# ---------------------------------------------------------------------------
_state_lock = threading.Lock()

# Latest annotated frame for MJPEG subscribers
_latest_frame: Optional[bytes] = None          # JPEG bytes; lock before read/write
_frame_lock = threading.Lock()

# Frame-loop control
_running: bool = False
_camera_ok: bool = False
_loop_thread: Optional[threading.Thread] = None

# Rolling FPS measurement (last 30 frame timestamps)
_frame_times: deque[float] = deque(maxlen=30)

# Per-type cooldown: maps "weapon" / "trespassing" → earliest next-trigger time
_cooldown: dict[str, float] = {"weapon": 0.0, "trespassing": 0.0}

# Bounded thread pool for async event handling (clip collection + webhook)
_event_pool = ThreadPoolExecutor(max_workers=2, thread_name_prefix="event_worker")

# Shared buffer and clip writer
_buffer = RollingBuffer(buffer_secs=5, fps=config.FPS)
_clip_writer = ClipWriter()

# ---------------------------------------------------------------------------
# Frame loop
# ---------------------------------------------------------------------------

def _frame_loop() -> None:
    """
    Background daemon thread: capture → infer → annotate → buffer → MJPEG update.

    Starts in "running" state.  Exits when _running is set to False.
    Camera failures are handled gracefully: loop sleeps and retries every 5 s.
    """
    global _running, _camera_ok, _latest_frame

    logger.info("[loop] Frame loop starting. CAMERA_INDEX=%s", config.CAMERA_INDEX)

    cap: Optional[cv2.VideoCapture] = None

    while True:
        with _state_lock:
            if not _running:
                break

        # Open (or reopen) camera
        if cap is None or not cap.isOpened():
            cap = cv2.VideoCapture(config.CAMERA_INDEX)
            if not cap.isOpened():
                with _state_lock:
                    _camera_ok = False
                logger.warning(
                    "[loop] Cannot open camera %s. Retrying in 5 s …", config.CAMERA_INDEX
                )
                time.sleep(5)
                cap = None
                continue
            logger.info("[loop] Camera opened: %s", config.CAMERA_INDEX)
            with _state_lock:
                _camera_ok = True

        ret, raw_frame = cap.read()
        if not ret or raw_frame is None:
            with _state_lock:
                _camera_ok = False
            logger.warning("[loop] cap.read() failed. Releasing camera and retrying …")
            cap.release()
            cap = None
            time.sleep(1)
            continue

        with _state_lock:
            _camera_ok = True

        # Record frame timestamp for FPS calculation
        now = time.monotonic()
        _frame_times.append(now)

        # Inference — both models
        try:
            weapon_dets, trespass_dets = detectors.run_inference(raw_frame)
        except Exception as exc:
            logger.error("[loop] Inference error: %s", exc, exc_info=True)
            continue

        # Annotate
        annotated = detectors.annotate_frame(raw_frame, weapon_dets, trespass_dets)

        # Push annotated frame into rolling buffer
        _buffer.push(annotated)

        # Encode annotated frame as JPEG and update latest_frame for MJPEG
        ok, jpeg_buf = cv2.imencode(".jpg", annotated)
        if ok:
            with _frame_lock:
                _latest_frame = jpeg_buf.tobytes()

        # Detection event handling — per type, respects per-type cooldown
        _check_and_dispatch("weapon", weapon_dets, annotated)
        _check_and_dispatch("trespassing", trespass_dets, annotated)

    # Cleanup when stopping
    if cap is not None and cap.isOpened():
        cap.release()
        logger.info("[loop] Camera released.")
    with _state_lock:
        _camera_ok = False
    logger.info("[loop] Frame loop exited.")


def _check_and_dispatch(
    det_type: str,
    dets: list[detectors.Detection],
    snapshot_frame: np.ndarray,
) -> None:
    """If a detection exceeds its threshold and cooldown has expired, submit an event job."""
    conf = detectors.max_confidence(dets)
    threshold = (
        config.WEAPON_CONFIDENCE_THRESHOLD
        if det_type == "weapon"
        else config.TRESPASS_CONFIDENCE_THRESHOLD
    )
    now = time.time()

    with _state_lock:
        if conf < threshold or now < _cooldown[det_type]:
            return
        _cooldown[det_type] = now + config.COOLDOWN_SECS

    detected_at = datetime.now(tz=timezone.utc)
    pre_frames = _buffer.snapshot()
    snapshot_copy = snapshot_frame.copy()

    logger.info(
        "[loop] %s detected (conf=%.2f). Submitting event job.", det_type, conf
    )

    _event_pool.submit(
        _handle_event,
        det_type,
        conf,
        detected_at,
        pre_frames,
        snapshot_copy,
    )


def _handle_event(
    det_type: str,
    confidence: float,
    detected_at: datetime,
    pre_frames: list[np.ndarray],
    snapshot_frame: np.ndarray,
) -> None:
    """
    Worker function (runs inside _event_pool):
    1. Collect POST_EVENT_SECS seconds of post-event frames from the live buffer.
    2. Encode clip + snapshot.
    3. POST to webhook.
    """
    logger.info("[event] Collecting post-event frames for %s (%.1f s) …", det_type, config.POST_EVENT_SECS)

    # Collect post frames by sampling the buffer over POST_EVENT_SECS
    time.sleep(config.POST_EVENT_SECS)
    post_frames = _buffer.snapshot()

    clip_bytes, snapshot_bytes = _clip_writer.encode(
        pre_frames=pre_frames,
        post_frames=post_frames,
        snapshot_frame=snapshot_frame,
    )

    if not snapshot_bytes:
        logger.error("[event] Snapshot encoding failed; aborting webhook post for %s.", det_type)
        return

    success = webhook.post_event(
        event_type=det_type,
        confidence=confidence,
        detected_at=detected_at,
        snapshot_bytes=snapshot_bytes,
        clip_bytes=clip_bytes,
    )

    if not success:
        logger.error("[event] Webhook delivery failed for %s event at %s.", det_type, detected_at.isoformat())


# ---------------------------------------------------------------------------
# Loop start / stop helpers
# ---------------------------------------------------------------------------

def _start_loop() -> bool:
    """Start the frame-loop thread. Returns True if started, False if already running.

    _loop_thread is assigned INSIDE the same lock block where _running is set
    to True.  This eliminates the window where a rapid stop-then-start could
    leave _loop_thread unset and a second start would spawn a duplicate thread
    while the first is still alive.
    """
    global _running, _loop_thread

    with _state_lock:
        if _running:
            return False
        _running = True
        _loop_thread = threading.Thread(target=_frame_loop, daemon=True, name="frame_loop")

    # Start outside the lock — reference is already assigned above, so any
    # concurrent reader of _loop_thread will see the correct Thread object.
    _loop_thread.start()
    logger.info("[control] Frame loop started.")
    return True


def _stop_loop() -> bool:
    """Signal the frame-loop thread to stop. Returns True if stopped, False if already stopped.

    After setting _running=False, nudge the thread with a short join so the
    camera handle is released before any follow-up _start_loop() call attempts
    to reopen the same device.  A timeout is used so this call never blocks
    indefinitely if the thread is stuck in a long sleep.
    """
    global _running

    with _state_lock:
        if not _running:
            return False
        _running = False
        thread = _loop_thread

    logger.info("[control] Stop signal sent to frame loop.")

    if thread is not None:
        thread.join(timeout=3.0)
        if thread.is_alive():
            logger.warning("[control] Frame loop thread did not exit within 3 s timeout.")

    return True


def _rolling_fps() -> float:
    """Calculate rolling average FPS from the last N frame timestamps."""
    times = list(_frame_times)   # snapshot without lock (deque reads are GIL-safe)
    if len(times) < 2:
        return 0.0
    elapsed = times[-1] - times[0]
    if elapsed <= 0:
        return 0.0
    return (len(times) - 1) / elapsed


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/video_feed")
def video_feed() -> Response:
    """
    MJPEG stream endpoint. All subscribers share the same `_latest_frame`
    updated by the background frame loop. No per-request VideoCapture opened.
    """

    def generate():
        while True:
            with _frame_lock:
                frame_bytes = _latest_frame

            if frame_bytes is None:
                # Nothing captured yet — yield a small delay
                time.sleep(0.05)
                continue

            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n"
                + frame_bytes
                + b"\r\n"
            )

            # Target ~30 fps delivery to each subscriber
            time.sleep(1.0 / config.FPS)

    return Response(
        generate(),
        mimetype="multipart/x-mixed-replace; boundary=frame",
    )


@app.route("/control/start", methods=["POST"])
def control_start() -> tuple[Response, int]:
    """Start surveillance. 200 on success, 409 if already running."""
    started = _start_loop()
    if not started:
        return jsonify({"running": True, "error": "already running"}), 409
    # 500 ms camera grace period (spec §13.4).  The frame-loop thread calls
    # cv2.VideoCapture() asynchronously after _running is set; without this
    # delay the HTTP response could arrive before the camera is actually open,
    # causing the caller to immediately poll /control/status and see camera_ok=False.
    # Do NOT remove this sleep — it is intentional, not dead code.
    time.sleep(0.5)
    return jsonify({"running": True}), 200


@app.route("/control/stop", methods=["POST"])
def control_stop() -> tuple[Response, int]:
    """Stop surveillance. 200 on success, 409 if already stopped."""
    stopped = _stop_loop()
    if not stopped:
        return jsonify({"running": False, "error": "already stopped"}), 409
    return jsonify({"running": False}), 200


@app.route("/control/status", methods=["GET"])
def control_status() -> tuple[Response, int]:
    """
    Return current service state.
    HTTP 503 (with same payload) if camera failed to open.
    """
    with _state_lock:
        running = _running
        camera_ok = _camera_ok

    fps = _rolling_fps()
    payload = {"running": running, "fps": round(fps, 2), "camera_ok": camera_ok}

    status_code = 200 if camera_ok else 503
    return jsonify(payload), status_code


# ---------------------------------------------------------------------------
# Application startup
# ---------------------------------------------------------------------------

def create_app() -> Flask:
    """
    Factory used by main block and potential WSGI hosts.

    Camera starts closed by default. The dashboard's "Start Surveillance"
    button (or POST /control/start) opens the camera and begins inference.
    Set AUTO_START=true in .env to start surveillance immediately on boot
    (useful for headless / 24-7 deployments).
    """
    if config.AUTO_START:
        logger.info("[main] AUTO_START=true — starting frame loop on boot.")
        _start_loop()
    else:
        logger.info("[main] Ready. Camera idle — POST /control/start (or click 'Start Surveillance' in the dashboard) to begin.")
    return app


if __name__ == "__main__":
    logger.info(
        "[main] Starting detection service on %s:%d", config.HOST, config.PORT
    )
    flask_app = create_app()
    flask_app.run(
        host=config.HOST,
        port=config.PORT,
        debug=False,
        threaded=True,
        use_reloader=False,   # Reloader would double-start the frame loop
    )
