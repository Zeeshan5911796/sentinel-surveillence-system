"""
detectors.py — Load both YOLO models and expose a unified inference function.

The models are loaded once at module import time (heavy operation).
`run_inference(frame)` accepts a BGR numpy array and returns detections
from BOTH models combined.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np
import supervision as sv
from ultralytics import YOLO

import config

logger = logging.getLogger(__name__)


@dataclass
class Detection:
    """Typed detection result, routed by the detected class (not the model)."""
    source: str          # "weapon" | "trespassing"  — derived from class_name
    class_name: str
    confidence: float
    bbox: list[float]    # [x1, y1, x2, y2] in pixel coords


# ---------------------------------------------------------------------------
# Class-name → event-type routing
# ---------------------------------------------------------------------------
# Both .pt models share a noisy label space (e.g. weapon_detection has
# "person" + "person-like" classes alongside actual weapons). Routing by
# class name keeps the user-facing event types semantically correct:
#   - knife / pistol / gun → WEAPON event
#   - person / person-like → TRESPASSING event
#   - anything else (numeric labels, "undefined") → drop
WEAPON_CLASS_NAMES: set[str] = {"knife", "pistol", "gun", "weapon"}
TRESPASS_CLASS_NAMES: set[str] = {"person", "person-like", "intruder"}


def _event_type_for_class(class_name: str) -> str | None:
    name = class_name.strip().lower()
    if name in WEAPON_CLASS_NAMES:
        return "weapon"
    if name in TRESPASS_CLASS_NAMES:
        return "trespassing"
    return None


# ---------------------------------------------------------------------------
# Annotation helpers
# ---------------------------------------------------------------------------
_BOX_ANNOTATOR = sv.BoxAnnotator(thickness=2)
_LABEL_ANNOTATOR = sv.LabelAnnotator(text_thickness=1, text_scale=0.5)


# ---------------------------------------------------------------------------
# Model singletons — loaded once
# ---------------------------------------------------------------------------
def _load_model(path: Path, label: str) -> YOLO:
    logger.info("[detectors] Loading %s model from %s", label, path)
    model = YOLO(str(path))
    logger.info("[detectors] %s model loaded.", label)
    return model


_weapon_model: YOLO = _load_model(config.WEAPON_MODEL_PATH, "weapon")
_trespass_model: YOLO = _load_model(config.TRESPASS_MODEL_PATH, "trespassing")


def _log_class_routing(model: YOLO, label: str) -> None:
    """
    Log each class name and how it routes (weapon / trespassing / DROPPED).

    This runs once at module load so any silent mismatch caused by model
    retraining with different class strings is immediately visible in logs.
    """
    class_names: dict[int, str] = model.model.names  # type: ignore[attr-defined]
    logger.info("[detectors] %s model classes: %s", label, class_names)

    routing_parts: list[str] = []
    for _cid in sorted(class_names):
        cname = class_names[_cid]
        routed = _event_type_for_class(cname)
        route_str = routed if routed is not None else "DROPPED"
        routing_parts.append(f"'{cname}' → {route_str}")
    logger.info("[detectors]   → %s", " · ".join(routing_parts))


_log_class_routing(_weapon_model, "weapon")
_log_class_routing(_trespass_model, "trespassing")


# ---------------------------------------------------------------------------
# Inference
# ---------------------------------------------------------------------------
def _infer(model: YOLO, frame: np.ndarray) -> list[Detection]:
    """
    Run a single model on `frame` and return structured detections,
    routed by class name → event type. Unrouteable classes are dropped.
    """
    result = model(frame, agnostic_nms=True, verbose=False)[0]
    sv_dets = sv.Detections.from_ultralytics(result)
    class_names: dict[int, str] = model.model.names  # type: ignore[attr-defined]

    detections: list[Detection] = []
    for i in range(len(sv_dets)):
        class_id = int(sv_dets.class_id[i])  # type: ignore[index]
        class_name = class_names.get(class_id, str(class_id))
        event_type = _event_type_for_class(class_name)
        if event_type is None:
            continue  # drop noise (numeric / undefined classes)

        confidence = float(sv_dets.confidence[i])  # type: ignore[index]
        bbox_arr = sv_dets.xyxy[i]  # type: ignore[index]
        detections.append(
            Detection(
                source=event_type,
                class_name=class_name,
                confidence=confidence,
                bbox=[float(v) for v in bbox_arr],
            )
        )
    return detections


def run_inference(frame: np.ndarray) -> tuple[list[Detection], list[Detection]]:
    """
    Run BOTH models on the given BGR frame and partition the detections by
    event type (regardless of which model emitted them).

    Returns:
        (weapon_detections, trespass_detections)
    Both lists may be empty when nothing routes to them.
    """
    all_dets = _infer(_weapon_model, frame) + _infer(_trespass_model, frame)
    weapon_dets = [d for d in all_dets if d.source == "weapon"]
    trespass_dets = [d for d in all_dets if d.source == "trespassing"]
    return weapon_dets, trespass_dets


def annotate_frame(
    frame: np.ndarray,
    weapon_dets: list[Detection],
    trespass_dets: list[Detection],
) -> np.ndarray:
    """
    Draw bounding boxes and labels for all detections onto a copy of `frame`.
    Weapon boxes are drawn in red, trespassing in magenta.
    Returns the annotated copy.
    """
    annotated = frame.copy()

    def _build_sv_dets(dets: list[Detection]) -> sv.Detections | None:
        if not dets:
            return None
        xyxy = np.array([d.bbox for d in dets], dtype=float)
        confs = np.array([d.confidence for d in dets], dtype=float)
        class_ids = np.zeros(len(dets), dtype=int)
        return sv.Detections(xyxy=xyxy, confidence=confs, class_id=class_ids)

    def _labels(dets: list[Detection]) -> list[str]:
        return [f"{d.class_name} {d.confidence:.2f}" for d in dets]

    # Weapon detections
    sv_weapon = _build_sv_dets(weapon_dets)
    if sv_weapon is not None:
        annotated = _BOX_ANNOTATOR.annotate(
            scene=annotated, detections=sv_weapon
        )
        annotated = _LABEL_ANNOTATOR.annotate(
            scene=annotated, detections=sv_weapon, labels=_labels(weapon_dets)
        )
        _overlay_badge(annotated, "WEAPON", (0, 0, 220))

    # Trespassing detections
    sv_trespass = _build_sv_dets(trespass_dets)
    if sv_trespass is not None:
        annotated = _BOX_ANNOTATOR.annotate(
            scene=annotated, detections=sv_trespass
        )
        annotated = _LABEL_ANNOTATOR.annotate(
            scene=annotated, detections=sv_trespass, labels=_labels(trespass_dets)
        )
        _overlay_badge(annotated, "TRESPASS", (200, 0, 200))

    return annotated


def _overlay_badge(frame: np.ndarray, text: str, color: tuple[int, int, int]) -> None:
    """Mutate frame: add a small corner badge indicating active detection type."""
    h, w = frame.shape[:2]
    cv2.putText(
        frame, text, (w - 160, h - 15),
        cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2, cv2.LINE_AA,
    )


def max_confidence(dets: list[Detection]) -> float:
    """Return highest confidence in a detection list, or 0.0 if empty."""
    if not dets:
        return 0.0
    return max(d.confidence for d in dets)
