# Demo rehearsal clips

Drop short MP4s in this directory to drive the Python service from a recorded video instead of a live camera. This makes the demo deterministic — point the camera at the same clip every time.

## How

Set `CAMERA_INDEX` in `../.env` to a relative file path:

```ini
CAMERA_INDEX=test-clips/weapon-demo.mp4
```

The detection service handles a file path identically to a numeric webcam index — it loops the file as if it were a live feed.

## Recommended clips to record

- `weapon-demo.mp4` — 10-15 s clip with a visible weapon-like object (toy knife, plastic gun) held up to the camera. Confirms the WEAPON detector + alert chain.
- `trespass-demo.mp4` — 10-15 s clip with a person walking past. Confirms the TRESPASSING detector.

Keep each under ~5 MB. Encode with `mp4v` codec at 480p × 15-30 fps for fast inference (OpenCV opens these reliably).

## Why this directory is empty in version control

Demo clips are recorded per-machine. They're gitignored in the parent `.gitignore` to keep the repo light. Record your own and place them here before the demo.
