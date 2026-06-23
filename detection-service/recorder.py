"""
recorder.py — Thread-safe rolling frame buffer and clip/snapshot encoder.

RollingBuffer: keeps the last N annotated frames in a thread-safe deque.
ClipWriter:    encodes a list of frames to an MP4 (mp4v, 480×270, 15 fps)
               and a JPEG snapshot in memory.
"""

from __future__ import annotations

import io
import logging
import shutil
import subprocess
import tempfile
import threading
from collections import deque
from pathlib import Path
from typing import Optional

import cv2
import numpy as np

import config

logger = logging.getLogger(__name__)


def _resolve_ffmpeg() -> Optional[str]:
    """
    Locate an ffmpeg binary for H.264 re-encoding.

    Prefers the bundled `imageio-ffmpeg` build (no system install required),
    falls back to a system ffmpeg on PATH. Returns None if neither exists —
    callers should fall back to mp4v output and log a warning.
    """
    try:
        import imageio_ffmpeg  # type: ignore[import-not-found]
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    return shutil.which("ffmpeg")


_FFMPEG_BIN: Optional[str] = _resolve_ffmpeg()
if _FFMPEG_BIN:
    logger.info("[recorder] H.264 re-encoder available: %s", _FFMPEG_BIN)
else:
    logger.warning(
        "[recorder] No ffmpeg found. Clips will be written as mp4v which "
        "most browsers cannot play. Install `imageio-ffmpeg` or system ffmpeg."
    )


class RollingBuffer:
    """
    Thread-safe circular buffer of annotated BGR frames.

    Sized to hold `fps * buffer_secs` frames.  Older frames are silently
    dropped when the buffer is full (deque maxlen behaviour).
    """

    def __init__(self, buffer_secs: int = 5, fps: int = config.FPS) -> None:
        capacity = fps * buffer_secs
        self._frames: deque[np.ndarray] = deque(maxlen=capacity)
        self._lock = threading.Lock()
        logger.debug("[buffer] RollingBuffer capacity=%d frames", capacity)

    def push(self, frame: np.ndarray) -> None:
        """
        Append a deep copy of `frame` to the buffer.  Called from the
        frame-loop thread.

        The buffer owns isolated copies so that callers (MJPEG encoder,
        annotation pipeline, event-job thread) may freely mutate or read
        their own references without aliasing into buffered pixel memory.
        Copying once here is sufficient; snapshot() need not copy again.
        """
        with self._lock:
            self._frames.append(frame.copy())

    def snapshot(self) -> list[np.ndarray]:
        """
        Return a shallow copy of the current buffer contents as a plain list.
        Safe to call from any thread; the returned list is independent of the
        internal deque so the caller can iterate it without holding the lock.
        """
        with self._lock:
            return list(self._frames)

    def __len__(self) -> int:
        with self._lock:
            return len(self._frames)


