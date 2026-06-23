"""
webhook.py — POST detection events to the Next.js webhook endpoint.

post_event() sends a multipart/form-data request with:
  - event_type   (str field)
  - confidence   (str field, 4-decimal precision)
  - detected_at  (str field, ISO 8601 UTC with Z suffix)
  - snapshot     (file field, JPEG bytes, filename="snapshot.jpg")
  - clip         (file field, MP4 bytes,  filename="clip.mp4")

Header: x-webhook-secret: <WEBHOOK_SECRET>

Retries up to 3 times with 1 s → 2 s → 4 s backoff on any failure.
Returns True on success, False if all retries are exhausted.
"""

from __future__ import annotations

import logging
import time
from datetime import datetime, timezone

import requests

import config

logger = logging.getLogger(__name__)

_RETRY_DELAYS = (1, 2, 4)           # seconds between successive attempts
_MAX_RETRIES = len(_RETRY_DELAYS)   # total number of attempts
# 8 s per-attempt timeout keeps worst-case total at (8+1)+(8+2)+(8+4)=31 s,
# which fits within the COOLDOWN_SECS budget.  15 s was excessive for localhost.
_TIMEOUT_SECS = 8                   # per-request timeout


def post_event(
    event_type: str,
    confidence: float,
    detected_at: datetime,
    snapshot_bytes: bytes,
    clip_bytes: bytes,
) -> bool:
    """
    POST a detection event to WEBHOOK_URL as multipart/form-data.

    Parameters
    ----------
    event_type     : "weapon" | "trespassing"
    confidence     : highest confidence score that triggered the alert (0–1)
    detected_at    : moment of detection; will be serialised as ISO 8601 UTC
    snapshot_bytes : raw JPEG bytes
    clip_bytes     : raw MP4 bytes

    Returns
    -------
    True if the server responded with 2xx, False otherwise.
    """
    # Ensure the timestamp carries timezone info and is expressed in UTC
    if detected_at.tzinfo is None:
        detected_at = detected_at.replace(tzinfo=timezone.utc)
    else:
        detected_at = detected_at.astimezone(timezone.utc)

    detected_at_iso = detected_at.strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"

    headers = {"x-webhook-secret": config.WEBHOOK_SECRET}

    for attempt, delay in enumerate(_RETRY_DELAYS, start=1):
        try:
            files = {
                "snapshot": ("snapshot.jpg", snapshot_bytes, "image/jpeg"),
                "clip": ("clip.mp4", clip_bytes, "video/mp4"),
            }
            data = {
                "event_type": event_type,
                "confidence": f"{confidence:.4f}",
                "detected_at": detected_at_iso,
            }

            logger.info(
                "[webhook] Attempt %d/%d — posting %s event (conf=%.2f) to %s",
                attempt,
                _MAX_RETRIES,
                event_type,
                confidence,
                config.WEBHOOK_URL,
            )

            response = requests.post(
                config.WEBHOOK_URL,
                headers=headers,
                data=data,
                files=files,
                timeout=_TIMEOUT_SECS,
            )

            if response.ok:
                logger.info(
                    "[webhook] Success (%d) for %s event.",
                    response.status_code,
                    event_type,
                )
                return True

            logger.warning(
                "[webhook] Server returned %d for %s event: %s",
                response.status_code,
                event_type,
                response.text[:200],
            )

        except requests.exceptions.RequestException as exc:
            logger.warning("[webhook] Request error on attempt %d: %s", attempt, exc)

        if attempt < _MAX_RETRIES:
            logger.info("[webhook] Retrying in %d s …", delay)
            time.sleep(delay)

    logger.error(
        "[webhook] All %d attempts failed for %s event detected at %s. Event dropped.",
        _MAX_RETRIES,
        event_type,
        detected_at_iso,
    )
    return False