class ClipWriter:
    """
    Encodes a sequence of BGR frames to MP4 and extracts a JPEG snapshot.

    Output specs (per design spec §3.4 / §6.6):
      - Resolution  : 480 × 270  (downscaled from capture resolution)
      - Codec       : mp4v
      - Clip FPS    : 15
      - JPEG quality: 85
      - Target clip size ≤ 3 MB
    """

    def __init__(
        self,
        width: int = config.CLIP_WIDTH,
        height: int = config.CLIP_HEIGHT,
        fps: int = config.CLIP_FPS,
        jpeg_quality: int = config.SNAPSHOT_JPEG_QUALITY,
    ) -> None:
        self._width = width
        self._height = height
        self._fps = fps
        self._jpeg_quality = jpeg_quality

    def _resize(self, frame: np.ndarray) -> np.ndarray:
        return cv2.resize(frame, (self._width, self._height), interpolation=cv2.INTER_AREA)

    def encode_clip(self, frames: list[np.ndarray]) -> bytes:
        """
        Encode `frames` to a browser-playable MP4 (H.264 / yuv420p) and
        return the raw bytes.

        Pipeline:
          1. cv2.VideoWriter writes mp4v (the only codec stock opencv-python
             supports out-of-the-box on most systems).
          2. ffmpeg re-encodes mp4v → H.264 + faststart so the resulting
             file plays in any modern browser <video> tag.

        If ffmpeg is unavailable, falls back to returning the mp4v bytes
        directly with a warning (clip is saved, just won't play in browsers).

        The frames list may mix different original resolutions; all are
        downscaled to CLIP_WIDTH × CLIP_HEIGHT before encoding.
        """
        if not frames:
            logger.warning("[recorder] encode_clip called with 0 frames; returning empty bytes")
            return b""

        # Step 1: cv2 writes mp4v to a temp file
        with tempfile.NamedTemporaryFile(suffix=".mp4v.mp4", delete=False) as tmp:
            mp4v_path = tmp.name
        h264_path: Optional[str] = None

        try:
            fourcc = cv2.VideoWriter_fourcc(*"mp4v")
            writer = cv2.VideoWriter(mp4v_path, fourcc, float(self._fps), (self._width, self._height))
            for frame in frames:
                writer.write(self._resize(frame))
            writer.release()

            # Step 2: ffmpeg re-encodes to H.264 if available
            if _FFMPEG_BIN:
                with tempfile.NamedTemporaryFile(suffix=".h264.mp4", delete=False) as tmp_h264:
                    h264_path = tmp_h264.name
                proc = subprocess.run(
                    [
                        _FFMPEG_BIN,
                        "-y",                                       # overwrite
                        "-loglevel", "error",
                        "-i", mp4v_path,
                        "-c:v", "libx264",
                        "-preset", "ultrafast",                     # ~real-time encoding
                        "-pix_fmt", "yuv420p",                       # browser-safe
                        "-movflags", "+faststart",                   # streamable
                        "-an",                                       # no audio track
                        h264_path,
                    ],
                    capture_output=True,
                    text=True,
                    timeout=15,
                )
                if proc.returncode == 0 and Path(h264_path).exists() and Path(h264_path).stat().st_size > 0:
                    clip_bytes = Path(h264_path).read_bytes()
                    codec_used = "H.264"
                else:
                    logger.warning(
                        "[recorder] ffmpeg H.264 re-encode failed (rc=%d): %s — falling back to mp4v.",
                        proc.returncode,
                        proc.stderr[:200] if proc.stderr else "no stderr",
                    )
                    clip_bytes = Path(mp4v_path).read_bytes()
                    codec_used = "mp4v (fallback)"
            else:
                clip_bytes = Path(mp4v_path).read_bytes()
                codec_used = "mp4v (no ffmpeg)"

            size_kb = len(clip_bytes) / 1024
            logger.info(
                "[recorder] Encoded clip: %d frames → %.1f KB (%.1f s @ %d fps, %s)",
                len(frames),
                size_kb,
                len(frames) / self._fps,
                self._fps,
                codec_used,
            )
            if size_kb > 3072:
                logger.warning(
                    "[recorder] Clip size %.1f KB exceeds 3 MB target; "
                    "consider reducing FPS or resolution",
                    size_kb,
                )
            return clip_bytes
        finally:
            Path(mp4v_path).unlink(missing_ok=True)
            if h264_path:
                Path(h264_path).unlink(missing_ok=True)

    def encode_snapshot(self, frame: np.ndarray) -> bytes:
        """
        Encode a single BGR frame as a JPEG at the configured quality.
        Returns raw JPEG bytes.
        """
        small = self._resize(frame)
        ok, buf = cv2.imencode(
            ".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, self._jpeg_quality]
        )
        if not ok:
            logger.error("[recorder] JPEG encoding failed; returning empty bytes")
            return b""
        return buf.tobytes()

    def encode(
        self,
        pre_frames: list[np.ndarray],
        post_frames: list[np.ndarray],
        snapshot_frame: Optional[np.ndarray] = None,
    ) -> tuple[bytes, bytes]:
        """
        Convenience: encode the full clip (pre + post) and a snapshot.

        If `snapshot_frame` is None, the middle frame of `pre_frames` is used.
        Returns (clip_bytes, snapshot_bytes).
        """
        all_frames = pre_frames + post_frames
        clip_bytes = self.encode_clip(all_frames)

        if snapshot_frame is None:
            if pre_frames:
                snapshot_frame = pre_frames[len(pre_frames) // 2]
            elif post_frames:
                snapshot_frame = post_frames[0]
            else:
                logger.warning("[recorder] No frames for snapshot; returning empty bytes")
                return clip_bytes, b""

        snapshot_bytes = self.encode_snapshot(snapshot_frame)
        return clip_bytes, snapshot_bytes
